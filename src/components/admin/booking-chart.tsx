"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts"

const data = [
  { month: "Jan", bookings: 400, completed: 240 },
  { month: "Feb", bookings: 300, completed: 221 },
  { month: "Mar", bookings: 200, completed: 229 },
  { month: "Apr", bookings: 278, completed: 200 },
  { month: "May", bookings: 189, completed: 220 },
  { month: "Jun", bookings: 239, completed: 250 },
]

export function BookingChart() {
  return (
    <Card className="border-border">
      <CardHeader>
        <CardTitle>Booking Trends</CardTitle>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={data}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
            <XAxis dataKey="month" stroke="var(--color-muted-foreground)" />
            <YAxis stroke="var(--color-muted-foreground)" />
            <Tooltip
              contentStyle={{
                backgroundColor: "var(--color-card)",
                border: `1px solid var(--color-border)`,
                borderRadius: "8px",
              }}
            />
            <Legend />
            <Line type="monotone" dataKey="bookings" stroke="var(--color-primary)" strokeWidth={2} />
            <Line type="monotone" dataKey="completed" stroke="var(--color-accent)" strokeWidth={2} />
          </LineChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  )
}
