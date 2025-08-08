import { Package, AlertTriangle, TrendingUp, TrendingDown, Droplets, BoxIcon as Bottle, Sticker, Beaker, Zap } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import type { ComponentCategory } from "@/data/inventory-actions"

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

interface InventoryCategoriesProps {
  categories: ComponentCategory[]
  selectedCategory: string
  onCategoryChange: (categoryId: string) => void
  loading?: boolean
}

export default function InventoryCategories({ 
  categories, 
  selectedCategory, 
  onCategoryChange, 
  loading = false 
}: InventoryCategoriesProps) {
  const getIconComponent = (iconName: string) => {
    return iconMap[iconName] || Package
  }

  if (loading) {
    return (
      <Card className="border-gray-200 bg-white">
        <CardHeader>
          <CardTitle className="text-lg font-semibold text-gray-900">Categorías de Componentes</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            {Array.from({ length: 6 }).map((_, index) => (
              <div key={index} className="animate-pulse">
                <div className="p-4 rounded-lg border-2 border-gray-200 bg-white">
                  <div className="flex flex-col items-center gap-2">
                    <div className="p-2 bg-gray-200 rounded-lg w-9 h-9"></div>
                    <div className="text-center space-y-1">
                      <div className="h-4 bg-gray-200 rounded w-16"></div>
                      <div className="h-3 bg-gray-200 rounded w-12"></div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className="border-gray-200 bg-white">
      <CardHeader>
        <CardTitle className="text-lg font-semibold text-gray-900">Categorías de Componentes</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {categories.map((category) => {
            const IconComponent = getIconComponent(category.icon)
            return (
              <button
                key={category.id}
                onClick={() => onCategoryChange(category.id)}
                className={`p-4 rounded-lg border-2 transition-all hover:shadow-md ${
                  selectedCategory === category.id
                    ? "border-blue-500 bg-blue-50"
                    : "border-gray-200 bg-white hover:border-gray-300"
                }`}
              >
                <div className="flex flex-col items-center gap-2">
                  <div
                    className={`p-2 rounded-lg ${selectedCategory === category.id ? "bg-blue-100" : "bg-gray-100"}`}
                  >
                    <IconComponent
                      className={`h-5 w-5 ${selectedCategory === category.id ? "text-blue-600" : "text-gray-600"}`}
                    />
                  </div>
                  <div className="text-center">
                    <p
                      className={`text-sm font-medium ${
                        selectedCategory === category.id ? "text-blue-900" : "text-gray-900"
                      }`}
                    >
                      {category.name}
                    </p>
                    <p
                      className={`text-xs ${selectedCategory === category.id ? "text-blue-600" : "text-gray-500"}`}
                    >
                      {category.count} items
                    </p>
                  </div>
                </div>
              </button>
            )
          })}
        </div>
      </CardContent>
    </Card>
  )
}