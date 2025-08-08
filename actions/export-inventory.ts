"use server"

import { getInventoryData } from "@/data/inventory-actions"
import { InventoryItem } from "@/data/inventory-actions"

export async function exportInventoryToCSV() {
  try {
    const { inventoryData } = await getInventoryData()
    
    if (!inventoryData) {
      throw new Error('No se encontraron datos de inventario')
    }

    const headers = [
      'ID',
      'Nombre',
      'Categoría',
      'Tipo',
      'Stock Actual',
      'Stock Mínimo',
      'Stock Máximo',
      'Unidad',
      'Estado',
      'Ubicación',
      'Proveedor',
      'Último Reabastecimiento',
      'Fecha de Vencimiento',
      'Costo por Unidad',
    ]

    const csvRows = (inventoryData as InventoryItem[]).map((item: InventoryItem) => [
      item.id,
      `"${item.name}"`,
      `"${item.category}"`,
      `"${item.type}"`,
      item.currentStock,
      item.minStock,
      item.maxStock,
      `"${item.unit}"`,
      `"${item.status}"`,
      `"${item.location}"`,
      `"${item.supplier}"`,
      `"${item.lastRestocked}"`,
      item.expiryDate ? `"${item.expiryDate}"` : 'N/A',
      item.costPerUnit.toFixed(2),
    ].join(','))

    const csvContent = [
      headers.join(','),
      ...csvRows
    ].join('\n')

    return { success: true, csv: csvContent }
  } catch (error) {
    console.error('Error exporting inventory to CSV:', error)
    return { success: false, error: 'Error al exportar el inventario' }
  }
}
