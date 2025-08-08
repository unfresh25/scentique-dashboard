"use client"

import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"
import { MoreHorizontal } from "lucide-react"

export interface TopProduct {
  id: string
  name: string
  sales: string
  percentage: number
  change: string
  trend: string
}

interface TopProductsCardProps {
  initialTopProducts: TopProduct[]
  loading?: boolean
}

export function TopProductsCard({ initialTopProducts, loading = false }: TopProductsCardProps) {
  const extractSalesValue = (sales: string): number => {
    let cleanValue = sales.replace(/[$\s]/g, '')
    
    if (cleanValue.includes(',')) {
      cleanValue = cleanValue.replace(/\./g, '').replace(',', '.')
    } else {
      cleanValue = cleanValue.replace(/\./g, '')
    }
    
    const value = parseFloat(cleanValue) || 0
    return value
  }

  const formatNumber = (value: number): string => {
    if (value === 0) return '0'
    if (value >= 1000000) {
      return (value / 1000000).toFixed(0) + 'M'
    } else if (value >= 1000) {
      return (value / 1000).toFixed(0) + 'K'
    }
    return Math.round(value).toString()
  }

  const calculateDynamicRanges = () => {
    if (!initialTopProducts || initialTopProducts.length === 0) {
      return ['0', '100K', '200K', '300K', '400K', '500K']
    }

    const salesValues = initialTopProducts.map(product => extractSalesValue(product.sales))
    
    const maxValue = Math.max(...salesValues)
    const roundedMax = Math.ceil(maxValue / 100000) * 100000
    
    const ranges = []
    const step = roundedMax / 5
    
    for (let i = 0; i <= 5; i++) {
      const value = step * i
      ranges.push(formatNumber(value))
    }
    
    return ranges
  }

  const calculatePercentage = (sales: string): number => {
    if (!initialTopProducts || initialTopProducts.length === 0) return 0
    
    const salesValues = initialTopProducts.map(product => extractSalesValue(product.sales))
    const maxValue = Math.max(...salesValues)
    const roundedMax = Math.ceil(maxValue / 100000) * 100000
    const currentValue = extractSalesValue(sales)
    
    return roundedMax > 0 ? (currentValue / roundedMax) * 100 : 0
  }

  const dynamicRanges = calculateDynamicRanges()

  return (
    <Card className="border-gray-200 bg-white">
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle className="text-lg font-semibold text-gray-900">
            Top Productos
          </CardTitle>
        </div>
        <div className="flex items-center gap-2">
          <MoreHorizontal className="h-4 w-4 text-gray-400" />
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {loading ? (
          <div className="flex items-center justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          </div>
        ) : (
          <>
            {initialTopProducts && initialTopProducts.length > 0 ? (
              <>
                {initialTopProducts.map((product, index) => {
                  const dynamicPercentage = calculatePercentage(product.sales)
                  
                  return (
                    <div key={product.id} className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium text-gray-900">{product.name}</span>
                        <div className="text-right">
                          <span className="text-sm font-medium text-gray-600 block">{product.sales}</span>
                        </div>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div
                          className="bg-[#4D0A18] h-2 rounded-full transition-all duration-300"
                          style={{ width: `${Math.max(dynamicPercentage, 2)}%` }}
                        />
                      </div>
                    </div>
                  )
                })}
              </>
            ) : (
              <div className="text-center py-8 text-gray-500">
                No hay datos disponibles para este período
              </div>
            )}
          </>
        )}
        
        <div className="flex items-center justify-between text-xs text-gray-500 mt-4">
          {dynamicRanges.map((range, index) => (
            <span key={index}>{range}</span>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}