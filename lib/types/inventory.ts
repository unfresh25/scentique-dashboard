export interface InventoryItem {
    id: number
    name: string
    type: string
    category: string
    currentStock: number
    minStock: number
    maxStock: number
    unit: string
    status: string
  }
  
  export interface HistoryEntry {
    id: string
    item_id: number
    movement_type: 'entrada' | 'salida'
    quantity: number
    previous_stock: number
    new_stock: number
    reason: string | null
    user_id: string | null
    created_at: string
    updated_at: string
    materia_prima?: {
      nombre: string
      unidades: string
    }[]
  }
  
  export type ModalType = 'add' | 'remove' | 'history' | null