import { useState, useEffect } from "react"
import {
  Search,
  Filter,
  Eye,
  Edit,
  Calendar,
  Package2,
  MoreHorizontal,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
} from "lucide-react"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

import { 
  getFilteredOrdersData, 
  updateOrderStatus,
  type Order
} from "@/data/orders-actions"
import { toast } from "sonner"

interface OrdersListProps {
  onOrderSelect: (orderId: string | null) => void
  selectedOrder: string | null
  onDataChange: () => void
}

export function OrdersList({ onOrderSelect, selectedOrder, onDataChange }: OrdersListProps) {
  const [searchQuery, setSearchQuery] = useState("")
  const [statusFilter, setStatusFilter] = useState("all")
  const [filteredOrders, setFilteredOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  
  const [currentPage, setCurrentPage] = useState(1)
  const [itemsPerPage, setItemsPerPage] = useState(10)

  useEffect(() => {
    filterOrders()
  }, [searchQuery, statusFilter])

  const filterOrders = async () => {
    try {
      setLoading(true)
      const data = await getFilteredOrdersData(
        searchQuery || undefined,
        statusFilter !== "all" ? statusFilter : undefined
      )
      
      if (data.error) {
        setError(data.error)
      } else {
        setFilteredOrders(data.ordersData)
        setCurrentPage(1)
      }
    } catch (err) {
      setError("Error al cargar los pedidos")
    } finally {
      setLoading(false)
    }
  }

  const handleStatusUpdate = async (orderId: string, newStatus: string, notes?: string) => {
    try {
      const result = await updateOrderStatus(orderId, newStatus, notes)
      
      if (result.success) {
        toast.success(result.message)
        await filterOrders()
        onDataChange()
      } else {
        toast.error(result.message)
      }
    } catch (err) {
      toast.error("Error al actualizar el estado del pedido")
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "Sin preparar":
        return "border-amber-200 text-amber-800 bg-amber-50"
      case "Pendiente":
        return "border-blue-200 text-blue-800 bg-blue-50"
      case "Completado":
        return "border-purple-200 text-purple-800 bg-purple-50"
      case "Entregado":
        return "border-green-200 text-green-800 bg-green-50"
      case "cancelled":
        return "border-red-200 text-red-800 bg-red-50"
      default:
        return "border-gray-200 text-gray-800 bg-gray-50"
    }
  }

  const getStatusText = (status: string) => {
    switch (status) {
      case "Sin preparar":
        return "Pendiente"
      case "Pendientes":
        return "En Producción"
      case "Completado":
        return "Completado"
      case "Entregado":
        return "Entregado"
      default:
        return "Desconocido"
    }
  }

  const totalPages = Math.ceil(filteredOrders.length / itemsPerPage)
  const startIndex = (currentPage - 1) * itemsPerPage
  const endIndex = startIndex + itemsPerPage
  const currentOrders = filteredOrders.slice(startIndex, endIndex)

  const goToPage = (page: number) => {
    setCurrentPage(Math.max(1, Math.min(page, totalPages)))
  }

  const goToFirstPage = () => goToPage(1)
  const goToLastPage = () => goToPage(totalPages)
  const goToPreviousPage = () => goToPage(currentPage - 1)
  const goToNextPage = () => goToPage(currentPage + 1)

  if (error && filteredOrders.length === 0) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="text-center">
          <Package2 className="h-16 w-16 text-gray-400 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Error al cargar pedidos</h2>
          <p className="text-gray-600 mb-4">{error}</p>
          <Button onClick={filterOrders} className="bg-blue-600 hover:bg-blue-700">
            Intentar de nuevo
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <Card className="border-gray-200 bg-white">
        <CardHeader className="p-4 border-b border-gray-200">
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg font-semibold text-gray-900">
              Componentes de Inventario
            </CardTitle>
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-600">Mostrar:</span>
              <Select 
                value={itemsPerPage.toString()} 
                onValueChange={(value) => {
                  setItemsPerPage(parseInt(value))
                  setCurrentPage(1)
                }}
              >
                <SelectTrigger className="w-20 border-gray-200">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="10">10</SelectItem>
                  <SelectItem value="25">25</SelectItem>
                  <SelectItem value="50">50</SelectItem>
                  <SelectItem value="100">100</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="flex items-center justify-between gap-4 mt-2">
            <div className="flex items-center gap-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                <Input
                  placeholder="Buscar pedidos..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-80 pl-10 border-gray-200"
                />
              </div>
            </div>
          </div>
        </CardHeader>

        <CardContent className="pt-0">
          {currentOrders.length === 0 ? (
            <div className="text-center py-8">
              <Package2 className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-500">No se encontraron pedidos</p>
            </div>
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow className="border-gray-200">
                    <TableHead className="text-gray-600 font-medium">Pedido</TableHead>
                    <TableHead className="text-gray-600 font-medium">Cliente</TableHead>
                    <TableHead className="text-gray-600 font-medium">Productos</TableHead>
                    <TableHead className="text-gray-600 font-medium">Total</TableHead>
                    <TableHead className="text-gray-600 font-medium">Estado</TableHead>
                    <TableHead className="text-gray-600 font-medium">Entrega Est.</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {currentOrders.map((order) => (
                    <TableRow
                      key={order.id}
                      className={`border-gray-100 hover:bg-gray-50 cursor-pointer ${
                        selectedOrder === order.id ? "bg-blue-50" : ""
                      }`}
                      onClick={() => onOrderSelect(order.id)}
                    >
                      <TableCell>
                        <div>
                          <p className="font-medium text-gray-900">#{order.orderNumber}</p>
                          <p className="text-xs text-gray-500">{order.orderDate}</p>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <Avatar className="h-8 w-8">
                            <AvatarFallback className="bg-blue-100 text-blue-700 text-xs font-medium">
                              {order.customer.avatar}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <p className="font-medium text-gray-900">{order.customer.name}</p>
                            <p className="text-xs text-gray-500">{order.customer.email}</p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div>
                          <p className="text-sm text-gray-900">
                            {order.items.length} producto{order.items.length > 1 ? "s" : ""}
                          </p>
                          <p className="text-xs text-gray-500">
                            {order.items.reduce((sum, item) => sum + item.quantity, 0)} unidades
                          </p>
                        </div>
                      </TableCell>
                      <TableCell className="font-semibold text-gray-900">
                        ${Math.round(order.total).toLocaleString()}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className={getStatusColor(order.status)}>
                          {getStatusText(order.status)}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-gray-600">{order.dueDate}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>

              <div className="flex items-center justify-between px-2 py-4 border-t border-gray-200 mt-4">
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <span>
                    Mostrando {startIndex + 1} a {Math.min(endIndex, filteredOrders.length)} de {filteredOrders.length} elementos
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={goToFirstPage}
                    disabled={currentPage === 1}
                    className="border-gray-200"
                  >
                    <ChevronsLeft className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={goToPreviousPage}
                    disabled={currentPage === 1}
                    className="border-gray-200"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </Button>

                  <div className="flex items-center gap-1">
                    {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                      let pageNumber
                      if (totalPages <= 5) {
                        pageNumber = i + 1
                      } else if (currentPage <= 3) {
                        pageNumber = i + 1
                      } else if (currentPage >= totalPages - 2) {
                        pageNumber = totalPages - 4 + i
                      } else {
                        pageNumber = currentPage - 2 + i
                      }

                      return (
                        <Button
                          key={pageNumber}
                          variant={currentPage === pageNumber ? "default" : "outline"}
                          size="sm"
                          onClick={() => goToPage(pageNumber)}
                          className={currentPage === pageNumber ? "bg-blue-600 hover:bg-blue-700" : "border-gray-200"}
                        >
                          {pageNumber}
                        </Button>
                      )
                    })}
                  </div>

                  <Button
                    variant="outline"
                    size="sm"
                    onClick={goToNextPage}
                    disabled={currentPage === totalPages}
                    className="border-gray-200"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={goToLastPage}
                    disabled={currentPage === totalPages}
                    className="border-gray-200"
                  >
                    <ChevronsRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  )
}