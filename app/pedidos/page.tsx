"use client"

import { useState, useEffect } from "react"
import {
  Search,
  Filter,
  Clock,
  Eye,
  Edit,
  Truck,
  Calendar,
  DollarSign,
  MapPin,
  Phone,
  Package2,
  Copy,
  Send,
  X,
  MoreHorizontal,
  Factory,
  Plus,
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
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"
import { KPICards } from "@/components/orders/kpi-cards"
import { toast } from "sonner"

import { 
  getOrdersData, 
  getFilteredOrdersData, 
  updateOrderStatus,
  type Order, 
  type OrderKPI, 
  type OrderActivity 
} from "@/data/orders-actions"
import { OrdersList } from "@/components/orders/orders-management"

export default function OrdersPage() {
  const [searchQuery, setSearchQuery] = useState("")
  const [statusFilter, setStatusFilter] = useState("all")
  const [selectedOrder, setSelectedOrder] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  
  // Real data state
  const [ordersData, setOrdersData] = useState<Order[]>([])
  const [kpiData, setKpiData] = useState<OrderKPI[]>([])
  const [recentActivities, setRecentActivities] = useState<OrderActivity[]>([])
  const [filteredOrders, setFilteredOrders] = useState<Order[]>([])

  // Load initial data
  useEffect(() => {
    loadOrdersData()
  }, [])

  // Filter orders when search or status changes
  useEffect(() => {
    filterOrders()
  }, [searchQuery, statusFilter, ordersData])

  const loadOrdersData = async () => {
    try {
      setLoading(true)
      const data = await getOrdersData()
      
      if (data.error) {
        setError(data.error)
        toast.error("Error al cargar los pedidos: " + data.error)
      } else {
        setOrdersData(data.ordersData)
        setKpiData(data.kpiData)
        setRecentActivities(data.recentActivities)
        setError(null)
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Error desconocido"
      setError(errorMessage)
      toast.error("Error al cargar los pedidos: " + errorMessage)
    } finally {
      setLoading(false)
    }
  }

  const filterOrders = async () => {
    try {
      const data = await getFilteredOrdersData(
        searchQuery || undefined,
        statusFilter !== "all" ? statusFilter : undefined
      )
      
      if (data.error) {
        setError(data.error)
      } else {
        setFilteredOrders(data.ordersData)
      }
    } catch (err) {
      console.error("Error filtering orders:", err)
    }
  }

  const handleStatusUpdate = async (orderId: string, newStatus: string, notes?: string) => {
    try {
      const result = await updateOrderStatus(orderId, newStatus, notes)
      
      if (result.success) {
        toast.success(result.message)
        await loadOrdersData() // Reload data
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

  const getPaymentStatusColor = (status: string) => {
    switch (status) {
      case "paid":
        return "border-green-200 text-green-800 bg-green-50"
      case "pending":
        return "border-amber-200 text-amber-800 bg-amber-50"
      case "overdue":
        return "border-red-200 text-red-800 bg-red-50"
      default:
        return "border-gray-200 text-gray-800 bg-gray-50"
    }
  }

  const getPaymentStatusText = (status: string) => {
    switch (status) {
      case "paid":
        return "Pagado"
      case "pending":
        return "Pendiente"
      case "overdue":
        return "Vencido"
      default:
        return "Desconocido"
    }
  }

  const selectedOrderData = ordersData.find((order) => order.id === selectedOrder)

  const getActivityIcon = (iconName: string) => {
    switch (iconName) {
      case "Factory":
        return Factory
      case "DollarSign":
        return DollarSign
      case "Truck":
        return Truck
      case "Plus":
        return Plus
      default:
        return Factory
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Cargando pedidos...</p>
        </div>
      </div>
    )
  }

  if (error && ordersData.length === 0) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-center">
          <Package2 className="h-16 w-16 text-gray-400 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Error al cargar pedidos</h2>
          <p className="text-gray-600 mb-4">{error}</p>
          <Button onClick={loadOrdersData} className="bg-blue-600 hover:bg-blue-700">
            Intentar de nuevo
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen">
      <div className="flex-1 flex flex-col">
        <main className="flex-1 p-6 space-y-6">
          <KPICards kpis={kpiData} />

          <div className="grid grid-cols-1 xl:grid-cols-6 gap-6">
            <div className="xl:col-span-4">
              <OrdersList 
                onOrderSelect={setSelectedOrder}
                selectedOrder={selectedOrder}
                onDataChange={loadOrdersData}
              />
            </div>

            <div className="xl:col-span-2 space-y-6">
              {selectedOrderData ? (
                <Card className="border-gray-200 bg-white">
                  <CardHeader className="flex flex-row items-center justify-between">
                    <CardTitle className="text-lg font-semibold text-gray-900">
                      Pedido #{selectedOrderData.orderNumber}
                    </CardTitle>
                    <Button variant="ghost" size="sm" onClick={() => setSelectedOrder(null)}>
                      <X className="h-4 w-4" />
                    </Button>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div>
                      <h4 className="font-medium text-gray-900 mb-2">Cliente</h4>
                      <div className="space-y-2">
                        <div className="flex items-center gap-2">
                          <Avatar className="h-8 w-8">
                            <AvatarFallback className="bg-blue-100 text-blue-700 text-xs">
                              {selectedOrderData.customer.avatar}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <p className="text-sm font-medium text-gray-900">{selectedOrderData.customer.name}</p>
                            <p className="text-xs text-gray-500">{selectedOrderData.customer.email}</p>
                          </div>
                        </div>
                        {selectedOrderData.customer.phone && (
                          <div className="flex items-center gap-2 text-xs text-gray-500">
                            <Phone className="h-3 w-3" />
                            <span>{selectedOrderData.customer.phone}</span>
                          </div>
                        )}
                        {selectedOrderData.customer.address && (
                          <div className="flex items-start gap-2 text-xs text-gray-500">
                            <MapPin className="h-3 w-3 mt-0.5" />
                            <span>{selectedOrderData.customer.address}</span>
                          </div>
                        )}
                      </div>
                    </div>

                    <Separator />

                    <div>
                      <h4 className="font-medium text-gray-900 mb-2">Productos</h4>
                      <div className="space-y-2">
                        {selectedOrderData.items.map((item, index) => (
                          <div key={index} className="flex justify-between items-center p-2 bg-gray-50 rounded">
                            <div>
                              <p className="text-sm font-medium text-gray-900">{item.product}</p>
                              <p className="text-xs text-gray-500">
                                {item.quantity} x ${Math.round(item.unitPrice).toLocaleString()}
                              </p>
                            </div>
                            <p className="text-sm font-medium text-gray-900">
                              ${Math.round(item.total).toLocaleString()}
                            </p>
                          </div>
                        ))}
                        <div className="flex justify-between items-center pt-2 border-t">
                          <p className="font-medium text-gray-900">Total</p>
                          <p className="font-bold text-gray-900">
                            ${Math.round(selectedOrderData.total).toLocaleString()}
                          </p>
                        </div>
                      </div>
                    </div>

                    <Separator />

                    <div>
                      <h4 className="font-medium text-gray-900 mb-2">Estado del Pedido</h4>
                      <div className="space-y-2">
                        <div className="flex justify-between">
                          <span className="text-sm text-gray-600">Estado:</span>
                          <Badge variant="outline" className={getStatusColor(selectedOrderData.status)}>
                            {getStatusText(selectedOrderData.status)}
                          </Badge>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-sm text-gray-600">Pago:</span>
                          <Badge variant="outline" className={getPaymentStatusColor(selectedOrderData.paymentStatus)}>
                            {getPaymentStatusText(selectedOrderData.paymentStatus)}
                          </Badge>
                        </div>
                        {selectedOrderData.trackingNumber && (
                          <div className="flex justify-between">
                            <span className="text-sm text-gray-600">Tracking:</span>
                            <div className="flex items-center gap-1">
                              <span className="text-sm font-mono text-gray-900">
                                {selectedOrderData.trackingNumber}
                              </span>
                              <Button variant="ghost" size="sm" className="h-6 w-6 p-0">
                                <Copy className="h-3 w-3" />
                              </Button>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>

                    <Separator />

                    <div>
                      <h4 className="font-medium text-gray-900 mb-2">Fechas</h4>
                      <div className="space-y-1 text-sm">
                        <div className="flex justify-between">
                          <span className="text-gray-600">Pedido:</span>
                          <span className="text-gray-900">{selectedOrderData.orderDate}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-600">Vencimiento:</span>
                          <span className="text-gray-900">{selectedOrderData.dueDate}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-600">Entrega Est.:</span>
                          <span className="text-gray-900">{selectedOrderData.estimatedDelivery}</span>
                        </div>
                      </div>
                    </div>

                    {selectedOrderData.notes && (
                      <>
                        <Separator />
                        <div>
                          <h4 className="font-medium text-gray-900 mb-2">Notas</h4>
                          <p className="text-sm text-gray-600">{selectedOrderData.notes}</p>
                        </div>
                      </>
                    )}
                  </CardContent>
                </Card>
              ) : (
                <Card className="border-gray-200 bg-white">
                  <CardContent className="p-8 text-center">
                    <Package2 className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                    <p className="text-gray-500">Selecciona un pedido para ver los detalles</p>
                  </CardContent>
                </Card>
              )}
            </div>
          </div>
        </main>
      </div>
    </div>
  )
}