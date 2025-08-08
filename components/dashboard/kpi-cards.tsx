"use client"

import { Card, CardHeader, CardContent } from "@/components/ui/card"
import {
  DollarSign,
  ShoppingCart,
  Package,
  Clock,
  MoreHorizontal,
  ArrowUpRight,
  ArrowDownRight,
  TrendingUp,
  Users,
  Eye,
  Target,
  LucideIcon
} from "lucide-react"

export interface KPIData {
  id: number
  title: string
  value: string
  change: string
  trend: string
  icon: string
  percentage?: number
}

interface KPICardsProps {
  kpiData: KPIData[]
  className?: string
}

// Mapeo de iconos disponibles
const iconMap: Record<string, LucideIcon> = {
  DollarSign,
  ShoppingCart,
  Package,
  Clock,
  TrendingUp,
  Users,
  Eye,
  Target,
}

function getIconComponent(iconName: string): LucideIcon {
  return iconMap[iconName] || DollarSign
}

export function KPICards({ kpiData, className = "" }: KPICardsProps) {
  if (!kpiData || kpiData.length === 0) {
    return (
      <div className={`grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 ${className}`}>
        {[1, 2, 3, 4].map((index) => (
          <Card key={index} className="border-gray-200 bg-white animate-pulse">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <div className="flex items-center gap-2">
                <div className="h-8 w-8 bg-gray-200 rounded-lg"></div>
                <div className="h-4 w-4 bg-gray-200 rounded"></div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                <div className="h-8 bg-gray-200 rounded w-1/2"></div>
                <div className="h-3 bg-gray-200 rounded w-1/4"></div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    )
  }

  return (
    <div className={`grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 ${className}`}>
      {kpiData.map((kpi, index) => {
        const IconComponent = getIconComponent(kpi.icon)
        return (
          <Card
            key={kpi.id || index}
            className="border-gray-200 bg-white hover:shadow-md transition-all duration-200 hover:border-gray-300"
          >
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                  <IconComponent className="h-4 w-4 text-gray-600" />
                </div>
                <MoreHorizontal className="h-4 w-4 text-gray-400 hover:text-gray-600 cursor-pointer transition-colors" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <p className="text-sm font-medium text-gray-600 leading-tight">
                  {kpi.title}
                </p>
                <p className="text-2xl font-bold text-gray-900 tracking-tight">
                  {kpi.value}
                </p>
                <div className="flex items-center gap-1">
                  {kpi.trend && (
                    kpi.trend === "up" ? (
                      <ArrowUpRight className="h-3 w-3 text-green-600" />
                    ) : (
                      <ArrowDownRight className="h-3 w-3 text-red-600" />
                    )
                  )}
                  {kpi.change && (
                    <span
                      className={`text-xs font-medium ${kpi.trend === "up"
                          ? "text-green-600"
                          : kpi.trend === "down"
                            ? "text-red-600"
                            : "text-gray-500"
                        }`}
                    >
                      {kpi.change}
                    </span>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        )
      })}
    </div>
  )
}

// Variante compacta del componente para espacios más pequeños
export function KPICardsCompact({ kpiData, className = "" }: KPICardsProps) {
  if (!kpiData || kpiData.length === 0) {
    return <div className={`text-gray-500 ${className}`}>No hay datos disponibles</div>
  }

  return (
    <div className={`grid grid-cols-2 lg:grid-cols-4 gap-4 ${className}`}>
      {kpiData.map((kpi, index) => {
        const IconComponent = getIconComponent(kpi.icon)
        return (
          <div
            key={kpi.id || index}
            className="bg-white border border-gray-200 rounded-lg p-4 hover:shadow-sm transition-shadow"
          >
            <div className="flex items-center gap-3">
              <div className="p-1.5 bg-gray-50 rounded">
                <IconComponent className="h-3 w-3 text-gray-600" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs text-gray-600 truncate">{kpi.title}</p>
                <p className="text-lg font-bold text-gray-900">{kpi.value}</p>
                <div className="flex items-center gap-1">
                  {kpi.trend && (
                    kpi.trend === "up" ? (
                      <ArrowUpRight className="h-3 w-3 text-green-600" />
                    ) : (
                      <ArrowDownRight className="h-3 w-3 text-red-600" />
                    )
                  )}
                  {kpi.change && (
                    <span
                      className={`text-xs font-medium ${kpi.trend === "up"
                          ? "text-green-600"
                          : kpi.trend === "down"
                            ? "text-red-600"
                            : "text-gray-500"
                        }`}
                    >
                      {kpi.change}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}