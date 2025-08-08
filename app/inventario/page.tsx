"use client"

import { useState, useEffect } from "react"

import { Card, CardContent, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { getInventoryData, getFilteredInventoryData } from "@/data/inventory-actions"
import type { InventoryItem, InventoryKPI, ComponentCategory } from "@/data/inventory-actions"

import InventoryKPIs from "@/components/inventory/kpi-cards"
import InventoryCategories from "@/components/inventory/categories"
import InventoryTabs from "@/components/inventory/inventory-tabs"

interface Movement {
  id: string
  component: string
  type: string
  quantity: number
  unit: string
  reason: string
  date: string
  user: string
}

export default function InventoryPage() {
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedCategory, setSelectedCategory] = useState("all")
  const [statusFilter, setStatusFilter] = useState("all")
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [inventoryKpis, setInventoryKpis] = useState<InventoryKPI[]>([])
  const [componentCategories, setComponentCategories] = useState<ComponentCategory[]>([])
  const [inventoryData, setInventoryData] = useState<InventoryItem[]>([])
  const [allInventoryData, setAllInventoryData] = useState<InventoryItem[]>([])
  const [recentMovements, setRecentMovements] = useState<Movement[]>([])

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true)
        setError(null)

        const result = await getInventoryData()

        if (result.error) {
          setError(result.error)
        } else {
          setInventoryKpis(result.kpiData || [])
          setComponentCategories(result.categories || [])
          setInventoryData(result.inventoryData || [])
          setAllInventoryData(result.inventoryData || [])
          setRecentMovements(result.recentMovements || [])
        }
      } catch (err: any) {
        setError(err?.message || "Error al cargar los datos del inventario")
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [])

  useEffect(() => {
    const applyFilters = () => {
      let filtered = [...allInventoryData]

      if (selectedCategory !== "all") {
        filtered = filtered.filter(item => 
          item.category.toLowerCase().replace(/\s+/g, '-') === selectedCategory ||
          item.category.toLowerCase().includes(selectedCategory.toLowerCase())
        )
      }

      setInventoryData(filtered)
    }

    if (allInventoryData.length > 0) {
      applyFilters()
    }
  }, [selectedCategory, allInventoryData])

  const handleInventoryUpdate = (updatedData: InventoryItem[]) => {
    setInventoryData(updatedData)
  }

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50">
        <Card className="p-6 text-center">
          <CardTitle className="text-red-600">Error al cargar datos del inventario</CardTitle>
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
          <InventoryKPIs kpis={inventoryKpis} loading={loading} />

          <InventoryCategories 
            categories={componentCategories}
            selectedCategory={selectedCategory}
            onCategoryChange={setSelectedCategory}
            loading={loading}
          />

          <InventoryTabs
            inventoryData={inventoryData}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            statusFilter={statusFilter}
            onStatusFilterChange={setStatusFilter}
            onInventoryUpdate={handleInventoryUpdate}
          />
        </main>
      </div>
    </div>
  )
}