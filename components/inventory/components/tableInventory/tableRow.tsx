"use client"

import { MoreHorizontal, Edit, History, Settings } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { TableCell, TableRow } from "@/components/ui/table"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { toast } from "sonner"
import { InventoryItem } from "@/lib/types/inventory"

interface InventoryTableRowProps {
  item: InventoryItem
  onEdit: (item: InventoryItem) => void
  onViewHistory: (item: InventoryItem) => void
}

export function InventoryTableRow({ item, onEdit, onViewHistory }: InventoryTableRowProps) {
  const getStatusColor = (status: string) => {
    switch (status) {
      case "critical":
        return "border-red-200 text-red-800 bg-red-50"
      case "warning":
        return "border-amber-200 text-amber-800 bg-amber-50"
      case "low":
        return "border-orange-200 text-orange-800 bg-orange-50"
      case "good":
        return "border-green-200 text-green-800 bg-green-50"
      default:
        return "border-gray-200 text-gray-800 bg-gray-50"
    }
  }

  const getStatusText = (current: number, min: number, max: number) => {
    const pct = getStockPercentage(current, min, max)
    if (pct <= 25) return "Crítico"
    if (pct <= 50) return "Bajo"
    if (pct <= 75) return "Bueno"
    return "Excelente"
  }

  const getStockPercentage = (current: number, min: number, max: number) => {
    const mean = (min + max) / 2
    return Math.min(100, Math.max(0, (current / mean) * 100))
  }

  return (
    <TableRow className="border-gray-100 hover:bg-gray-50">
      <TableCell>
        <div>
          <p className="font-medium text-gray-900">{item.name}</p>
          <p className="text-xs text-gray-500">
            ID: {item.id} • {item.type}
          </p>
        </div>
      </TableCell>
      <TableCell>
        <Badge variant="outline" className="border-gray-200 text-gray-700">
          {item.category}
        </Badge>
      </TableCell>
      <TableCell>
        <div>
          <p className="font-medium text-gray-900">
            {item.currentStock.toLocaleString()} {item.unit}
          </p>
          <p className="text-xs text-gray-500">
            Min: {item.minStock.toLocaleString()} {item.unit}
          </p>
        </div>
      </TableCell>
      <TableCell>
        <div className="space-y-1">
          <Progress
            value={getStockPercentage(item.currentStock, item.minStock, item.maxStock)}
            className="h-2"
          />
          <p className="text-xs text-gray-500">
            {Math.round(getStockPercentage(item.currentStock, item.minStock, item.maxStock))}%
          </p>
        </div>
      </TableCell>
      <TableCell>
        <Badge variant="outline" className={getStatusColor(item.status)}>
          {getStatusText(item.currentStock, item.minStock, item.maxStock)}
        </Badge>
      </TableCell>
      <TableCell>
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="sm"
            className="hover:bg-gray-100"
            onClick={() => onEdit(item)}
          >
            <Edit className="h-4 w-4" />
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="sm" className="hover:bg-gray-100">
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => onViewHistory(item)}>
                <History className="h-4 w-4 mr-2" />
                Ver Historial
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => {
                toast.info("Función en desarrollo", {
                  description: "La configuración de alertas estará disponible pronto",
                })
              }}>
                <Settings className="h-4 w-4 mr-2" />
                Configurar Alertas
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </TableCell>
    </TableRow>
  )
}