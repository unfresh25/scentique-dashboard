import { ArrowUpRight, ArrowDownRight, MoreHorizontal, Package, AlertTriangle, TrendingUp, TrendingDown, Droplets, BoxIcon as Bottle, Sticker, Beaker, Zap } from "lucide-react"
import { Card, CardContent, CardHeader } from "@/components/ui/card"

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

interface KPIData {
  title: string
  value: string
  change: string
  trend: "up" | "down" | "flat"
  icon: string
  description: string
}

interface KPICardsProps {
  kpis: KPIData[]
  className?: string
}

export function KPICards({ kpis, className = "" }: KPICardsProps) {
  const getIconComponent = (iconName: string) => {
    return iconMap[iconName] || Package
  }

  return (
    <div className={`grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 ${className}`}>
      {kpis.map((kpi, index) => {
        const IconComponent = getIconComponent(kpi.icon)
        return (
          <Card key={index} className="border-gray-200 bg-white hover:shadow-md transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-gray-50 rounded-lg">
                  <IconComponent className="h-4 w-4 text-gray-600" />
                </div>
                <MoreHorizontal className="h-4 w-4 text-gray-400" />
              </div>
            </CardHeader>
            <CardContent>
              <div>
                <p className="text-sm font-medium text-gray-600 mb-1">{kpi.title}</p>
                <p className="text-2xl font-bold text-gray-900">{kpi.value}</p>
              </div>
            </CardContent>
          </Card>
        )
      })}
    </div>
  )
}