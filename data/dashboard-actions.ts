"use server"

import { createServerClient } from "@/lib/supabase/server"

function serializeData<T>(data: T): T {
  return JSON.parse(JSON.stringify(data))
}

function getDateRange(period: 'yearly' | 'monthly' | 'weekly' = 'monthly') {
  const now = new Date()
  let startDate: Date

  switch (period) {
    case 'yearly':
      startDate = new Date(now.getFullYear(), 0, 1)
      break
    case 'monthly':
      startDate = new Date(now.getFullYear(), now.getMonth(), 1)
      break
    case 'weekly':
      const dayOfWeek = now.getDay()
      const daysToSubtract = dayOfWeek === 0 ? 6 : dayOfWeek - 1
      startDate = new Date(now)
      startDate.setDate(now.getDate() - daysToSubtract)
      startDate.setHours(0, 0, 0, 0)
      break
    default:
      startDate = new Date(now.getFullYear(), now.getMonth(), 1)
  }

  return startDate
}

function getChange(current: number, previous: number) {
  if (previous === 0) return { change: "+100%", trend: "up" }
  const diff = current - previous
  const percent = (diff / previous) * 100
  const trend = percent >= 0 ? "up" : "down"
  const change = `${Math.abs(percent).toFixed(1)}%`
  return { change, trend }
}

// Función para generar todos los días entre dos fechas
function generateAllDaysBetween(startDate: Date, endDate: Date): string[] {
  const days = []
  const currentDate = new Date(startDate)
  
  while (currentDate <= endDate) {
    days.push(currentDate.toISOString().split("T")[0])
    currentDate.setDate(currentDate.getDate() + 1)
  }
  
  return days
}

// Nueva interfaz para los parámetros de filtro de fecha
interface DateFilter {
  startDate?: Date;
  endDate?: Date;
}

