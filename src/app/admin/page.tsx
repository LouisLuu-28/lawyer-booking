import { DashboardStats } from "@/components/admin/dashboard-stats"
import { RecentBookings } from "@/components/admin/recent-bookings"
import { BookingChart } from "@/components/admin/booking-chart"
import { DomainChart } from "@/components/admin/domain-chart"
import { RefundChart } from "@/components/admin/refund-chart"

export default function AdminDashboard() {
  return (
    <div className="p-8 space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-foreground mb-2">Dashboard</h1>
        <p className="text-muted-foreground">Welcome to your admin dashboard</p>
      </div>

      {/* <DashboardStats /> */}

      {/* <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <BookingChart />
        </div>
        <div>
          <RecentBookings />
        </div>
      </div> */}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <DomainChart />
        <RefundChart />
      </div>
    </div>
  )
}
