import { Geist, Geist_Mono } from "next/font/google"
import "./globals.css"
import { ToasterProvider } from "@/components/providers/toaster-provider"
import { AuthProvider } from "@/context/auth-context"

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
})

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
})

export const metadata = {
  title: "Scentique - Dashboard Management App",
  description: "Aplicación para el manejo de pedidos, inventario y ventas en Scentique.",
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased`}>
        <AuthProvider>
          {children}
        </AuthProvider>
        <ToasterProvider />
      </body>
    </html>
  )
}