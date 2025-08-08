"use client"

import { useState } from "react"
import { Plus, Minus, Edit } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { toast } from "sonner"
import { InventoryItem, ModalType } from "@/lib/types/inventory"

interface StockEditModalProps {
  item: InventoryItem | null
  modalType: ModalType
  onClose: () => void
  onUpdateStock?: (itemId: string, newStock: number, reason?: string, isRemoval?: boolean) => void
  onSetModalType: (type: ModalType) => void
}

export function StockEditModal({
  item,
  modalType,
  onClose,
  onUpdateStock,
  onSetModalType,
}: StockEditModalProps) {
  const [stockAmount, setStockAmount] = useState("")
  const [reason, setReason] = useState("")
  const [isLoading, setIsLoading] = useState(false)

  const getModalTitle = () => {
    if (modalType === 'history') return 'Historial de Movimientos'
    return 'Editar Stock'
  }

  const getModalDescription = () => {
    if (modalType === 'history') {
      return `Historial completo de movimientos de ${item?.name}`
    }
    const action = modalType === 'add' ? 'aumentar' : 'reducir'
    return `${action.charAt(0).toUpperCase() + action.slice(1)} el stock de ${item?.name}`
  }

  const calculateNewStock = () => {
    if (!item || !stockAmount || isNaN(Number(stockAmount))) return null

    const amount = Number(stockAmount)
    if (modalType === 'add') {
      return item.currentStock + amount
    } else {
      return Math.max(0, item.currentStock - amount)
    }
  }

  const handleConfirmAction = async () => {
    if (!item || !stockAmount || isNaN(Number(stockAmount)) || Number(stockAmount) <= 0) {
      toast.error("Cantidad inválida", {
        description: "Por favor ingresa una cantidad válida mayor a 0",
      })
      return
    }

    setIsLoading(true)

    try {
      const amount = Number(stockAmount)
      let newStock: number
      let successDescription: string

      if (modalType === 'add') {
        newStock = item.currentStock + amount
        successDescription = `Se agregaron ${amount} ${item.unit} a ${item.name}`
      } else {
        newStock = Math.max(0, item.currentStock - amount)
        successDescription = `Se retiraron ${amount} ${item.unit} de ${item.name}`

        if (amount > item.currentStock) {
          toast.warning("Stock insuficiente", {
            description: `Solo hay ${item.currentStock} ${item.unit} disponibles. Se retirará todo el stock disponible.`,
            duration: 5000,
          })
        }
      }

      if (onUpdateStock) {
        await onUpdateStock(
          item.id.toString(),
          newStock,
          reason || `${modalType === 'add' ? 'Entrada' : 'Salida'} manual de stock`,
          modalType === 'remove'
        )
      }

      toast.success("Stock actualizado", {
        description: `${successDescription}. Nuevo stock: ${newStock.toLocaleString()} ${item.unit}`,
        duration: 4000,
      })

      handleClose()

    } catch (error: any) {
      console.error("Error al actualizar stock:", error)
      toast.error("Error al actualizar stock", {
        description: error.message || "No se pudo actualizar el stock. Inténtalo nuevamente.",
        duration: 5000,
      })
    } finally {
      setIsLoading(false)
    }
  }

  const handleClose = () => {
    setStockAmount("")
    setReason("")
    onClose()
  }

  return (
    <Dialog open={item !== null} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[600px] max-h-[80vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {modalType === 'add' ? (
              <Plus className="h-5 w-5 text-green-600" />
            ) : modalType === 'remove' ? (
              <Minus className="h-5 w-5 text-red-600" />
            ) : (
              <Edit className="h-5 w-5 text-gray-600" />
            )}
            {getModalTitle()}
          </DialogTitle>
          {modalType && (
            <DialogDescription>
              {getModalDescription()}
            </DialogDescription>
          )}
        </DialogHeader>

        {modalType === null ? (
          <div className="grid gap-4 py-4">
            <p className="text-sm text-gray-700">
              ¿Qué acción deseas realizar con <strong>{item?.name}</strong>?
            </p>
            <div className="flex gap-4">
              <Button
                onClick={() => onSetModalType('add')}
                className="bg-green-600 text-white hover:bg-green-700 flex-1"
              >
                <Plus className="h-4 w-4 mr-2" />
                Agregar Stock
              </Button>
              <Button
                onClick={() => onSetModalType('remove')}
                className="bg-red-600 text-white hover:bg-red-700 flex-1"
                disabled={item?.currentStock === 0}
              >
                <Minus className="h-4 w-4 mr-2" />
                Retirar Stock
              </Button>
            </div>
          </div>
        ) : (
          <>
            <div className="grid gap-4 py-4">
              {item && (
                <div className="bg-gray-50 p-3 rounded-lg">
                  <p className="text-sm font-medium text-gray-900">{item.name}</p>
                  <p className="text-xs text-gray-500">
                    Stock actual: {item.currentStock.toLocaleString()} {item.unit}
                  </p>
                  <p className="text-xs text-gray-500">
                    Stock mínimo: {item.minStock.toLocaleString()} {item.unit}
                  </p>
                  {modalType === 'remove' && item.currentStock === 0 && (
                    <p className="text-xs text-red-600 font-medium mt-1">
                      ⚠️ Sin stock disponible
                    </p>
                  )}
                </div>
              )}

              <div className="grid gap-2">
                <Label htmlFor="stock-amount">
                  Cantidad a {modalType === 'add' ? 'agregar' : 'retirar'} ({item?.unit})
                </Label>
                <Input
                  id="stock-amount"
                  type="number"
                  placeholder="Ingresa la cantidad"
                  value={stockAmount}
                  onChange={(e) => setStockAmount(e.target.value)}
                  min="1"
                  max={modalType === 'remove' ? item?.currentStock : undefined}
                />
                {stockAmount && item && (
                  <div className="text-xs text-gray-500">
                    <p>
                      Nuevo stock total: {calculateNewStock()?.toLocaleString()} {item.unit}
                    </p>
                    {modalType === 'remove' && Number(stockAmount) > item.currentStock && (
                      <p className="text-red-600 font-medium mt-1">
                        ⚠️ Cantidad mayor al stock disponible
                      </p>
                    )}
                  </div>
                )}
              </div>

              <div className="grid gap-2">
                <Label htmlFor="reason">
                  Motivo {modalType === 'add' ? '(opcional)' : '(recomendado)'}
                </Label>
                <Textarea
                  id="reason"
                  placeholder={`Describe el motivo ${modalType === 'add' ? 'del incremento' : 'de la salida'} de stock...`}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  rows={3}
                />
              </div>
            </div>

            <DialogFooter>
              <div className="flex w-full justify-between">
                <Button
                  variant="ghost"
                  onClick={() => onSetModalType(null)}
                  disabled={isLoading}
                >
                  ← Volver
                </Button>
                <div className="flex gap-2">
                  <Button variant="outline" onClick={handleClose} disabled={isLoading}>
                    Cancelar
                  </Button>
                  <Button
                    onClick={handleConfirmAction}
                    disabled={!stockAmount || isNaN(Number(stockAmount)) || Number(stockAmount) <= 0 || isLoading}
                    className={modalType === 'remove' ? 'bg-red-600 hover:bg-red-700 text-white' : ''}
                  >
                    {isLoading ? (
                      modalType === 'add' ? "Agregando..." : "Retirando..."
                    ) : (
                      modalType === 'add' ? "Confirmar Entrada" : "Confirmar Salida"
                    )}
                  </Button>
                </div>
              </div>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}