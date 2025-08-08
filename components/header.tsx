"use client"

import { Bell, Download } from "lucide-react"
import { Button } from "@/components/ui/button"
import { exportInventoryToCSV } from "@/actions/export-inventory"
import { toast } from "sonner"

export default function Header({ title }: { title: string }) {
  const handleExport = async () => {
    try {
      const result = await exportInventoryToCSV()
      
      if (!result.success) {
        throw new Error(result.error || 'Error al exportar el inventario')
      }

      const blob = new Blob([result.csv!], { type: 'text/csv;charset=utf-8;' })
      const url = URL.createObjectURL(blob)
      
      const link = document.createElement('a')
      link.href = url
      link.setAttribute('download', `inventario-${new Date().toISOString().split('T')[0]}.csv`)
      document.body.appendChild(link)
      link.click()
      
      document.body.removeChild(link)
      URL.revokeObjectURL(url)
      
      toast.success('Inventario exportado exitosamente')
    } catch (error) {
      console.error('Export error:', error)
      toast.error('Error al exportar el inventario')
    }
  }

  return (
    <header className="bg-white border-b border-gray-200 px-6 py-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold text-gray-900">{title}</h1>
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="sm" className="hover:bg-gray-100">
            <Bell className="h-4 w-4" />
          </Button>
          <Button 
            variant="outline" 
            size="sm" 
            className="border-gray-200 bg-transparent hover:bg-gray-50"
            onClick={handleExport}
          >
            <Download className="mr-2 h-4 w-4" />
            Exportar CSV
          </Button>
        </div>
      </div>
    </header>
  )
}