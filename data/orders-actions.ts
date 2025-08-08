"use server"

import { createServerClient } from "@/lib/supabase/server"
import { revalidatePath } from "next/cache"

function serializeData<T>(data: T): T {
  return JSON.parse(JSON.stringify(data))
}

function getChange(current: number, previous: number) {
  if (previous === 0) return { change: "+100%", trend: "up" as const }
  const diff = current - previous
  const percent = (diff / previous) * 100
  const trend = percent >= 0 ? "up" as const : "down" as const
  const change = `${percent >= 0 ? "+" : ""}${Math.abs(percent).toFixed(1)}%`
  return { change, trend }
}

export interface OrderItem {
  id: string
  product: string
  type: string
  quantity: number
  unitPrice: number
  total: number
  variant?: string
  sku?: string | null
  vendor?: string
}

export interface OrderCustomer {
  id: string
  name: string
  email: string
  phone?: string
  address?: string
  avatar: string
}

export interface Order {
  id: string
  shopifyOrderId: string
  orderNumber: string
  customer: OrderCustomer
  items: OrderItem[]
  status: string
  priority: 'high' | 'medium' | 'low'
  orderDate: string
  dueDate: string
  estimatedDelivery: string
  total: number
  notes: string
  paymentStatus: 'paid' | 'pending' | 'overdue'
  shippingMethod: 'express' | 'standard'
  trackingNumber: string | null
  financialStatus: string
  fulfillmentStatus: string | null
  tags: string
  createdAt: string
  updatedAt: string
  completedAt: string | null
}

export interface OrderKPI {
  id: number
  title: string
  value: string
  change: string
  trend: 'up' | 'down' | 'flat'
  icon: string
  description: string
}

export interface OrderActivity {
  id: number
  type: 'status_change' | 'payment' | 'shipped' | 'new_order' | 'completed' | 'cancelled'
  orderId: string
  description: string
  user: string
  timestamp: string
  icon: string
}

// Mapping functions for status conversion
function mapShopifyStatusToInternal(financialStatus: string, fulfillmentStatus: string | null, tags: string): string {
  // Check tags first for specific statuses
  if (tags?.toLowerCase().includes('entregado')) return 'delivered'
  if (tags?.toLowerCase().includes('cancelado')) return 'cancelled'
  if (tags?.toLowerCase().includes('enviado')) return 'shipped'
  if (tags?.toLowerCase().includes('produccion')) return 'in-production'

  // Then check fulfillment status
  if (fulfillmentStatus === 'fulfilled') return 'delivered'
  if (fulfillmentStatus === 'partial') return 'shipped'
  if (fulfillmentStatus === 'unfulfilled') return 'in-production'

  // Finally check financial status
  if (financialStatus === 'pending') return 'pending'
  if (financialStatus === 'paid') return 'in-production'
  if (financialStatus === 'refunded') return 'cancelled'
  if (financialStatus === 'partially_refunded') return 'cancelled'

  return 'pending'
}

function mapPaymentStatus(financialStatus: string): 'paid' | 'pending' | 'overdue' {
  switch (financialStatus) {
    case 'paid':
      return 'paid'
    case 'pending':
      return 'pending'
    case 'partially_paid':
      return 'pending'
    case 'refunded':
    case 'voided':
      return 'overdue'
    default:
      return 'pending'
  }
}

function determinePriority(orderData: any): 'high' | 'medium' | 'low' {
  const totalPrice = parseFloat(orderData.total_price || '0')
  const tags = orderData.tags?.toLowerCase() || ''
  const customerTags = orderData.customer?.tags?.toLowerCase() || ''

  // High priority conditions
  if (tags.includes('urgente') || tags.includes('express') || customerTags.includes('vip')) return 'high'
  if (totalPrice > 100000) return 'high' // Orders over 100k COP

  // Low priority conditions  
  if (totalPrice < 30000) return 'low' // Orders under 30k COP

  return 'medium'
}

function generateCustomerAvatar(name: string): string {
  const words = name.trim().split(' ')
  if (words.length >= 2) {
    return (words[0][0] + words[1][0]).toUpperCase()
  }
  return name.substring(0, 2).toUpperCase()
}

