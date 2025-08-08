import { NextRequest, NextResponse } from "next/server"
import { createServerClient } from "@/lib/supabase/server"

function getDateRange(period: 'yearly' | 'monthly' | 'weekly') {
  const now = new Date()
  let startDate: Date, previousStart: Date

  switch (period) {
    case 'yearly':
      startDate = new Date(now.getFullYear(), 0, 1)
      previousStart = new Date(now.getFullYear() - 1, 0, 1)
      break
    case 'monthly':
      startDate = new Date(now.getFullYear(), now.getMonth(), 1)
      previousStart = new Date(now.getFullYear(), now.getMonth() - 1, 1)
      break
    case 'weekly':
      const dayOfWeek = now.getDay()
      const daysToSubtract = dayOfWeek === 0 ? 6 : dayOfWeek - 1
      startDate = new Date(now)
      startDate.setDate(now.getDate() - daysToSubtract)
      startDate.setHours(0, 0, 0, 0)
      previousStart = new Date(startDate)
      previousStart.setDate(startDate.getDate() - 7)
      break
    default:
      startDate = new Date(now.getFullYear(), 0, 1)
      previousStart = new Date(now.getFullYear() - 1, 0, 1)
  }

  return { startDate, previousStart }
}

function serializeData<T>(data: T): T {
  return JSON.parse(JSON.stringify(data))
}

type ProductStat = {
  name: string
  totalSales: number
  previousSales: number
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const period = (searchParams.get("period") || "yearly") as 'yearly' | 'monthly' | 'weekly'

  const supabase = createServerClient()

  try {
    const { startDate, previousStart } = getDateRange(period)

    const { data: orders, error } = await supabase
      .from("shopify_orders")
      .select("order_data, created_at")
      .not("order_data", "is", null)
      .gte("created_at", previousStart.toISOString()) // incluye ambos períodos

    if (error) throw error

    const salesMap = new Map<string, ProductStat>()

    orders?.forEach(order => {
      const createdAt = new Date(order.created_at)
      const orderData = typeof order.order_data === 'string'
        ? JSON.parse(order.order_data)
        : order.order_data

      if (Array.isArray(orderData?.line_items)) {
        orderData.line_items.forEach((item: any) => {
          const key = `${item.title || "Sin nombre"}_${item.variant_title || ""}`
          const name = item.variant_title
            ? `${item.title} - ${item.variant_title}`
            : item.title || "Producto sin nombre"

          const quantity = Number(item.quantity) || 0
          const price = parseFloat(item.price) || 0
          const total = quantity * price

          const current = salesMap.get(key) || { name, totalSales: 0, previousSales: 0 }

          if (createdAt >= startDate) {
            current.totalSales += total
          } else {
            current.previousSales += total
          }

          salesMap.set(key, current)
        })
      }
    })

    const sorted = Array.from(salesMap.values())
      .sort((a, b) => b.totalSales - a.totalSales)
      .slice(0, 5)

    const totalSalesTop = sorted.reduce((sum, p) => sum + p.totalSales, 0)

    const topProducts = sorted.map((p, i) => {
      const percentage = totalSalesTop > 0 ? Math.round((p.totalSales / totalSalesTop) * 100) : 0
      const change = p.previousSales > 0
        ? `${(((p.totalSales - p.previousSales) / p.previousSales) * 100).toFixed(1)}%`
        : 'N/A'
      const trend = p.previousSales === 0
        ? "up"
        : p.totalSales >= p.previousSales
          ? "up"
          : "down"

      return {
        id: String(i + 1),
        name: p.name,
        sales: `$${p.totalSales.toLocaleString(undefined, { maximumFractionDigits: 0 })}`,
        percentage,
        change,
        trend
      }
    })

    return NextResponse.json(serializeData({
      topProducts,
      period,
      dateRange: {
        start: startDate.toISOString(),
        end: new Date().toISOString()
      }
    }))
  } catch (err: any) {
    console.error("Error in top-products:", err.message)
    return NextResponse.json(
      serializeData({ topProducts: [], error: err.message }),
      { status: 500 }
    )
  }
}
