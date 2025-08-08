"use server"

import { createServerClient } from "@/lib/supabase/server"
import { revalidatePath } from "next/cache"

function serializeData<T>(data: T): T {
  return JSON.parse(JSON.stringify(data))
}

function getChange(current: number, previous: number) {
  if (previous === 0) return { change: "+100%", trend: "up" }
  const diff = current - previous
  const percent = (diff / previous) * 100
  const trend = percent >= 0 ? "up" : "down"
  const change = `${Math.abs(percent).toFixed(1)}%`
  return { change, trend }
}

function getStockStatus(current: number, minimum: number, maximum: number): 'critical' | 'low' | 'good' | 'excellent' {
  const mean = (minimum + maximum) / 2
  const pct = Math.min(100, Math.max(0, (current / mean) * 100))

  if (pct <= 25) return 'critical'
  if (pct <= 50) return 'low'
  if (pct <= 75) return 'good'
  return 'excellent'
}

export interface InventoryItem {
  id: number
  name: string
  category: string
  type: string
  currentStock: number
  minStock: number
  maxStock: number
  unit: string
  status: string
  location: string 
  supplier: string
  lastRestocked: string
  expiryDate: string | null
  costPerUnit: number
}

export interface InventoryKPI {
  id: number
  title: string
  value: string
  change: string
  trend: 'up' | 'down' | 'flat'
  icon: string
  description: string
}

export interface ComponentCategory {
  id: string
  name: string
  icon: string
  count: number
}

export interface StockMovement {
  id?: string
  item_id: number
  movement_type: 'entrada' | 'salida'
  quantity: number
  previous_stock: number
  new_stock: number
  reason?: string
  user_id?: string
  created_at?: string
}

export async function updateInventoryStock(
  itemId: number,
  newStock: number,
  reason?: string,
  movementType: 'entrada' | 'salida' = 'entrada'
) {
  const supabase = createServerClient()

  try {
    const { data: currentItem, error: fetchError } = await supabase
      .from('materia_prima')
      .select('inventario_actual, nombre')
      .eq('id', itemId)
      .single()

    if (fetchError) throw fetchError

    const previousStock = Number(currentItem.inventario_actual) || 0

    const { data: updatedItem, error: updateError } = await supabase
      .from('materia_prima')
      .update({
        inventario_actual: newStock,
        updated_at: new Date().toISOString()
      })
      .eq('id', itemId)
      .select()
      .single()

    if (updateError) throw updateError

    try {
      const movement: StockMovement = {
        item_id: itemId,
        movement_type: movementType,
        quantity: Math.abs(newStock - previousStock),
        previous_stock: previousStock,
        new_stock: newStock,
        reason: reason || 'Actualización manual',
        created_at: new Date().toISOString()
      }

      await supabase
        .from('stock_movements')
        .insert(movement)
    } catch (movementError) {
    }

    revalidatePath('/inventory')

    return serializeData({
      success: true,
      data: updatedItem,
      message: `Stock actualizado correctamente para ${currentItem.nombre}`
    })

  } catch (error: any) {
    return serializeData({
      success: false,
      error: error.message,
      message: 'Error al actualizar el stock'
    })
  }
}

export async function addInventoryStock(
  itemId: number,
  quantityToAdd: number,
  reason?: string
) {
  const supabase = createServerClient()

  try {
    const { data: currentItem, error: fetchError } = await supabase
      .from('materia_prima')
      .select('inventario_actual, nombre')
      .eq('id', itemId)
      .single()

    if (fetchError) throw fetchError

    const currentStock = Number(currentItem.inventario_actual) || 0
    const newStock = currentStock + quantityToAdd

    return await updateInventoryStock(itemId, newStock, reason, 'entrada')

  } catch (error: any) {
    return serializeData({
      success: false,
      error: error.message,
      message: 'Error al agregar stock'
    })
  }
}

export async function removeInventoryStock(
  itemId: number,
  quantityToRemove: number,
  reason?: string
) {
  const supabase = createServerClient()

  try {
    const { data: currentItem, error: fetchError } = await supabase
      .from('materia_prima')
      .select('inventario_actual, nombre')
      .eq('id', itemId)
      .single()

    if (fetchError) throw fetchError

    const currentStock = Number(currentItem.inventario_actual) || 0
    const newStock = Math.max(0, currentStock - quantityToRemove)

    return await updateInventoryStock(itemId, newStock, reason, 'salida')

  } catch (error: any) {
    return serializeData({
      success: false,
      error: error.message,
      message: 'Error al retirar stock'
    })
  }
}

