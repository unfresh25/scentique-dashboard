import Header from "@/components/header"
import SideBar from "@/components/sidebar"
import { ProtectedRoute } from "@/components/protected-route"

export default function OrdersLayout({ children }: { children: React.ReactNode }) {
  return (
    <ProtectedRoute>
      <div className="flex min-h-screen">
        <div className="h-full sticky top-0">
          <SideBar />
        </div>
        <div className="flex-1 flex flex-col">
          <Header title="Gestión de Pedidos" />
          <main className="flex-1 p-6 space-y-6">
            {children}
          </main>
        </div>
      </div>
    </ProtectedRoute>
  )
}