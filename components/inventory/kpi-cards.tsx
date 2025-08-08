import { ArrowUpRight, ArrowDownRight, MoreHorizontal, Package, AlertTriangle, TrendingUp, TrendingDown, Droplets, BoxIcon as Bottle, Sticker, Beaker, Zap } from "lucide-react"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import type { InventoryKPI } from "@/data/inventory-actions"

const iconMap: Record<string, any> = {
  Package,
  AlertTriangle,
  TrendingUp,
  TrendingDown,
  Droplets,
  Bottle,
  Sticker,
  Beaker,
  Zap,
}

interface InventoryKPIsProps {
  kpis: InventoryKPI[]
  loading?: boolean
}

export default function InventoryKPIs({ kpis, loading = false }: InventoryKPIsProps) {
  const getIconComponent = (iconName: string) => {
    return iconMap[iconName] || Package
  }

  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {Array.from({ length: 4 }).map((_, index) => (
          <Card key={index} className="border-gray-200 bg-white animate-pulse">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-gray-200 rounded-lg w-8 h-8"></div>
                <div className="w-4 h-4 bg-gray-200 rounded"></div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                <div className="h-6 bg-gray-200 rounded w-1/2"></div>
                <div className="flex items-center gap-1">
                  <div className="w-3 h-3 bg-gray-200 rounded"></div>
                  <div className="h-3 bg-gray-200 rounded w-8"></div>
                </div>
                <div className="h-3 bg-gray-200 rounded w-full"></div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    )
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      {kpis.map((kpi) => {
        const IconComponent = getIconComponent(kpi.icon)
        return (
          <Card key={kpi.id} className="border-gray-200 bg-white hover:shadow-md transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-gray-50 rounded-lg">
                  <IconComponent className="h-4 w-4 text-gray-600" />
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div>
                <p className="text-sm font-medium text-gray-600 mb-1">{kpi.title}</p>
                <p className="text-2xl font-bold text-gray-900">{kpi.value}</p>
                <p className="text-xs text-gray-500 mt-1">{kpi.description}</p>
              </div>
            </CardContent>
          </Card>
        )
      })}
    </div>
  )
}