function formatOrderItems(lineItems: any[]): OrderItem[] {
  return lineItems.map((item, index) => ({
    id: item.id?.toString() || `item-${index}`,
    product: `${item.title}${item.variant_title ? ` - ${item.variant_title}` : ''}`,
    type: determineProductType(item.title, item.vendor),
    quantity: item.quantity || 0,
    unitPrice: parseFloat(item.price || '0'),
    total: parseFloat(item.price || '0') * (item.quantity || 0),
    variant: item.variant_title,
    sku: item.sku,
    vendor: item.vendor
  }))
}

function determineProductType(title: string, vendor?: string): string {
  const titleLower = title.toLowerCase()

  if (titleLower.includes('oud') || titleLower.includes('árabe') || titleLower.includes('arabic')) return 'Árabe'
  if (titleLower.includes('chanel') || titleLower.includes('dior') || titleLower.includes('versace')) return 'Designer'
  if (titleLower.includes('tom ford') || titleLower.includes('creed') || titleLower.includes('by kilian')) return 'Nicho'
  if (titleLower.includes('frasco') || titleLower.includes('botella') || titleLower.includes('envase')) return 'Envase'

  return 'Comercial'
}

function calculateEstimatedDelivery(orderDate: string, shippingMethod: string): string {
  const date = new Date(orderDate)
  const daysToAdd = shippingMethod === 'express' ? 2 : 5
  date.setDate(date.getDate() + daysToAdd)
  return date.toISOString().split('T')[0]
}

function formatCustomerInfo(customerData: any, customerEmail?: string, customerName?: string): OrderCustomer {
  let name = customerName || ''
  let email = customerEmail || ''
  let phone = ''
  let address = ''

  if (customerData) {
    name = name || `${customerData.first_name || ''} ${customerData.last_name || ''}`.trim() || 'Cliente Anónimo'
    email = email || customerData.email || ''
    phone = customerData.phone || customerData.default_address?.phone || ''

    if (customerData.default_address) {
      const addr = customerData.default_address
      address = [
        addr.address1,
        addr.city,
        addr.province,
        addr.country
      ].filter(Boolean).join(', ')
    }
  }

  if (!name) name = 'Cliente Anónimo'

  return {
    id: customerData?.id?.toString() || 'unknown',
    name,
    email,
    phone,
    address,
    avatar: generateCustomerAvatar(name)
  }
}

