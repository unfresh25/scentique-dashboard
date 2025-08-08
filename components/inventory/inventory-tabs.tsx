"use client"

import { useState, useEffect, useMemo, useCallback } from "react"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import type { InventoryItem } from "@/data/inventory-actions"
import type { HistoryEntry } from "@/lib/types/inventory"
import InventoryFilters from "@/components/inventory/components/filters"
import InventoryTable from "@/components/inventory/components/table"
import ProductionCalculator from "@/components/inventory/components/calculator"

interface InventoryTabsProps {
  inventoryData: InventoryItem[]
  searchQuery: string
  onSearchChange: (query: string) => void
  statusFilter: string
  onStatusFilterChange: (status: string) => void
  onInventoryUpdate?: (updatedData: InventoryItem[]) => void
}

export default function InventoryTabs({
  inventoryData,
  searchQuery,
  onSearchChange,
  statusFilter,
  onStatusFilterChange,
  onInventoryUpdate,
}: InventoryTabsProps) {
  const [localInventoryData, setLocalInventoryData] = useState<InventoryItem[]>([])

  useEffect(() => {
    setLocalInventoryData(inventoryData || [])
  }, [inventoryData])

  const getItemStatus = useCallback((currentStock: number, minStock: number, maxStock: number) => {
    const percentage = (currentStock / maxStock) * 100
    
    if (currentStock <= minStock * 0.2) return "critical"
    if (currentStock <= minStock * 0.5) return "warning"
    if (currentStock <= minStock) return "low"
    return "good"
  }, [])

  const handleUpdateStock = useCallback(async (itemId: string, newStock: number, reason?: string, isRemoval?: boolean) => {
    try {
      const currentItem = localInventoryData.find(item => item.id.toString() === itemId)
      if (!currentItem) throw new Error("Item no encontrado")

      const difference = newStock - currentItem.currentStock
      
      const { addInventoryStock, removeInventoryStock } = await import("@/data/inventory-actions")
      
      let result;
      
      if (isRemoval || difference < 0) {
        const quantityToRemove = Math.abs(difference)
        result = await removeInventoryStock(
          parseInt(itemId), 
          quantityToRemove, 
          reason || "Salida manual de stock"
        )
      } else {
        result = await addInventoryStock(
          parseInt(itemId), 
          difference, 
          reason || "Entrada manual de stock"
        )
      }

      if (!result.success) {
        throw new Error(result.message || "Error al actualizar stock")
      }

      const updatedData = localInventoryData.map(item => {
        if (item.id.toString() === itemId) {
          const updatedItem = {
            ...item,
            currentStock: newStock,
            status: getItemStatus(newStock, item.minStock, item.maxStock),
            lastRestocked: new Date().toISOString().split('T')[0]
          }
          return updatedItem
        }
        return item
      })

      setLocalInventoryData(updatedData)

      if (onInventoryUpdate) {
        onInventoryUpdate(updatedData)
      }
    } catch (error) {
      throw error
    }
  }, [localInventoryData, getItemStatus, onInventoryUpdate])

  const handleGetHistory = useCallback(async (itemId: number): Promise<HistoryEntry[]> => {
    try {
      console.log(`Obteniendo historial para el item ID: ${itemId}`)
      
      const { getItemStockHistory } = await import("@/data/inventory-actions")
      const result = await getItemStockHistory(itemId)
      
      console.log(`Resultado del historial:`, result)
      
      return result || []
    } catch (error: any) {
      console.error("Error fetching history:", error)
      throw new Error(error.message || "Error al obtener el historial")
    }
  }, [])

  const filteredData = useMemo(() => {
    let filtered = localInventoryData

    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase()
      filtered = filtered.filter(item =>
        item.name.toLowerCase().includes(query) ||
        item.id.toString().includes(query) ||
        item.category.toLowerCase().includes(query)
      )
    }

    if (statusFilter && statusFilter !== 'all') {
      filtered = filtered.filter(item => item.status === statusFilter)
    }

    return filtered
  }, [localInventoryData, searchQuery, statusFilter])

  const tabsListMemo = useMemo(() => (
    <TabsList className="grid w-full grid-cols-2">
      <TabsTrigger value="inventory">
        Inventario Actual
      </TabsTrigger>
      <TabsTrigger value="calculator">Calculadora</TabsTrigger>
    </TabsList>
  ), [filteredData.length])

  return (
    <Tabs defaultValue="inventory" className="space-y-6">
      {tabsListMemo}

      <TabsContent value="inventory" className="space-y-6">
        <InventoryTable 
          inventoryData={filteredData}
          onUpdateStock={handleUpdateStock}
          onGetHistory={handleGetHistory}
        />
      </TabsContent>

      <TabsContent value="calculator" className="space-y-6">
        <ProductionCalculator />
      </TabsContent>
    </Tabs>
  )
}