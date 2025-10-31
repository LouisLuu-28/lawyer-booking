"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from "recharts"
import { useEffect, useState } from "react"

const COLORS = ["#0088FE", "#00C49F", "#FFBB28", "#FF8042", "#8884D8", "#82CA9D"]

interface DomainStat {
  domainId: number
  domainTitle: string
  parentId?: number
  bookingCount: number
  percentage: number
}

export function DomainChart() {
  const [data, setData] = useState<DomainStat[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchData = async () => {
      try {
        // Check if we're on client side
        if (typeof window === "undefined") {
          return
        }

        const token = localStorage.getItem("accessToken")

        if (!token) {
          console.error("No access token found")
          setLoading(false)
          return
        }

        const response = await fetch("http://localhost:5001/api/v1/reports/domain-statistics", {
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
        })

        if (response.status === 401) {
          console.error("Unauthorized - token may have expired")
          setLoading(false)
          return
        }

        const result = await response.json()
        if (result.status === 200 && result.payload) {
          setData(result.payload)
        }
      } catch (error) {
        console.error("Error fetching domain statistics:", error)
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [])

  const chartData = data.map((item) => ({
    name: item.domainTitle,
    value: item.bookingCount,
    percentage: item.percentage,
  }))

  const CustomTooltip = ({ active, payload }: { active?: boolean; payload?: any[] }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-card border border-border rounded-lg p-3 shadow-lg">
          <p className="text-sm font-semibold text-foreground">{payload[0].name}</p>
          <p className="text-sm text-muted-foreground">
            Bookings: <span className="font-medium text-foreground">{payload[0].value}</span>
          </p>
          <p className="text-sm text-muted-foreground">
            Percentage: <span className="font-medium text-foreground">{payload[0].payload.percentage.toFixed(2)}%</span>
          </p>
        </div>
      )
    }
    return null
  }

  if (loading) {
    return (
      <Card className="border-border">
        <CardHeader>
          <CardTitle>Domain Booking Distribution</CardTitle>
        </CardHeader>
        <CardContent className="flex items-center justify-center h-[300px]">
          <p className="text-muted-foreground">Loading...</p>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className="border-border">
      <CardHeader>
        <CardTitle>Domain Booking Distribution</CardTitle>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={300}>
          <PieChart>
            <Pie
              data={chartData}
              cx="50%"
              cy="50%"
              labelLine={false}
              label={(entry: any) => `${entry.name}: ${entry.percentage.toFixed(1)}%`}
              outerRadius={80}
              fill="#8884d8"
              dataKey="value"
            >
              {chartData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
              ))}
            </Pie>
            <Tooltip content={<CustomTooltip />} />
            <Legend />
          </PieChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  )
}
