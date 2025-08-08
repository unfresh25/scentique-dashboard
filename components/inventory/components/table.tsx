"use client"

import { useState, useMemo, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { InventoryItem, HistoryEntry, ModalType } from "@/lib/types/inventory"
import { InventoryFilters } from "@/components/inventory/components/tableInventory/filters"
import { InventoryTableRow } from "@/components/inventory/components/tableInventory/tableRow"
import { Pagination } from "@/components/inventory/components/tableInventory/pagination"
import { EmptyState } from "@/components/inventory/components/tableInventory/empty-state"
import { StockEditModal } from "@/components/inventory/components/tableInventory/edit-modal"
import { HistoryModal } from "@/components/inventory/components/tableInventory/history-modal"
import { LoadingState } from "@/components/inventory/components/tableInventory/loading-state"

interface InventoryTableProps {
  inventoryData: InventoryItem[]
  onUpdateStock?: (itemId: string, newStock: number, reason?: string, isRemoval?: boolean) => void
  onGetHistory?: (itemId: number) => Promise<HistoryEntry[]>
}

export default function InventoryTable({ 
  inventoryData, 
  onUpdateStock, 
  onGetHistory 
}: InventoryTableProps) {
  const [searchQuery, setSearchQuery] = useState("")
  const [statusFilter, setStatusFilter] = useState("all")
  
  const [currentPage, setCurrentPage] = useState(1)
  const [itemsPerPage, setItemsPerPage] = useState(10)

  const [modalType, setModalType] = useState<ModalType>(null)
  const [selectedItem, setSelectedItem] = useState<InventoryItem | null>(null)
  const [showHistoryModal, setShowHistoryModal] = useState(false)

  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    if (inventoryData.length > 0 || inventoryData.length === 0) {
      setIsLoading(false)
    }
  }, [inventoryData])

  const getStockPercentage = (current: number, min: number, max: number) => {
    const mean = (min + max) / 2
    return Math.min(100, Math.max(0, (current / mean) * 100))
  }
  
  const filteredData = useMemo(() => {
    let filtered = inventoryData

    if (searchQuery) {
      filtered = filtered.filter(item =>
        item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.type.toLowerCase().includes(searchQuery.toLowerCase())
      )
    }

    if (statusFilter !== "all") {
      filtered = filtered.filter(item => {
        const percentage = getStockPercentage(item.currentStock, item.minStock, item.maxStock)
        switch (statusFilter) {
          case "critical":
            return percentage <= 25
          case "low":
            return percentage > 25 && percentage <= 50
          case "good":
            return percentage > 50 && percentage <= 75
          case "excellent":
            return percentage > 75
          default:
            return true
        }
      })
    }

    return filtered
  }, [inventoryData, searchQuery, statusFilter])

  const paginatedData = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage
    const endIndex = startIndex + itemsPerPage
    return filteredData.slice(startIndex, endIndex)
  }, [filteredData, currentPage, itemsPerPage])

  const totalPages = Math.ceil(filteredData.length / itemsPerPage)

  const handleEdit = (item: InventoryItem) => {
    setSelectedItem(item)
    setModalType(null)
  }

  const handleViewHistory = (item: InventoryItem) => {
    setSelectedItem(item)
    setShowHistoryModal(true)
  }

  const handleCloseModal = () => {
    setModalType(null)
    setSelectedItem(null)
  }

  const handleCloseHistoryModal = () => {
    setShowHistoryModal(false)
    setSelectedItem(null)
  }

  const handleItemsPerPageChange = (value: string) => {
    setItemsPerPage(Number(value))
    setCurrentPage(1)
  }

  return (
    <>
      <Card className="border-gray-200 bg-white">
        <CardHeader>
          <CardTitle className="text-lg font-semibold text-gray-900">
            Componentes de Inventario
          </CardTitle>
        </CardHeader>
        <CardContent>
          <InventoryFilters
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            statusFilter={statusFilter}
            onStatusFilterChange={setStatusFilter}
            itemsPerPage={itemsPerPage}
            onItemsPerPageChange={handleItemsPerPageChange}
            totalItems={filteredData.length}
          />

          {isLoading ? (
            <LoadingState />
          ) : filteredData.length === 0 ? (
            <EmptyState />
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow className="border-gray-200">
                    <TableHead className="text-gray-600 font-medium">Componente</TableHead>
                    <TableHead className="text-gray-600 font-medium">Categoría</TableHead>
                    <TableHead className="text-gray-600 font-medium">Stock Actual</TableHead>
                    <TableHead className="text-gray-600 font-medium">Nivel</TableHead>
                    <TableHead className="text-gray-600 font-medium">Estado</TableHead>
                    <TableHead className="text-gray-600 font-medium">Acciones</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginatedData.map((item) => (
                    <InventoryTableRow
                      key={item.id}
                      item={item}
                      onEdit={handleEdit}
                      onViewHistory={handleViewHistory}
                    />
                  ))}
                </TableBody>
              </Table>

              <Pagination
                currentPage={currentPage}
                totalPages={totalPages}
                totalItems={filteredData.length}
                itemsPerPage={itemsPerPage}
                onPageChange={setCurrentPage}
              />
            </>
          )}
        </CardContent>
      </Card>

      <StockEditModal
        item={selectedItem}
        modalType={modalType}
        onClose={handleCloseModal}
        onUpdateStock={onUpdateStock}
        onSetModalType={setModalType}
      />

      <HistoryModal
        item={selectedItem}
        isOpen={showHistoryModal}
        onClose={handleCloseHistoryModal}
        onGetHistory={onGetHistory}
      />
    </>
  )
}