export async function getDashboardData(
  topProductsPeriod: 'yearly' | 'monthly' | 'weekly' = 'yearly',
  dateFilter?: DateFilter
) {
  const supabase = createServerClient()

  try {
    // Si se proporciona un filtro de fecha personalizado, úsalo
    // De lo contrario, usar el comportamiento por defecto (últimos 30 días)
    let currentPeriodStart: Date
    let currentPeriodEnd: Date
    let previousPeriodStart: Date
    let previousPeriodEnd: Date

    if (dateFilter?.startDate && dateFilter?.endDate) {
      // Usar el rango de fechas personalizado
      currentPeriodStart = new Date(dateFilter.startDate)
      currentPeriodEnd = new Date(dateFilter.endDate)
      
      // Calcular el período anterior basado en la duración del período actual
      const periodDuration = currentPeriodEnd.getTime() - currentPeriodStart.getTime()
      previousPeriodEnd = new Date(currentPeriodStart.getTime() - 1) // Un día antes del inicio actual
      previousPeriodStart = new Date(previousPeriodEnd.getTime() - periodDuration)
    } else {
      // Comportamiento por defecto (últimos 30 días)
      currentPeriodEnd = new Date()
      currentPeriodStart = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
      previousPeriodEnd = new Date(currentPeriodStart.getTime() - 1)
      previousPeriodStart = new Date(Date.now() - 60 * 24 * 60 * 60 * 1000)
    }

    const { data: kpiOrderData, error: kpiError } = await supabase
      .from("shopify_orders")
      .select("order_data, status")
      .not("order_data", "is", null)

    if (kpiError) throw kpiError

    let totalRevenue = 0, productsSold = 0, totalOrdersCount = 0
    let prevRevenue = 0, prevProductsSold = 0, prevOrdersCount = 0

    const timeDiffsInHours: number[] = []
    const prevTimeDiffsInHours: number[] = []

    kpiOrderData?.forEach((order) => {
      try {
        const orderData = typeof order.order_data === 'string'
          ? JSON.parse(order.order_data)
          : order.order_data

        if (orderData?.created_at) {
          const orderDate = new Date(orderData.created_at)
          const orderValue = Number(orderData.total_price) || 0

          // Verificar si la orden está en el período actual
          if (orderDate >= currentPeriodStart && orderDate <= currentPeriodEnd) {
            totalRevenue += orderValue
            totalOrdersCount += 1
            if (Array.isArray(orderData.line_items)) {
              productsSold += orderData.line_items.reduce((sum: number, item: any) => sum + (Number(item.quantity) || 0), 0)
            }

            if (orderData?.fulfillments) {
              const fulfillmentCreatedAtStr = orderData.fulfillments?.[0]?.created_at ?? null;
              if (fulfillmentCreatedAtStr) {
                const fulfillmentCreatedAt = new Date(fulfillmentCreatedAtStr)
                const diffHours = (fulfillmentCreatedAt.getTime() - orderDate.getTime()) / (1000 * 60 * 60)
                if (!isNaN(diffHours) && diffHours >= 0) timeDiffsInHours.push(diffHours)
              }
            }

          // Verificar si la orden está en el período anterior
          } else if (orderDate >= previousPeriodStart && orderDate <= previousPeriodEnd) {
            prevRevenue += orderValue
            prevOrdersCount += 1
            if (Array.isArray(orderData.line_items)) {
              prevProductsSold += orderData.line_items.reduce((sum: number, item: any) => sum + (Number(item.quantity) || 0), 0)
            }

            if (orderData?.fulfillments) {
              const fulfillmentCreatedAtStr = orderData.fulfillments?.[0]?.created_at ?? null;
              if (fulfillmentCreatedAtStr) {
                const fulfillmentCreatedAt = new Date(fulfillmentCreatedAtStr)
                const diffHours = (fulfillmentCreatedAt.getTime() - orderDate.getTime()) / (1000 * 60 * 60)
                if (!isNaN(diffHours) && diffHours >= 0) prevTimeDiffsInHours.push(diffHours)
              }
            }
          }
        }
      } catch (parseError) {
        console.error("Error parsing order_data for KPIs:", parseError)
      }
    })

    function median(arr: number[]): number | null {
      if (arr.length === 0) return null
      const sorted = [...arr].sort((a, b) => a - b)
      const mid = Math.floor(sorted.length / 2)
      return sorted.length % 2 === 0
        ? (sorted[mid - 1] + sorted[mid]) / 2
        : sorted[mid]
    }

    const medianCurrent = median(timeDiffsInHours)
    const medianPrevious = median(prevTimeDiffsInHours)
    const rawMedianChange = medianCurrent !== null && medianPrevious !== null
      ? getChange(medianCurrent, medianPrevious)
      : { change: "N/A", trend: "flat" }

    const medianChange = {
      change: rawMedianChange.change,
      trend: rawMedianChange.trend === "up" ? "down" : rawMedianChange.trend === "down" ? "up" : "flat"
    }

    const revenueChange = getChange(totalRevenue, prevRevenue)
    const ordersChange = getChange(totalOrdersCount, prevOrdersCount)
    const productsChange = getChange(productsSold, prevProductsSold)

    const kpiData = [
      {
        id: 1,
        title: "Ingresos Totales",
        value: `$${totalRevenue.toLocaleString()}`,
        ...revenueChange,
        icon: "DollarSign",
      },
      {
        id: 2,
        title: "Productos Vendidos",
        value: productsSold.toLocaleString(),
        ...productsChange,
        icon: "ShoppingCart",
      },
      {
        id: 3,
        title: "Pedidos Totales",
        value: (totalOrdersCount || 0).toLocaleString(),
        ...ordersChange,
        icon: "Package",
      },
      {
        id: 4,
        title: "Tiempo Preparación",
        value: medianCurrent !== null ? `${medianCurrent.toFixed(1)} hrs` : "N/A",
        ...medianChange,
        icon: "Clock",
      },
    ]

    // -------------------- Sales Data - GENERAR TODOS LOS DÍAS --------------------
    const { data: rawSalesOrderData, error: rsError } = await supabase
      .from("shopify_orders")
      .select("order_data")
      .not("order_data", "is", null)

    if (rsError) throw rsError

    // Crear mapas para ambos períodos
    const salesDataMap = new Map()
    const salesDataPreviousMap = new Map()

    // Procesar todas las órdenes una sola vez
    rawSalesOrderData?.forEach((order) => {
      try {
        const orderData = typeof order.order_data === 'string'
          ? JSON.parse(order.order_data)
          : order.order_data

        if (orderData?.created_at && orderData?.total_price) {
          const orderDate = new Date(orderData.created_at)
          const orderValue = Number(orderData.total_price) || 0
          const dateKey = orderDate.toISOString().split("T")[0]
          
          // Período actual
          if (orderDate >= currentPeriodStart && orderDate <= currentPeriodEnd) {
            const currentValue = salesDataMap.get(dateKey) || 0
            salesDataMap.set(dateKey, currentValue + orderValue)
          }
          
          // Período anterior
          if (orderDate >= previousPeriodStart && orderDate <= previousPeriodEnd) {
            const currentValue = salesDataPreviousMap.get(dateKey) || 0
            salesDataPreviousMap.set(dateKey, currentValue + orderValue)
          }
        }
      } catch (parseError) {
        console.error("Error parsing order_data for sales:", parseError)
      }
    })

    // Generar TODOS los días del período actual (incluso los que no tienen ventas)
    const allCurrentDays = generateAllDaysBetween(currentPeriodStart, currentPeriodEnd)
    const salesData = allCurrentDays.map(date => ({
      day: date,
      value: salesDataMap.get(date) || 0, // 0 si no hay ventas ese día
      label: new Date(date).toLocaleDateString("es-ES", { day: "2-digit", month: "short" }),
      highlight: false,
    }))

    // Generar TODOS los días del período anterior
    const allPreviousDays = generateAllDaysBetween(previousPeriodStart, previousPeriodEnd)
    const salesDataPrevious = allPreviousDays.map(date => ({
      day: date,
      value: salesDataPreviousMap.get(date) || 0, // 0 si no hay ventas ese día
      label: new Date(date).toLocaleDateString("es-ES", { day: "2-digit", month: "short" }),
      highlight: false,
    }))

    // -------------------- Top Products - usar el filtro de fecha personalizado si está disponible --------------------
    const topProductsStartDate = dateFilter?.startDate ? new Date(dateFilter.startDate) : getDateRange(topProductsPeriod)
    const topProductsEndDate = dateFilter?.endDate ? new Date(dateFilter.endDate) : new Date()

    // Calcular período anterior para top products
    const topProductsPeriodDuration = topProductsEndDate.getTime() - topProductsStartDate.getTime()
    const topProductsPreviousEnd = new Date(topProductsStartDate.getTime() - 1)
    const topProductsPreviousStart = new Date(topProductsPreviousEnd.getTime() - topProductsPeriodDuration)

    const { data: rawOrdersWithData, error: rowdError } = await supabase
      .from("shopify_orders")
      .select("order_data, created_at")
      .not("order_data", "is", null)

    if (rowdError) throw rowdError

    const productSalesCurrent = new Map<string, { name: string, revenue: number }>()
    const productSalesPrevious = new Map<string, number>()

    rawOrdersWithData?.forEach((order) => {
      try {
        const orderData = typeof order.order_data === 'string'
          ? JSON.parse(order.order_data)
          : order.order_data

        const createdAt = new Date(order.created_at)
        const isCurrent = createdAt >= topProductsStartDate && createdAt <= topProductsEndDate
        const isPrevious = createdAt >= topProductsPreviousStart && createdAt <= topProductsPreviousEnd

        if (Array.isArray(orderData.line_items)) {
          orderData.line_items.forEach((item: any) => {
            const productKey = `${item.title || 'Producto sin nombre'}_${item.variant_title || ''}`
            const productName = item.variant_title
              ? `${item.title} - ${item.variant_title}`
              : item.title || 'Producto sin nombre'

            const quantity = Number(item.quantity) || 0
            const price = Number(item.price) || 0
            const revenue = quantity * price

            if (isCurrent) {
              const current = productSalesCurrent.get(productKey) || { name: productName, revenue: 0 }
              productSalesCurrent.set(productKey, {
                name: productName,
                revenue: current.revenue + revenue
              })
            } else if (isPrevious) {
              const prevRevenue = productSalesPrevious.get(productKey) || 0
              productSalesPrevious.set(productKey, prevRevenue + revenue)
            }
          })
        }
      } catch (parseError) {
        console.error("Error parsing order_data:", parseError)
      }
    })

    function getChangeForProducts(current: number, previous: number) {
      if (previous === 0) return { change: "+100%", trend: "up" }
      const diff = current - previous
      const percent = (diff / previous) * 100
      const trend = percent >= 0 ? "up" : "down"
      const change = `${percent >= 0 ? "+" : ""}${Math.abs(percent).toFixed(1)}%`
      return { change, trend }
    }

    const sortedProducts = Array.from(productSalesCurrent.entries())
      .map(([key, data]) => {
        const previousRevenue = productSalesPrevious.get(key) || 0
        const { change, trend } = getChangeForProducts(data.revenue, previousRevenue)
        return {
          id: key,
          name: data.name,
          sales: `$${data.revenue.toLocaleString()}`,
          percentage: data.revenue, // será normalizado más abajo
          change,
          trend
        }
      })
      .sort((a, b) => b.percentage - a.percentage)
      .slice(0, 5)

    const totalRevenueAcrossTopProducts = sortedProducts.reduce(
      (sum, p) => sum + p.percentage, 0
    )

    const topProducts = sortedProducts.map((product) => ({
      ...product,
      percentage: totalRevenueAcrossTopProducts > 0
        ? Math.round((product.percentage / totalRevenueAcrossTopProducts) * 100)
        : 0,
    }))

    // -------------------- Recent Orders - filtrar por el rango de fechas seleccionado --------------------
    const { data: rawRecentOrdersData, error: rroError } = await supabase
      .from("shopify_orders")
      .select("order_data, customer_name, customer_email, status")
      .not("order_data", "is", null)


    if (rroError) throw rroError

    const recentOrdersArray: any[] = []

    rawRecentOrdersData?.forEach((order) => {
      try {
        const orderData = typeof order.order_data === 'string'
          ? JSON.parse(order.order_data)
          : order.order_data

        const customerName = order.customer_name
        const customerEmail = order.customer_email
        const orderStatus = order.status

        if (orderData && orderData.created_at) {
          const orderDate = new Date(orderData.created_at)
          
          if (orderDate >= currentPeriodStart && orderDate <= currentPeriodEnd) {
            const getProductName = (lineItems: any[]) => {
              if (!lineItems || lineItems.length === 0) {
                return "Sin productos"
              } else if (lineItems.length === 1) {
                return lineItems[0].name || lineItems[0].title || "Producto sin nombre"
              } else {
                return "Múltiples productos"
              }
            }

            recentOrdersArray.push({
              id: String(orderData.id || orderData.order_number || ""),
              customer: customerName
                ? `${customerName}`
                : customerEmail || "N/A",
              product: getProductName(orderData.line_items),
              quantity: orderData.line_items?.reduce((sum: number, item: any) =>
                sum + (Number(item.quantity) || 0), 0) || 0,
              status: orderStatus || "unknown",
              total: `${Number(orderData.total_price || 0).toLocaleString()}`,
              date: new Date(orderData.created_at).toLocaleDateString("es-ES"),
              avatar: (() => {
                const name = customerName?.trim()
                if (name) {
                  const parts = name.split(/\s+/)
                  const firstInitial = parts[0]?.[0] || ""
                  const lastInitial = parts.length < 3 ? parts[parts.length - 1][0] : parts[parts.length - 2][0]
                  return `${firstInitial}${lastInitial}`.toUpperCase()
                } else if (customerEmail) {
                  return customerEmail.substring(0, 2).toUpperCase()
                } else {
                  return "??"
                }
              })(),              
              orderDate: new Date(orderData.created_at)
            })
          }
        }
      } catch (parseError) {
        console.error("Error parsing order_data for recent orders:", parseError)
      }
    })

    const recentOrders = recentOrdersArray
      .sort((a, b) => b.orderDate.getTime() - a.orderDate.getTime())
      .slice(0, 5)
      .map(({ orderDate, ...order }) => order)

    return serializeData({
      kpiData,
      salesData,
      salesDataPrevious,
      topProducts,
      recentOrders,
      error: null,
      periodInfo: {
        currentStart: currentPeriodStart.toISOString(),
        currentEnd: currentPeriodEnd.toISOString(),
        previousStart: previousPeriodStart.toISOString(), 
        previousEnd: previousPeriodEnd.toISOString(),
        isCustomRange: !!(dateFilter?.startDate && dateFilter?.endDate)
      }
    })
  } catch (error: any) {
    console.error("Error fetching dashboard data:", error.message)
    return serializeData({
      kpiData: [],
      salesData: [],
      topProducts: [],
      recentOrders: [],
      error: error.message,
    })
  }
}