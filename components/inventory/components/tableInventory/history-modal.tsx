"use client"

import { useState, useEffect } from "react"
import { History, Clock, ArrowUpIcon, ArrowDownIcon } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { ScrollArea } from "@/components/ui/scroll-area"
import { InventoryItem, HistoryEntry } from "@/lib/types/inventory"

interface HistoryModalProps {
  item: InventoryItem | null
  isOpen: boolean
  onClose: () => void
  onGetHistory?: (itemId: number) => Promise<HistoryEntry[]>
}

export function HistoryModal({ item, isOpen, onClose, onGetHistory }: HistoryModalProps) {
  const [historyData, setHistoryData] = useState<HistoryEntry[]>([])
  const [loadingHistory, setLoadingHistory] = useState(false)

  useEffect(() => {
    if (isOpen && item) {
      loadHistory()
    } else {
      setHistoryData([])
    }
  }, [isOpen, item])

  const loadHistory = async () => {
    if (!item) return
    
    setLoadingHistory(true)
    try {
      let history: HistoryEntry[] = []
      
      if (onGetHistory) {
        history = await onGetHistory(item.id)
      } else {
        const { getItemStockHistory } = await import("@/data/inventory-actions")
        const result = await getItemStockHistory(item.id)
        history = result || []
      }
      
      setHistoryData(history)
    } catch (error: any) {
      console.error("Error loading history:", error)
      setHistoryData([])
    } finally {
      setLoadingHistory(false)
    }
  }

  const formatDate = (dateString: string) => {
    try {
      return new Date(dateString).toLocaleString('es-ES', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      })
    } catch {
      return 'Fecha inválida'
    }
  }

  const getMovementTypeIcon = (type: 'entrada' | 'salida') => {
    return type === 'entrada' ? 
      <ArrowUpIcon className="h-4 w-4 text-green-600" /> : 
      <ArrowDownIcon className="h-4 w-4 text-red-600" />
  }

  const getMovementTypeBadge = (type: 'entrada' | 'salida') => {
    return type === 'entrada' ? 
      <Badge variant="outline" className="border-green-200 text-green-800 bg-green-50">
        Entrada
      </Badge> :
      <Badge variant="outline" className="border-red-200 text-red-800 bg-red-50">
        Salida
      </Badge>
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[600px] max-h-[80vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <History className="h-5 w-5 text-blue-600" />
            Historial de Movimientos
          </DialogTitle>
        </DialogHeader>

        <div className="grid gap-4 py-4">
          {item && (
            <div className="bg-gray-50 p-3 rounded-lg">
              <p className="text-sm font-medium text-gray-900">{item.name}</p>
              <p className="text-xs text-gray-500">
                Stock actual: {item.currentStock.toLocaleString()} {item.unit} 
                • ID: {item.id}
              </p>
            </div>
          )}

          {loadingHistory ? (
            <div className="flex items-center justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
              <span className="ml-2 text-sm text-gray-600">Cargando historial...</span>
            </div>
          ) : historyData.length === 0 ? (
            <div className="text-center py-8">
              <Clock className="h-12 w-12 text-gray-300 mx-auto mb-4" />
              <p className="text-sm text-gray-500 mb-2">No se encontraron movimientos de stock</p>
              <p className="text-xs text-gray-400">
                Este componente aún no ha tenido entradas o salidas registradas en el sistema.
              </p>
            </div>
          ) : (
            <ScrollArea className="h-[400px] w-full">
              <div className="space-y-3">
                {historyData.map((movement, index) => (
                  <div key={movement.id || index} className="border rounded-lg p-3 bg-white">
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex items-center gap-2">
                        {getMovementTypeIcon(movement.movement_type)}
                        {getMovementTypeBadge(movement.movement_type)}
                        <span className="text-sm font-medium">
                          {movement.quantity.toLocaleString()} {item?.unit}
                        </span>
                      </div>
                      <span className="text-xs text-gray-500">
                        {formatDate(movement.created_at)}
                      </span>
                    </div>
                    
                    <div className="flex items-center gap-4 text-xs text-gray-600 mb-2">
                      <span>
                        Stock: {movement.previous_stock.toLocaleString()} → {movement.new_stock.toLocaleString()}
                      </span>
                      <span className={movement.movement_type === 'entrada' ? 'text-green-600' : 'text-red-600'}>
                        {movement.movement_type === 'entrada' ? '+' : '-'}{movement.quantity.toLocaleString()}
                      </span>
                    </div>

                    {movement.reason && (
                      <div className="bg-gray-50 p-2 rounded text-xs text-gray-700">
                        <strong>Motivo:</strong> {movement.reason}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </ScrollArea>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}