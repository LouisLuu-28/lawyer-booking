"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Users, Briefcase, Calendar, TrendingUp } from "lucide-react"

export function DashboardStats() {
  const stats = [
    {
      title: "Total Members",
      value: "1,234",
      icon: Users,
      color: "bg-primary/10 text-primary",
      trend: "+12% from last month",
    },
    {
      title: "Total Lawyers",
      value: "89",
      icon: Briefcase,
      color: "bg-accent/10 text-accent",
      trend: "+5% from last month",
    },
    {
      title: "Active Bookings",
      value: "456",
      icon: Calendar,
      color: "bg-blue-100 text-blue-600",
      trend: "+23% from last month",
    },
    {
      title: "Revenue",
      value: "$45,231",
      icon: TrendingUp,
      color: "bg-green-100 text-green-600",
      trend: "+18% from last month",
    },
  ]

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      {stats.map((stat) => {
        const Icon = stat.icon

        return (
          <Card key={stat.title} className="border-border">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">{stat.title}</CardTitle>
              <div className={`p-2 rounded-lg ${stat.color}`}>
                <Icon className="w-4 h-4" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-foreground">{stat.value}</div>
              <p className="text-xs text-muted-foreground mt-1">{stat.trend}</p>
            </CardContent>
          </Card>
        )
      })}
    </div>
  )
}
