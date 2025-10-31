"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"

const recentBookings = [
  { id: 1, member: "John Doe", lawyer: "Jane Smith", status: "completed", date: "2024-01-15" },
  { id: 2, member: "Alice Johnson", lawyer: "Bob Wilson", status: "pending", date: "2024-01-14" },
  { id: 3, member: "Charlie Brown", lawyer: "Diana Prince", status: "active", date: "2024-01-13" },
  { id: 4, member: "Eve Davis", lawyer: "Frank Miller", status: "completed", date: "2024-01-12" },
]

export function RecentBookings() {
  return (
    <Card className="border-border">
      <CardHeader>
        <CardTitle>Recent Bookings</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {recentBookings.map((booking) => (
            <div
              key={booking.id}
              className="flex items-center justify-between pb-4 border-b border-border last:border-0"
            >
              <div className="flex-1">
                <p className="font-medium text-foreground text-sm">{booking.member}</p>
                <p className="text-xs text-muted-foreground">{booking.lawyer}</p>
              </div>
              <Badge
                variant={
                  booking.status === "completed" ? "default" : booking.status === "active" ? "secondary" : "outline"
                }
              >
                {booking.status}
              </Badge>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