export async function getStockMovements(itemId?: number) {
  const supabase = createServerClient()

  try {
    let query = supabase
      .from('stock_movements')
      .select(`
        *,
        materia_prima!inner(nombre, unidades)
      `)
      .order('created_at', { ascending: false })

    if (itemId) {
      query = query.eq('item_id', itemId)
    }

    const { data: movements, error } = await query.limit(50)

    if (error) throw error

    return serializeData({
      success: true,
      data: movements || [],
      message: 'Movimientos obtenidos correctamente'
    })

  } catch (error: any) {
    return serializeData({
      success: false,
      error: error.message,
      data: [],
      message: 'Error al obtener los movimientos'
    })
  }
}

export async function getInventoryData() {
  const supabase = createServerClient()

  try {
    const { data: rawInventoryData, error: inventoryError } = await supabase
      .from("materia_prima")
      .select("*")
      .order('nombre', { ascending: true })

    if (inventoryError) throw inventoryError

    if (!rawInventoryData || rawInventoryData.length === 0) {
      return serializeData({
        kpiData: [],
        inventoryData: [],
        categories: [],
        recentMovements: [],
        error: "No hay datos de inventario disponibles",
      })
    }

    const inventoryItems: InventoryItem[] = rawInventoryData.map((item) => {
      const currentStock = Number(item.inventario_actual) || 0
      const minStock = Number(item.minimum_stock) || 0
      const maxStock = minStock * 3
      
      return {
        id: item.id,
        name: item.nombre,
        category: getCategoryFromType(item.tipo),
        type: item.tipo,
        currentStock,
        minStock,
        maxStock,
        unit: item.unidades,
        status: getStockStatus(currentStock, minStock, maxStock),
        location: generateLocation(item.id),
        supplier: generateSupplier(item.tipo),
        lastRestocked: item.updated_at ? new Date(item.updated_at).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
        expiryDate: null,
        costPerUnit: 0
      }
    })

    const totalComponents = inventoryItems.length
    const criticalStock = inventoryItems.filter(item => item.status === 'critical').length
    const lowStock = inventoryItems.filter(item => item.status === 'low').length
    const stockCritical = criticalStock

    const totalValue = inventoryItems.reduce((sum, item) => {
      const total = sum + (item.currentStock * (item.costPerUnit || estimateCost(item.name, item.type)))
      return Math.round(total)
    }, 0)

    const averageRotation = 15.2

    const kpiData: InventoryKPI[] = [
      {
        id: 1,
        title: "Componentes Totales",
        value: totalComponents.toString(),
        change: "+12",
        trend: "up",
        icon: "Package",
        description: "Tipos diferentes en stock",
      },
      {
        id: 2,
        title: "Stock Crítico",
        value: stockCritical.toString(),
        change: "-3",
        trend: "down",
        icon: "AlertTriangle",
        description: "Requieren reposición urgente",
      },
      {
        id: 3,
        title: "Valor Total Inventario",
        value: `$${totalValue.toLocaleString()}`,
        change: "+8%",
        trend: "up",
        icon: "TrendingUp",
        description: "Valoración actual del stock",
      },
      {
        id: 4,
        title: "Rotación Promedio",
        value: `${averageRotation} días`,
        change: "-2.1",
        trend: "down",
        icon: "TrendingDown",
        description: "Tiempo promedio de rotación",
      },
    ]

    const categoryMap = new Map<string, number>()
    inventoryItems.forEach(item => {
      const count = categoryMap.get(item.category) || 0
      categoryMap.set(item.category, count + 1)
    })

    const categories: ComponentCategory[] = [
      { id: "all", name: "Todos", icon: "Package", count: totalComponents },
      ...Array.from(categoryMap.entries()).map(([category, count]) => ({
        id: category.toLowerCase().replace(/\s+/g, '-'),
        name: category,
        icon: getCategoryIcon(category),
        count
      }))
    ]

    let recentMovements = generateRecentMovements(inventoryItems.slice(0, 5))
    
    try {
      const movementsResult = await getStockMovements()
      if (movementsResult.success && movementsResult.data.length > 0) {
        recentMovements = movementsResult.data.slice(0, 5).map((movement: any) => ({
          id: movement.id,
          component: movement.materia_prima.nombre,
          type: movement.movement_type === 'entrada' ? 'Entrada' : 'Salida',
          quantity: movement.movement_type === 'entrada' ? movement.quantity : -movement.quantity,
          unit: movement.materia_prima.unidades,
          reason: movement.reason,
          date: new Date(movement.created_at).toLocaleString('es-ES'),
          user: 'Sistema'
        }))
      }
    } catch (error) {
    }

    return serializeData({
      kpiData,
      inventoryData: inventoryItems,
      categories,
      recentMovements,
      error: null,
    })

  } catch (error: any) {
    return serializeData({
      kpiData: [],
      inventoryData: [],
      categories: [],
      recentMovements: [],
      error: error.message,
    })
  }
}

function getCategoryFromType(tipo: string): string {
  const typeStr = tipo.toLowerCase()
  
  if (typeStr.includes('esencia') || typeStr.includes('fragancia')) return 'Esencias'
  if (typeStr.includes('envase') || typeStr.includes('botella')) return 'Frascos'
  if (typeStr.includes('sticker') || typeStr.includes('etiqueta')) return 'Stickers'
  if (typeStr.includes('insumo')) return 'Insumos'
  
  return 'Otros'
}

