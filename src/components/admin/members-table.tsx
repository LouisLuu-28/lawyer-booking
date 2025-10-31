"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Search, ChevronLeft, ChevronRight } from "lucide-react"

interface Member {
  id: number
  fullName: string
  phone: string
  dateOfBirth: string
  email: string
  status: boolean
}

interface Booking {
  id: number
  userId: number
  lawyerId: number
  availableSlotId: number
  status: string
  caseDescription: string
  createdAt: string
  appointment?: {
    id: number
    meetingURL: string
  }
  memberName?: string
  lawyerName?: string
  shiftTitle?: string
  bookedDate?: string
  fee?: number
  [key: string]: unknown
}

interface MembersResponse {
  payload: {
    totalCount: number
    pageNumber: number
    pageSize: number
    totalPages: number
    data: Member[]
  }
  status: number
  message: string
}

interface BookingsResponse {
  payload: {
    items: Booking[]
    pageNumber: number
    pageSize: number
    totalCount: number
    totalPages: number
    hasPreviousPage: boolean
    hasNextPage: boolean
  }
  status: number
  message: string
}

export function MembersTable() {
  const [searchTerm, setSearchTerm] = useState("")
  const [members, setMembers] = useState<Member[]>([])
  const [bookings, setBookings] = useState<Booking[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [pageNumber, setPageNumber] = useState(1)
  const [pageSize] = useState(10)
  const [totalPages, setTotalPages] = useState(1)
  const [totalCount, setTotalCount] = useState(0)
  const [selectedMember, setSelectedMember] = useState<Member | null>(null)
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false)
  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    phone: "",
    dateOfBirth: "",
    password: "",
    status: true,
  })
  const [formErrors, setFormErrors] = useState<Record<string, string>>({})
  const [submitLoading, setSubmitLoading] = useState(false)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
  const [deleteLoading, setDeleteLoading] = useState(false)

  // Fetch members
  const fetchMembers = async () => {
    try {
      setLoading(true)
      setError("")
      
      // Check if we're on client side and have token
      if (typeof window === "undefined") {
        return
      }
      
      const token = localStorage.getItem("accessToken")
      
      if (!token) {
        setError("Vui lòng đăng nhập lại")
        return
      }
      
      const response = await fetch(
        `http://localhost:5001/api/v1/members?pageNumber=${pageNumber}&pageSize=${pageSize}`,
        {
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
        }
      )

      if (response.status === 401) {
        setError("Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại")
        localStorage.removeItem("isLoggedIn")
        localStorage.removeItem("accessToken")
        // Optionally redirect to login
        if (typeof window !== "undefined") {
          window.location.href = "/login"
        }
        return
      }

      if (!response.ok) {
        throw new Error(`Failed to fetch members: ${response.status}`)
      }

      const data: MembersResponse = await response.json()
      
      if (data.payload) {
        setMembers(data.payload.data || [])
        setTotalPages(data.payload.totalPages || 1)
        setTotalCount(data.payload.totalCount || 0)
      }
    } catch (err) {
      setError("Có lỗi khi tải danh sách members")
      console.error("Error fetching members:", err)
    } finally {
      setLoading(false)
    }
  }

  // Fetch bookings
  const fetchBookings = async () => {
    try {
      // Check if we're on client side
      if (typeof window === "undefined") {
        return
      }
      
      const token = localStorage.getItem("accessToken")
      
      if (!token) {
        return
      }
      
      // Fetch all bookings (may need to fetch multiple pages if needed)
      let allBookings: Booking[] = []
      let currentPage = 1
      let hasMore = true

      while (hasMore && currentPage <= 10) { // Limit to 10 pages max
        const response = await fetch(
          `http://localhost:5001/api/v1/booking/admin/bookings?pageNumber=${currentPage}&pageSize=100`,
          {
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
          }
        )

        if (response.status === 401) {
          // Token expired, stop fetching
          break
        }

        if (!response.ok) {
          break
        }

        const data: BookingsResponse = await response.json()
        
        if (data.payload && data.payload.items) {
          allBookings = [...allBookings, ...data.payload.items]
          hasMore = data.payload.hasNextPage
          currentPage++
        } else {
          hasMore = false
        }
      }

      setBookings(allBookings)
    } catch (err) {
      console.error("Error fetching bookings:", err)
    }
  }

  useEffect(() => {
    fetchMembers()
    fetchBookings()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pageNumber])

  // Calculate active and completed bookings for each member
  const getMemberBookings = (memberId: number) => {
    const memberBookings = bookings.filter((booking) => booking.userId === memberId)
    const activeBookings = memberBookings.filter((b) => b.status === "Pending").length
    const completedBookings = memberBookings.filter((b) => b.status === "Approved").length
    return { activeBookings, completedBookings, allBookings: memberBookings }
  }

  // Handle view member details
  const handleViewMember = (member: Member) => {
    setSelectedMember(member)
    setIsDialogOpen(true)
  }

  // Get member bookings for display
  const getMemberBookingsForDisplay = (memberId: number) => {
    return bookings.filter((booking) => booking.userId === memberId)
  }

  // Handle delete member
  const handleDeleteMember = async () => {
    if (!selectedMember) return

    try {
      setDeleteLoading(true)
      
      if (typeof window === "undefined") {
        return
      }
      
      const token = localStorage.getItem("accessToken")
      
      if (!token) {
        setError("Vui lòng đăng nhập lại")
        return
      }

      // Some APIs expect userId instead of id; prefer userId when available
      const userId = (selectedMember as unknown as { userId?: number; id: number }).userId ?? selectedMember.id
      const response = await fetch(`http://localhost:5001/api/v1/users/${userId}`, {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      })

      if (response.status === 401) {
        setError("Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại")
        localStorage.removeItem("isLoggedIn")
        localStorage.removeItem("accessToken")
        if (typeof window !== "undefined") {
          window.location.href = "/login"
        }
        return
      }

      if (!response.ok) {
        let serverMessage = "Có lỗi khi xóa member. Vui lòng thử lại."
        try {
          const errJson = await response.json()
          console.error("Delete error response:", errJson)
          serverMessage = errJson?.message || errJson?.error || serverMessage
        } catch {
          const errText = await response.text().catch(() => "")
          console.error("Delete error text:", errText)
          if (errText) serverMessage = errText
        }
        setError(serverMessage)
        return
      }

      // Success - optimistic UI update then refresh
      setMembers(prev => prev.filter(m => m.id !== userId))
      setTotalCount(prev => Math.max(0, prev - 1))
      
      // Close dialogs
      setIsDeleteDialogOpen(false)
      setIsDialogOpen(false)
      setSelectedMember(null)
      // Refresh members list (non-blocking)
      fetchMembers()
    } catch (err) {
      setError("Có lỗi kết nối API. Vui lòng thử lại.")
      console.error("Error deleting member:", err)
    } finally {
      setDeleteLoading(false)
    }
  }

  // Handle add member
  const handleAddMember = () => {
    setFormData({
      fullName: "",
      email: "",
      phone: "",
      dateOfBirth: "",
      password: "",
      status: true,
    })
    setFormErrors({})
    setIsAddDialogOpen(true)
  }

  // Validate form
  const validateForm = () => {
    const errors: Record<string, string> = {}

    if (!formData.fullName.trim()) {
      errors.fullName = "Họ và tên không được để trống"
    }

    if (!formData.email.trim()) {
      errors.email = "Email không được để trống"
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      errors.email = "Email không hợp lệ"
    }

    if (!formData.phone.trim()) {
      errors.phone = "Số điện thoại không được để trống"
    } else if (!/^[0-9]{10,11}$/.test(formData.phone.replace(/\s/g, ""))) {
      errors.phone = "Số điện thoại không hợp lệ (10-11 số)"
    }

    if (!formData.dateOfBirth) {
      errors.dateOfBirth = "Ngày sinh không được để trống"
    } else {
      const birthDate = new Date(formData.dateOfBirth)
      const today = new Date()
      if (birthDate >= today) {
        errors.dateOfBirth = "Ngày sinh phải nhỏ hơn ngày hiện tại"
      }
    }

    if (!formData.password.trim()) {
      errors.password = "Mật khẩu không được để trống"
    } else if (formData.password.length < 6) {
      errors.password = "Mật khẩu phải có ít nhất 6 ký tự"
    }

    setFormErrors(errors)
    return Object.keys(errors).length === 0
  }

  // Submit add member form
  const handleSubmitAddMember = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!validateForm()) {
      return
    }

    try {
      setSubmitLoading(true)
      
      if (typeof window === "undefined") {
        return
      }
      
      const token = localStorage.getItem("accessToken")
      
      if (!token) {
        setError("Vui lòng đăng nhập lại")
        return
      }

      // Normalize date to YYYY-MM-DD to avoid backend parsing issues
      const dobNormalized = (() => {
        try {
          const d = new Date(formData.dateOfBirth)
          if (Number.isNaN(d.getTime())) return formData.dateOfBirth
          return d.toISOString().split('T')[0]
        } catch {
          return formData.dateOfBirth
        }
      })()

      const requestBody = {
        fullName: formData.fullName.trim(),
        email: formData.email.trim(),
        phone: formData.phone.trim(),
        dateOfBirth: dobNormalized,
        password: formData.password,
        status: formData.status,
      }

      console.log("Creating member with data:", requestBody)

      const response = await fetch("http://localhost:5001/api/v1/auth/register/member", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(requestBody),
      })

      if (response.status === 401) {
        setError("Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại")
        localStorage.removeItem("isLoggedIn")
        localStorage.removeItem("accessToken")
        if (typeof window !== "undefined") {
          window.location.href = "/login"
        }
        return
      }

      if (!response.ok) {
        let errorMessage = "Có lỗi khi tạo member. Vui lòng thử lại."
        
        try {
          const errorData = await response.json()
          console.error("Error response:", errorData)
          console.error("Status:", response.status)
          
          // Handle different error formats
          if (errorData.message) {
            errorMessage = errorData.message
          } else if (errorData.error) {
            errorMessage = errorData.error
          } else if (errorData.payload?.message) {
            errorMessage = errorData.payload.message
          } else if (typeof errorData === 'string') {
            errorMessage = errorData
          }
          
          // Handle validation errors
          if (errorData.errors && Array.isArray(errorData.errors)) {
            const validationErrors = errorData.errors.map((err: { message?: string } | string) => 
              typeof err === 'string' ? err : err.message || ''
            ).filter(Boolean).join(", ")
            errorMessage = `Lỗi validation: ${validationErrors}`
          }

          // Handle specific error messages
          const errorStr = String(errorMessage).toLowerCase()
          if (errorStr.includes("email") || errorStr.includes("duplicate")) {
            errorMessage = "Email hoặc số điện thoại đã được sử dụng. Vui lòng thử email/phone khác."
          }
        } catch (parseError) {
          console.error("Parse error:", parseError)
          // If JSON parsing fails, try to get text
          const text = await response.text().catch(() => "")
          console.error("Error response text:", text)
          errorMessage = `Lỗi server (${response.status}): ${text || "Vui lòng thử lại sau."}`
        }
        
        setFormErrors({
          submit: errorMessage,
        })
        return
      }

      // Success - close dialog and refresh members list
      setIsAddDialogOpen(false)
      setFormData({
        fullName: "",
        email: "",
        phone: "",
        dateOfBirth: "",
        password: "",
        status: true,
      })
      setFormErrors({})
      // Refresh members list
      await fetchMembers()
    } catch (err) {
      console.error("Error creating member:", err)
      setFormErrors({
        submit: err instanceof Error ? err.message : "Có lỗi kết nối API. Vui lòng thử lại.",
      })
    } finally {
      setSubmitLoading(false)
    }
  }

  const filteredMembers = members.filter(
    (member) => 
      member.fullName.toLowerCase().includes(searchTerm.toLowerCase()) || 
      member.phone.includes(searchTerm) ||
      member.email.toLowerCase().includes(searchTerm.toLowerCase())
  )

  return (
    <Card className="border-border">
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>All Members ({totalCount})</CardTitle>
        <Button 
          className="bg-primary hover:bg-primary/90"
          onClick={handleAddMember}
        >
          Add Member
        </Button>
      </CardHeader>
      <CardContent>
        <div className="mb-6">
          <div className="relative">
            <Search className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search by name, phone or email..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-destructive/10 text-destructive rounded-md">
            {error}
          </div>
        )}

        {loading ? (
          <div className="text-center py-8 text-muted-foreground">Đang tải dữ liệu...</div>
        ) : (
          <>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-border">
                <th className="text-left py-3 px-4 font-semibold text-foreground">Member</th>
                <th className="text-left py-3 px-4 font-semibold text-foreground">Phone</th>
                <th className="text-left py-3 px-4 font-semibold text-foreground">DOB</th>
                <th className="text-left py-3 px-4 font-semibold text-foreground">Active Bookings</th>
                <th className="text-left py-3 px-4 font-semibold text-foreground">Completed</th>
                <th className="text-left py-3 px-4 font-semibold text-foreground">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredMembers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-muted-foreground">
                    Không tìm thấy member nào
                  </td>
                </tr>
              ) : (
                filteredMembers.map((member) => {
                  const { activeBookings, completedBookings } = getMemberBookings(member.id)
                  return (
                <tr key={member.id} className="border-b border-border hover:bg-muted/50 transition-colors">
                  <td className="py-4 px-4">
                    <div className="flex items-center gap-3">
                      <span className="font-medium text-foreground">{member.fullName}</span>
                    </div>
                  </td>
                  <td className="py-4 px-4 text-muted-foreground">{member.phone}</td>
                      <td className="py-4 px-4 text-muted-foreground">
                        {new Date(member.dateOfBirth).toLocaleDateString("vi-VN")}
                      </td>
                  <td className="py-4 px-4">
                        <Badge variant="secondary">{activeBookings}</Badge>
                  </td>
                  <td className="py-4 px-4">
                        <Badge variant="outline">{completedBookings}</Badge>
                  </td>
                  <td className="py-4 px-4">
                        <Button 
                          variant="ghost" 
                          size="sm"
                          onClick={() => handleViewMember(member)}
                        >
                      View
                    </Button>
                  </td>
                </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between mt-6">
            <div className="text-sm text-muted-foreground">
              Trang {pageNumber} / {totalPages} (Tổng: {totalCount} members)
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPageNumber((prev) => Math.max(1, prev - 1))}
                disabled={pageNumber === 1 || loading}
              >
                <ChevronLeft className="w-4 h-4 mr-1" />
                Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPageNumber((prev) => Math.min(totalPages, prev + 1))}
                disabled={pageNumber === totalPages || loading}
              >
                Next
                <ChevronRight className="w-4 h-4 ml-1" />
              </Button>
            </div>
          </div>
        )}
          </>
        )}
      </CardContent>

      {/* Member Details Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Thông tin chi tiết Member</DialogTitle>
            <DialogDescription>
              Xem toàn bộ thông tin và lịch sử booking của member
            </DialogDescription>
          </DialogHeader>

          {selectedMember && (
            <div className="space-y-6">
              {/* Member Basic Information */}
              <div>
                <h3 className="text-lg font-semibold mb-4">Thông tin cơ bản</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">Họ và tên</label>
                    <p className="text-base font-medium">{selectedMember.fullName}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">Email</label>
                    <p className="text-base">{selectedMember.email}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">Số điện thoại</label>
                    <p className="text-base">{selectedMember.phone}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">Ngày sinh</label>
                    <p className="text-base">{new Date(selectedMember.dateOfBirth).toLocaleDateString("vi-VN")}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">Trạng thái</label>
                    <div className="mt-1">
                      <Badge variant={selectedMember.status ? "default" : "secondary"}>
                        {selectedMember.status ? "Hoạt động" : "Không hoạt động"}
                      </Badge>
                    </div>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-muted-foreground">Member ID</label>
                    <p className="text-base">#{selectedMember.id}</p>
                  </div>
                </div>
              </div>

              {/* Booking Statistics */}
              <div>
                <h3 className="text-lg font-semibold mb-4">Thống kê Booking</h3>
                <div className="grid grid-cols-3 gap-4">
                  <div className="p-4 border rounded-lg">
                    <p className="text-sm text-muted-foreground">Tổng số booking</p>
                    <p className="text-2xl font-bold">{getMemberBookingsForDisplay(selectedMember.id).length}</p>
                  </div>
                  <div className="p-4 border rounded-lg">
                    <p className="text-sm text-muted-foreground">Active Booking (Pending)</p>
                    <p className="text-2xl font-bold text-orange-600">
                      {getMemberBookings(selectedMember.id).activeBookings}
                    </p>
                  </div>
                  <div className="p-4 border rounded-lg">
                    <p className="text-sm text-muted-foreground">Completed (Approved)</p>
                    <p className="text-2xl font-bold text-green-600">
                      {getMemberBookings(selectedMember.id).completedBookings}
                    </p>
                  </div>
                </div>
              </div>

              {/* Booking History */}
              <div>
                <h3 className="text-lg font-semibold mb-4">Lịch sử Booking</h3>
                {getMemberBookingsForDisplay(selectedMember.id).length === 0 ? (
                  <p className="text-muted-foreground text-center py-8">Chưa có booking nào</p>
                ) : (
                  <div className="space-y-4 max-h-96 overflow-y-auto">
                    {getMemberBookingsForDisplay(selectedMember.id).map((booking) => (
                      <Card key={booking.id}>
                        <CardContent className="p-4">
                          <div className="flex justify-between items-start mb-2">
                            <div>
                              <p className="font-semibold">Booking #{booking.id}</p>
                              <p className="text-sm text-muted-foreground">
                                {booking.lawyerName && `Lawyer: ${booking.lawyerName}`}
                              </p>
                            </div>
                            <Badge 
                              variant={
                                booking.status === "Approved" 
                                  ? "default" 
                                  : booking.status === "Pending"
                                  ? "secondary"
                                  : "outline"
                              }
                            >
                              {booking.status}
                            </Badge>
                          </div>
                          <div className="grid grid-cols-2 gap-2 text-sm mt-3">
                            {booking.bookedDate && (
                              <div>
                                <span className="text-muted-foreground">Ngày: </span>
                                <span>{new Date(booking.bookedDate).toLocaleDateString("vi-VN")}</span>
                              </div>
                            )}
                            {booking.shiftTitle && (
                              <div>
                                <span className="text-muted-foreground">Ca: </span>
                                <span>{booking.shiftTitle}</span>
                              </div>
                            )}
                            {booking.fee && (
                              <div>
                                <span className="text-muted-foreground">Phí: </span>
                                <span>{booking.fee.toLocaleString("vi-VN")} VNĐ</span>
                              </div>
                            )}
                            {booking.createdAt && (
                              <div>
                                <span className="text-muted-foreground">Tạo lúc: </span>
                                <span>{new Date(booking.createdAt).toLocaleString("vi-VN")}</span>
                              </div>
                            )}
                          </div>
                          {booking.caseDescription && (
                            <div className="mt-3">
                              <p className="text-sm text-muted-foreground">Mô tả:</p>
                              <p className="text-sm mt-1">{booking.caseDescription}</p>
                            </div>
                          )}
                          {booking.appointment?.meetingURL && (
                            <div className="mt-3">
                              <a 
                                href={booking.appointment.meetingURL} 
                                target="_blank" 
                                rel="noopener noreferrer"
                                className="text-sm text-blue-600 hover:underline"
                              >
                                Link meeting: {booking.appointment.meetingURL}
                              </a>
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </div>

              {/* Actions */}
              <div className="flex justify-end gap-3 pt-4 border-t">
                <Button
                  variant="destructive"
                  onClick={() => setIsDeleteDialogOpen(true)}
                >
                  Xóa Member
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Xác nhận xóa Member</AlertDialogTitle>
            <AlertDialogDescription>
              Bạn có chắc chắn muốn xóa member <strong>{selectedMember?.fullName}</strong>? 
              Hành động này không thể hoàn tác.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteLoading}>Hủy</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteMember}
              disabled={deleteLoading}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleteLoading ? "Đang xóa..." : "Xóa"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Add Member Dialog */}
      <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Thêm Member mới</DialogTitle>
            <DialogDescription>
              Điền đầy đủ thông tin để tạo member mới
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmitAddMember} className="space-y-4">
            {/* Full Name */}
            <div>
              <label htmlFor="fullName" className="block text-sm font-medium mb-2">
                Họ và tên <span className="text-red-500">*</span>
              </label>
              <Input
                id="fullName"
                type="text"
                value={formData.fullName}
                onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                placeholder="Nhập họ và tên"
                className={formErrors.fullName ? "border-red-500" : ""}
              />
              {formErrors.fullName && (
                <p className="text-sm text-red-500 mt-1">{formErrors.fullName}</p>
              )}
            </div>

            {/* Email */}
            <div>
              <label htmlFor="email" className="block text-sm font-medium mb-2">
                Email <span className="text-red-500">*</span>
              </label>
              <Input
                id="email"
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                placeholder="example@email.com"
                className={formErrors.email ? "border-red-500" : ""}
              />
              {formErrors.email && (
                <p className="text-sm text-red-500 mt-1">{formErrors.email}</p>
              )}
            </div>

            {/* Phone */}
            <div>
              <label htmlFor="phone" className="block text-sm font-medium mb-2">
                Số điện thoại <span className="text-red-500">*</span>
              </label>
              <Input
                id="phone"
                type="tel"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                placeholder="0123456789"
                className={formErrors.phone ? "border-red-500" : ""}
              />
              {formErrors.phone && (
                <p className="text-sm text-red-500 mt-1">{formErrors.phone}</p>
              )}
            </div>

            {/* Date of Birth */}
            <div>
              <label htmlFor="dateOfBirth" className="block text-sm font-medium mb-2">
                Ngày sinh <span className="text-red-500">*</span>
              </label>
              <Input
                id="dateOfBirth"
                type="date"
                value={formData.dateOfBirth}
                onChange={(e) => setFormData({ ...formData, dateOfBirth: e.target.value })}
                max={new Date().toISOString().split('T')[0]}
                className={formErrors.dateOfBirth ? "border-red-500" : ""}
              />
              {formErrors.dateOfBirth && (
                <p className="text-sm text-red-500 mt-1">{formErrors.dateOfBirth}</p>
              )}
            </div>

            {/* Password */}
            <div>
              <label htmlFor="password" className="block text-sm font-medium mb-2">
                Mật khẩu <span className="text-red-500">*</span>
              </label>
              <Input
                id="password"
                type="password"
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                placeholder="Nhập mật khẩu (tối thiểu 6 ký tự)"
                className={formErrors.password ? "border-red-500" : ""}
              />
              {formErrors.password && (
                <p className="text-sm text-red-500 mt-1">{formErrors.password}</p>
              )}
            </div>

            {/* Status */}
            <div>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.checked })}
                  className="w-4 h-4"
                />
                <span className="text-sm font-medium">Trạng thái hoạt động</span>
              </label>
            </div>

            {/* Submit Error */}
            {formErrors.submit && (
              <div className="p-3 bg-destructive/10 text-destructive rounded-md text-sm">
                {formErrors.submit}
              </div>
            )}

            {/* Form Actions */}
            <div className="flex justify-end gap-3 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setIsAddDialogOpen(false)
                  setFormErrors({})
                }}
                disabled={submitLoading}
              >
                Hủy
              </Button>
              <Button
                type="submit"
                className="bg-primary hover:bg-primary/90"
                disabled={submitLoading}
              >
                {submitLoading ? "Đang lưu..." : "Lưu"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </Card>
  )
}