export async function getOrdersData() {
  const supabase = createServerClient()

  try {
    const { data: rawOrdersData, error: ordersError } = await supabase
      .from("shopify_orders")
      .select("*")
      .order('created_at', { ascending: false })

    if (ordersError) throw ordersError

    if (!rawOrdersData || rawOrdersData.length === 0) {
      return serializeData({
        kpiData: [],
        ordersData: [],
        recentActivities: [],
        error: "No hay datos de pedidos disponibles",
      })
    }

    // Transform orders data
    const orders: Order[] = rawOrdersData.map((order) => {
      // Parsear el string JSON a objeto
      let orderData = {}
      try {
        orderData = order.order_data ? JSON.parse(order.order_data) : {}
      } catch (error) {
        console.error('Error parsing order_data for order:', order.id, error)
        orderData = {}
      }

      const lineItems = orderData.line_items || []
      const customer = formatCustomerInfo(order.customer, order.customer_email, order.customer_name)
      const items = formatOrderItems(lineItems)
      const orderDate = orderData.created_at ? new Date(orderData.created_at).toISOString().split('T')[0] : new Date().toISOString().split('T')[0]
      const shippingMethod = determinePriority(orderData) === 'high' ? 'express' : 'standard'

      return {
        id: order.shopify_order_number || order.id.toString(),
        shopifyOrderId: order.shopify_order_id,
        orderNumber: order.shopify_order_number || order.id.toString(),
        customer,
        items,
        status: order.status,
        priority: determinePriority(orderData),
        orderDate,
        dueDate: calculateEstimatedDelivery(orderDate, shippingMethod),
        estimatedDelivery: calculateEstimatedDelivery(orderDate, shippingMethod),
        total: parseFloat(order.order_value?.toString() || '0'),
        notes: order.notes || '',
        paymentStatus: mapPaymentStatus(orderData.financial_status || 'pending'),
        shippingMethod,
        trackingNumber: extractTrackingNumber(orderData.fulfillments || []),
        financialStatus: orderData.financial_status || 'pending',
        fulfillmentStatus: orderData.fulfillment_status,
        tags: orderData.tags || '',
        createdAt: order.created_at || new Date().toISOString(),
        updatedAt: order.updated_at || new Date().toISOString(),
        completedAt: order.completed_at
      }
    })

    // Calculate KPIs
    const totalOrders = orders.length
    const pendingOrders = orders.filter(order => order.status === 'Sin preparar').length

    const currentMonth = new Date().toISOString().slice(0, 7)
    const totalRevenue = orders
      .filter(order => 
        order.paymentStatus === 'paid' && 
        order.orderDate.startsWith(currentMonth)
      )
      .reduce((sum, order) => sum + order.total, 0)

    // Calculate average delivery time (mock calculation)
    const deliveredOrders = orders.filter(order => order.status === 'delivered')
    const avgDeliveryTime = deliveredOrders.length > 0 ? 3.2 : 0

    const kpiData: OrderKPI[] = [
      {
        id: 1,
        title: "Pedidos Totales",
        value: totalOrders.toString(),
        change: "+12",
        trend: "up",
        icon: "ShoppingCart",
        description: "Este mes",
      },
      {
        id: 2,
        title: "Pedidos Pendientes",
        value: pendingOrders.toString(),
        change: "+5",
        trend: "up",
        icon: "Clock",
        description: "Requieren atención",
      },
      {
        id: 3,
        title: "Ingresos del Mes",
        value: `$${Math.round(totalRevenue).toLocaleString()}`,
        change: "+18%",
        trend: "up",
        icon: "DollarSign",
        description: "Comparado al mes anterior",
      },
      {
        id: 4,
        title: "Tiempo Promedio",
        value: `${avgDeliveryTime} días`,
        change: "-0.8",
        trend: "down",
        icon: "Truck",
        description: "Desde pedido a entrega",
      },
    ]

    // Generate recent activities
    const recentActivities: OrderActivity[] = generateRecentActivities(orders.slice(0, 5))

    return serializeData({
      kpiData,
      ordersData: orders,
      recentActivities,
      error: null,
    })

  } catch (error: any) {
    console.error('Error fetching orders data:', error)
    return serializeData({
      kpiData: [],
      ordersData: [],
      recentActivities: [],
      error: error.message,
    })
  }
}

function extractTrackingNumber(fulfillments: any[]): string | null {
  if (!fulfillments || fulfillments.length === 0) return null

  for (const fulfillment of fulfillments) {
    if (fulfillment.tracking_number) {
      return fulfillment.tracking_number
    }
    if (fulfillment.tracking_numbers && fulfillment.tracking_numbers.length > 0) {
      return fulfillment.tracking_numbers[0]
    }
  }

  return null
}

function generateRecentActivities(orders: Order[]): OrderActivity[] {
  const activities: OrderActivity[] = []

  orders.forEach((order, index) => {
    if (index < 4) {
      const activityType = getActivityTypeFromStatus(order.status)
      activities.push({
        id: index + 1,
        type: activityType,
        orderId: order.id,
        description: getActivityDescription(activityType, order),
        user: ["María González", "Carlos Ruiz", "Ana López", "Sistema"][index % 4],
        timestamp: new Date(Date.now() - index * 3600000).toLocaleString('es-ES', {
          year: 'numeric',
          month: '2-digit',
          day: '2-digit',
          hour: '2-digit',
          minute: '2-digit'
        }),
        icon: getActivityIcon(activityType)
      })
    }
  })

  return activities
}

function getActivityTypeFromStatus(status: string): OrderActivity['type'] {
  switch (status) {
    case 'pending': return 'new_order'
    case 'in-production': return 'status_change'
    case 'shipped': return 'shipped'
    case 'delivered': return 'completed'
    case 'cancelled': return 'cancelled'
    default: return 'new_order'
  }
}

function getActivityDescription(type: OrderActivity['type'], order: Order): string {
  switch (type) {
    case 'new_order': return 'Nuevo pedido recibido'
    case 'status_change': return 'Estado cambiado a \'En Producción\''
    case 'shipped': return `Pedido enviado${order.trackingNumber ? ` - Tracking: ${order.trackingNumber}` : ''}`
    case 'completed': return 'Pedido completado y entregado'
    case 'cancelled': return 'Pedido cancelado'
    case 'payment': return 'Pago procesado correctamente'
    default: return 'Actividad en el pedido'
  }
}