function getCategoryIcon(category: string): string {
  switch (category.toLowerCase()) {
    case 'esencias': return 'Droplets'
    case 'frascos': return 'Bottle'
    case 'stickers': return 'Sticker'
    case 'insumos': return 'Beaker'
    default: return 'Package'
  }
}

function generateLocation(id: number): string {
  const letters = ['A', 'B', 'C', 'D', 'E', 'F']
  const letter = letters[id % letters.length]
  const number1 = Math.floor(id / 10) + 1
  const number2 = (id % 5) + 1
  return `${letter}${number1}-${letter}${number2}`
}

function generateSupplier(tipo: string): string {
  const typeStr = tipo.toLowerCase()
  
  if (typeStr.includes('esencia')) return 'Arabian Essences Co.'
  if (typeStr.includes('frasco')) return 'Glass Masters Ltd.'
  if (typeStr.includes('sticker')) return 'Label Pro'
  if (typeStr.includes('alcohol')) return 'Chemical Solutions'
  if (typeStr.includes('fijador')) return 'Fixative Corp'
  
  return 'Proveedor General'
}

function estimateCost(nombre: string, tipo: string): number {
  const nameStr = nombre.toLowerCase()
  const typeStr = tipo.toLowerCase()
  
  if (typeStr.includes('esencia')) return 418.18
  if (typeStr.includes('envase')) {
    if (nameStr.includes('comercial')) {
      if (nameStr.includes('30ml')) return 2500.0
      if (nameStr.includes('50ml')) return 5500.0
      if (nameStr.includes('100ml')) return 7500.0
    }
    if (nameStr.includes('diseñador')) {
      if (nameStr.includes('30ml')) return 2800.0
      if (nameStr.includes('50ml')) return 6500.0
      if (nameStr.includes('100ml')) return 8500.0
    }
    if (nameStr.includes('árabes')) {
      if (nameStr.includes('30ml')) return 4500.0
      if (nameStr.includes('50ml')) return 7500.0
      if (nameStr.includes('100ml')) return 9500.0
    }
    if (nameStr.includes('nicho')) {
      if (nameStr.includes('30ml')) return 3000.0
      if (nameStr.includes('50ml')) return 6500.0
      if (nameStr.includes('100ml')) return 7500.0
    }
  }
  if (typeStr.includes('sticker')) return 185.0
  if (typeStr.includes('alcohol')) return 13.97
  if (typeStr.includes('fijador')) return 13.56
  
  return 1.0
}

function generateRecentMovements(items: InventoryItem[]) {
  return items.slice(0, 3).map((item, index) => ({
    id: `MOV00${index + 1}`,
    component: item.name,
    type: index % 2 === 0 ? "Salida" : "Entrada",
    quantity: index % 2 === 0 ? -Math.floor(Math.random() * 100) : Math.floor(Math.random() * 200),
    unit: item.unit,
    reason: index % 2 === 0 ? `Producción Pedido #TD${Math.floor(Math.random() * 10000)}` : "Reposición Stock",
    date: new Date().toLocaleString('es-ES'),
    user: ["María González", "Carlos Ruiz", "Ana López"][index % 3],
  }))
}

export async function getFilteredInventoryData(
  searchQuery?: string,
  categoryFilter?: string,
  statusFilter?: string
) {
  const data = await getInventoryData()
  
  if (data.error) return data

  let filteredItems = data.inventoryData

  if (searchQuery) {
    filteredItems = filteredItems.filter(item =>
      item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.id.toString().includes(searchQuery)
    )
  }

  if (categoryFilter && categoryFilter !== 'all') {
    filteredItems = filteredItems.filter(item =>
      item.category.toLowerCase().includes(categoryFilter.toLowerCase())
    )
  }

  if (statusFilter && statusFilter !== 'all') {
    filteredItems = filteredItems.filter(item => item.status === statusFilter)
  }

  return serializeData({
    ...data,
    inventoryData: filteredItems
  })
}

export async function getItemStockHistory(itemId: number) {
  const supabase = createServerClient()

  try {
    const { data: movements, error } = await supabase
      .from('stock_movements')
      .select(`
        id,
        item_id,
        movement_type,
        quantity,
        previous_stock,
        new_stock,
        reason,
        user_id,
        created_at,
        updated_at,
        materia_prima!inner(
          nombre,
          unidades
        )
      `)
      .eq('item_id', itemId)
      .order('created_at', { ascending: false })
      .limit(50)

    if (error) throw error

    return serializeData(movements || [])

  } catch (error: any) {
    console.error('Error fetching item stock history:', error.message)
    throw new Error(`Error al obtener el historial: ${error.message}`)
  }
}