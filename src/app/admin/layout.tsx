import type { Metadata } from "next"
import { Sidebar } from "@/components/admin/sidebar"
import { Header } from "@/components/admin/header"
import { AuthGuard } from "./auth-guard"

export const metadata: Metadata = {
  title: "Admin Dashboard - Lawyer Booking",
  description: "Admin dashboard for lawyer booking system",
}

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <AuthGuard>
      <div className="flex h-screen bg-background">
        <Sidebar />
        <div className="flex-1 flex flex-col overflow-hidden">
          <Header />
          <main className="flex-1 overflow-auto">{children}</main>
        </div>
      </div>
    </AuthGuard>
  )
}