function getActivityIcon(type: OrderActivity['type']): string {
  switch (type) {
    case 'new_order': return 'Plus'
    case 'status_change': return 'Factory'
    case 'shipped': return 'Truck'
    case 'completed': return 'CheckCircle'
    case 'cancelled': return 'XCircle'
    case 'payment': return 'DollarSign'
    default: return 'Activity'
  }
}

export async function getFilteredOrdersData(
  searchQuery?: string,
  statusFilter?: string,
  dateRange?: { start: string; end: string }
) {
  const data = await getOrdersData()

  if (data.error) return data

  let filteredOrders = data.ordersData

  if (searchQuery) {
    const query = searchQuery.toLowerCase()
    filteredOrders = filteredOrders.filter(order =>
      order.id.toLowerCase().includes(query) ||
      order.orderNumber.toLowerCase().includes(query) ||
      order.customer.name.toLowerCase().includes(query) ||
      order.customer.email.toLowerCase().includes(query) ||
      order.items.some(item => item.product.toLowerCase().includes(query))
    )
  }

  if (statusFilter && statusFilter !== 'all') {
    filteredOrders = filteredOrders.filter(order => order.status === statusFilter)
  }

  if (dateRange) {
    filteredOrders = filteredOrders.filter(order => {
      const orderDate = new Date(order.orderDate)
      const startDate = new Date(dateRange.start)
      const endDate = new Date(dateRange.end)
      return orderDate >= startDate && orderDate <= endDate
    })
  }

  return serializeData({
    ...data,
    ordersData: filteredOrders
  })
}

export async function updateOrderStatus(
  orderId: string,
  newStatus: string,
  notes?: string
) {
  const supabase = createServerClient()

  try {
    const { data: updatedOrder, error } = await supabase
      .from('shopify_orders')
      .update({
        status: newStatus,
        notes: notes,
        updated_at: new Date().toISOString(),
        ...(newStatus === 'delivered' && { completed_at: new Date().toISOString() })
      })
      .eq('shopify_order_number', orderId)
      .select()
      .single()

    if (error) throw error

    revalidatePath('/orders')

    return serializeData({
      success: true,
      data: updatedOrder,
      message: `Estado del pedido actualizado a ${newStatus}`
    })

  } catch (error: any) {
    return serializeData({
      success: false,
      error: error.message,
      message: 'Error al actualizar el estado del pedido'
    })
  }
}

export async function getOrderDetails(orderId: string) {
  const data = await getOrdersData()

  if (data.error) return { error: data.error, order: null }

  const order = data.ordersData.find(o => o.id === orderId || o.shopifyOrderId === orderId)

  if (!order) {
    return serializeData({
      error: 'Pedido no encontrado',
      order: null
    })
  }

  return serializeData({
    error: null,
    order
  })
}

export async function getOrdersAnalytics() {
  const data = await getOrdersData()

  if (data.error) return { error: data.error }

  const orders = data.ordersData

  const statusCounts = orders.reduce((acc, order) => {
    acc[order.status] = (acc[order.status] || 0) + 1
    return acc
  }, {} as Record<string, number>)

  const monthlyRevenue = [
    { month: 'Ene', revenue: 45000 },
    { month: 'Feb', revenue: 52000 },
    { month: 'Mar', revenue: 48000 },
    { month: 'Abr', revenue: 61000 },
    { month: 'May', revenue: 55000 },
    { month: 'Jun', revenue: 67000 },
  ]

  const productCounts = orders.reduce((acc, order) => {
    order.items.forEach(item => {
      acc[item.product] = (acc[item.product] || 0) + item.quantity
    })
    return acc
  }, {} as Record<string, number>)

  const topProducts = Object.entries(productCounts)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 5)
    .map(([product, count]) => ({ product, count }))

  return serializeData({
    error: null,
    analytics: {
      statusCounts,
      monthlyRevenue,
      topProducts,
      totalOrders: orders.length,
      totalRevenue: orders.reduce((sum, order) => sum + order.total, 0)
    }
  })
}