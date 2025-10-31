"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts"
import { useEffect, useState } from "react"

interface RefundStat {
  status: string
  bookingCount: number
  totalAmount: number
}

interface RefundData {
  statistics: RefundStat[]
  totalBookings: number
  totalAmount: number
}

export function RefundChart() {
  const [data, setData] = useState<RefundData | null>(null)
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

        const response = await fetch("http://localhost:5001/api/v1/reports/refund-statistics", {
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
        console.error("Error fetching refund statistics:", error)
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [])

  const chartData = data?.statistics.map((item) => ({
    status: item.status.replace(/([A-Z])/g, " $1").trim(), // Convert camelCase to readable text
    bookings: item.bookingCount,
    amount: item.totalAmount,
  })) || []

  const CustomTooltip = ({ active, payload }: { active?: boolean; payload?: any[] }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-card border border-border rounded-lg p-3 shadow-lg">
          <p className="text-sm font-semibold text-foreground mb-1">{payload[0].payload.status}</p>
          <p className="text-sm text-muted-foreground">
            Bookings: <span className="font-medium text-foreground">{payload[0].value}</span>
          </p>
          <p className="text-sm text-muted-foreground">
            Amount: <span className="font-medium text-foreground">${payload[1].value.toLocaleString()}</span>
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
          <CardTitle>Refund Statistics</CardTitle>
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
        <div className="flex justify-between items-center">
          <CardTitle>Refund Statistics</CardTitle>
          <div className="text-sm text-muted-foreground">
            Total: <span className="font-semibold text-foreground">{data?.totalBookings || 0}</span> bookings | 
            <span className="font-semibold text-foreground ml-1">${(data?.totalAmount || 0).toLocaleString()}</span>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
            <XAxis dataKey="status" stroke="var(--color-muted-foreground)" />
            <YAxis stroke="var(--color-muted-foreground)" />
            <Tooltip content={<CustomTooltip />} />
            <Legend />
            <Bar dataKey="bookings" fill="#8884d8" name="Booking Count" />
            <Bar dataKey="amount" fill="#82ca9d" name="Total Amount ($)" />
          </BarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  )
}
