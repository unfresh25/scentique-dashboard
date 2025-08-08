"use client"

import { useState, useEffect } from "react"
import { usePathname } from "next/navigation"
import {
  Package,
  ShoppingCart,
  Home,
  DollarSign,
  Bell,
  Download,
  Clock,
  Plus,
  LucideIcon,
} from "lucide-react"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { getDashboardData } from "@/data/dashboard-actions"
import { TopProduct, TopProductsCard } from "@/components/dashboard/top-products"
import { KPICards } from "@/components/dashboard/kpi-cards"
import { SalesChart, SalesDataItem } from "@/components/dashboard/sales-chart"
import { RecentOrdersCard } from "@/components/dashboard/recent-orders"
import DatePicker from "@/components/dashboard/date-picker"

import type { KPIData } from "@/components/dashboard/kpi-cards"
import type { Order } from "@/components/dashboard/recent-orders"

type DashboardResponse = {
  kpiData?: KPIData[]
  salesData?: SalesDataItem[],
  salesDataPrevious?: SalesDataItem[],
  topProducts?: TopProduct[]
  recentOrders?: Order[]
  error?: string | null
  periodInfo?: {
    currentStart: string
    currentEnd: string
    previousStart: string
    previousEnd: string
    isCustomRange: boolean
  }
}

const iconMap: Record<string, LucideIcon> = {
  DollarSign,
  ShoppingCart,
  Package,
  Clock,
  Home,
}

export default function Dashboard() {
  const [mounted, setMounted] = useState(false)
  const pathname = usePathname()

  const [dateRange, setDateRange] = useState({
    startDate: new Date(2025, 6, 1),
    endDate: new Date(2025, 6, 31),
  })

  const [dashboardData, setDashboardData] = useState<{
    kpiData: KPIData[]
    salesData: SalesDataItem[]
    salesDataPrevious: SalesDataItem[]
    topProducts: TopProduct[]
    recentOrders: Order[]
  }>({
    kpiData: [],
    salesData: [],
    salesDataPrevious: [],
    topProducts: [],
    recentOrders: [],
  })

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const handleDateChange = async (newRange: { startDate: Date; endDate: Date }) => {
    setDateRange(newRange)

    try {
      setLoading(true)
      setError(null)

      const result: DashboardResponse = await getDashboardData('yearly', {
        startDate: newRange.startDate,
        endDate: newRange.endDate
      })

      if (result.error) {
        setError(result.error)
      } else {
        setDashboardData({
          kpiData: result.kpiData || [],
          salesData: result.salesData || [],
          salesDataPrevious: result.salesDataPrevious || [],
          topProducts: result.topProducts || [],
          recentOrders: result.recentOrders || [],
        })
      }
    } catch (err: any) {
      console.error("Error updating dashboard data:", err)
      setError(err?.message || "Error al actualizar los datos")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    setMounted(true)

    const fetchData = async () => {
      try {
        setLoading(true)
        setError(null)

        const result: DashboardResponse = await getDashboardData()

        if (result.error) {
          setError(result.error)
        } else {
          setDashboardData({
            kpiData: result.kpiData || [],
            salesData: result.salesData || [],
            salesDataPrevious: result.salesDataPrevious || [],
            topProducts: result.topProducts || [],
            recentOrders: result.recentOrders || [],
          })
        }
      } catch (err: any) {
        console.error("Error in fetchData:", err)
        setError(err?.message || "Error desconocido al cargar los datos")
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [])

  const getIconComponent = (iconName: string): LucideIcon => {
    return iconMap[iconName] || Home
  }

  const maxSalesValue =
    dashboardData.salesData.length > 0
      ? Math.max(...dashboardData.salesData.map((d) => d.value))
      : 0

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50">
        <Card className="p-6 text-center">
          <CardTitle className="text-red-600">Error al cargar datos</CardTitle>
          <CardContent className="mt-4">
            <p className="text-gray-700">{error}</p>
            <Button onClick={() => window.location.reload()} className="mt-4">
              Reintentar
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="flex min-h-screen">
      <div className="flex-1 flex flex-col">
        <main className="flex-1 p-6 space-y-6">
          <div className="flex gap-6 items-center">
            <DatePicker onDateChange={handleDateChange} />
            {loading && (
              <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-gray-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
            )}
          </div>

          <KPICards kpiData={dashboardData.kpiData} />

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <SalesChart
              salesData={dashboardData.salesData}
              salesDataPrevious={dashboardData.salesDataPrevious}
            />
            <TopProductsCard
              initialTopProducts={dashboardData.topProducts}
              loading={loading}
            />
          </div>

          <RecentOrdersCard orders={dashboardData.recentOrders} />
        </main>
      </div>
    </div>
  )
}