"use client"

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Search, Filter, MoreHorizontal } from "lucide-react"

export interface Order {
  id: string
  customer: string
  product: string
  quantity: number
  total: string
  status: string
  avatar: string
}

interface RecentOrdersCardProps {
  orders: Order[]
}

export function RecentOrdersCard({ orders }: RecentOrdersCardProps) {
  return (
    <Card className="border-gray-200 bg-white">
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle className="text-lg font-semibold text-gray-900">
            Pedidos Recientes
          </CardTitle>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <Input
              placeholder="Buscar"
              className="w-64 pl-10 border-gray-200"
            />
          </div>
          <Button variant="outline" size="sm" className="border-gray-200 bg-transparent">
            <Filter className="mr-2 h-4 w-4" />
            Ordenar por
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow className="border-gray-200">
              <TableHead className="text-gray-600 font-medium">ID Pedido</TableHead>
              <TableHead className="text-gray-600 font-medium">Cliente</TableHead>
              <TableHead className="text-gray-600 font-medium">Producto</TableHead>
              <TableHead className="text-gray-600 font-medium">Cantidad</TableHead>
              <TableHead className="text-gray-600 font-medium">Total</TableHead>
              <TableHead className="text-gray-600 font-medium">Estado</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {orders.map((order) => (
              <TableRow key={order.id} className="border-gray-100 hover:bg-gray-50">
                <TableCell className="font-medium text-gray-900">{order.id}</TableCell>
                <TableCell>
                  <div className="flex items-center gap-3">
                    <Avatar className="h-8 w-8">
                      <AvatarFallback className="bg-blue-100 text-blue-700 text-xs font-medium">
                        {order.avatar}
                      </AvatarFallback>
                    </Avatar>
                    <span className="font-medium text-gray-900">{order.customer}</span>
                  </div>
                </TableCell>
                <TableCell className="text-gray-600">{order.product}</TableCell>
                <TableCell className="text-gray-600">{order.quantity}</TableCell>
                <TableCell className="font-semibold text-gray-900">${order.total}</TableCell>
                <TableCell>
                  <Badge
                    variant="outline"
                    className={
                      order.status === "Completado"
                        ? "border-green-200 text-green-800 bg-green-50"
                        : order.status === "Entregado"
                          ? "border-blue-200 text-blue-800 bg-blue-50"
                          : order.status === "Pendientes"
                            ? "border-yellow-200 text-yellow-800 bg-yellow-50"
                            : order.status === "Sin preparar"
                              ? "border-red-200 text-red-800 bg-red-50"
                              : "border-gray-200 text-gray-800 bg-gray-50"
                    }
                  >
                    {order.status}
                  </Badge>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}