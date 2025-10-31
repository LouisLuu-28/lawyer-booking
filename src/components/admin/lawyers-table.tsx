"use client"

import { useEffect, useState, useCallback } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Search, Star, ChevronLeft, ChevronRight } from "lucide-react"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

interface Degree {
  degree?: string
  institution?: string
  year?: number
  certificate?: string | string[]
  field?: string
  honors?: string
  notes?: string
}

interface Education {
  degrees: Degree[]
  certifications?: string[]
}

interface Lawyer {
  id: number
  fullName: string
  phone: string
  dateOfBirth: string
  email: string
  status: boolean
  education: string | Education
  yearsOfExperience: number
  rating: number
  feeMultiplier: number
  domains?: Array<{ id: number; title: string; status: boolean; parentId?: number }>
  // Optional linkage when backend provides userId in some contexts
  userId?: number
}

interface Domain {
  id: number
  title: string
  status: boolean
  parentId?: number | null
}

interface DomainsResponse {
  payload: Domain[]
  status: number
  message: string
}

interface LawyersResponse {
  payload: {
    totalCount: number
    pageNumber: number
    pageSize: number
    totalPages: number
    data: Lawyer[]
  }
  status: number
  message: string
}

interface BookingItem {
  id: number
  userId: number
  lawyerId: number
  status: string
}

interface BookingsResponse {
  payload: {
    items: BookingItem[]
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

export function LawyersTable() {
  const [searchTerm, setSearchTerm] = useState("")
  const [lawyers, setLawyers] = useState<Lawyer[]>([])
  const [bookings, setBookings] = useState<BookingItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [pageNumber, setPageNumber] = useState(1)
  const [pageSize] = useState(10)
  const [totalPages, setTotalPages] = useState(1)
  const [totalCount, setTotalCount] = useState(0)
  const [pendingDeleteId, setPendingDeleteId] = useState<number | null>(null)
  const [deleteLoading, setDeleteLoading] = useState(false)
  const [selectedLawyer, setSelectedLawyer] = useState<Lawyer | null>(null)
  const [viewDialogOpen, setViewDialogOpen] = useState(false)
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false)
  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    phone: "",
    dateOfBirth: "",
    password: "",
    degrees: [] as Array<{ degree: string; institution: string; year: string }>,
    certifications: [] as string[],
    domainIds: [] as number[],
    yearsOfExperience: "",
    rating: "",
    feeMultiplier: "",
    status: true,
  })
  const [formErrors, setFormErrors] = useState<Record<string, string>>({})
  const [submitLoading, setSubmitLoading] = useState(false)
  const [newCertification, setNewCertification] = useState("")
  const [availableDomains, setAvailableDomains] = useState<Domain[]>([])

  // Degree options
  const degreeOptions = [
    "LLB",
    "LLM",
    "LL.B.",
    "LL.M.",
    "Diploma",
    "MPA",
    "S.J.D.",
    "Ph.D. in Law",
    "D.L.S.",
  ]

  // Certificate options
  const certificateOptions = [
    "Criminal Procedure Specialist",
    "Trial Advocacy Training",
    "Commercial Arbitration Expert",
    "Certificate of Legal Practice",
    "Legal Training Certificate",
    "Notary Public Certificate",
    "Judicial Officer Training Certificate",
    "Certificate in Legal English",
    "Certificate in International Law",
    "Certificate in International Trade Law",
    "Certificate in Commercial Arbitration",
  ]

  const fetchLawyers = useCallback(async () => {
    try {
      setLoading(true)
      setError("")
      if (typeof window === "undefined") return
      const token = localStorage.getItem("accessToken")
      if (!token) {
        setError("Vui lòng đăng nhập lại")
        return
      }
      const res = await fetch(`http://localhost:5001/api/v1/lawyers?pageNumber=${pageNumber}&pageSize=${pageSize}`,
        { headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` } })
      if (res.status === 401) {
        setError("Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại")
        localStorage.removeItem("isLoggedIn"); localStorage.removeItem("accessToken");
        if (typeof window !== "undefined") window.location.href = "/login"
        return
      }
      if (!res.ok) throw new Error(`Failed to fetch lawyers: ${res.status}`)
      const data: LawyersResponse = await res.json()
      if (data.payload) {
        setLawyers(data.payload.data || [])
        setTotalPages(data.payload.totalPages || 1)
        setTotalCount(data.payload.totalCount || 0)
      }
    } catch (e) {
      console.error("Error fetching lawyers:", e)
      setError("Có lỗi khi tải danh sách lawyers")
    } finally {
      setLoading(false)
    }
  }, [pageNumber, pageSize])

  const fetchBookings = useCallback(async () => {
    try {
      if (typeof window === "undefined") return
      const token = localStorage.getItem("accessToken")
      if (!token) return
      let all: BookingItem[] = []
      let p = 1
      let more = true
      while (more && p <= 10) {
        const res = await fetch(`http://localhost:5001/api/v1/booking/admin/bookings?pageNumber=${p}&pageSize=100`, {
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        })
        if (!res.ok) break
        const d: BookingsResponse = await res.json()
        if (d.payload?.items) { all = all.concat(d.payload.items); more = d.payload.hasNextPage; p++ } else { more = false }
      }
      setBookings(all)
    } catch (e) {
      console.error("Error fetching bookings:", e)
    }
  }, [])

  useEffect(() => { fetchLawyers(); fetchBookings() }, [fetchLawyers, fetchBookings])

  // Fetch domains
  const fetchDomains = useCallback(async () => {
    try {
      if (typeof window === "undefined") return
      const token = localStorage.getItem("accessToken")
      if (!token) return

      const res = await fetch("http://localhost:5001/api/v1/domains", {
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      })

      if (!res.ok) return

      const data: DomainsResponse = await res.json()
      if (data.payload) {
        setAvailableDomains(data.payload.filter(d => d.status))
      }
    } catch (e) {
      console.error("Error fetching domains:", e)
    }
  }, [])

  useEffect(() => { fetchDomains() }, [fetchDomains])

  const getCounts = (lawyerId: number) => {
    const items = bookings.filter(b => b.lawyerId === lawyerId)
    return {
      active: items.filter(b => b.status === "Pending").length,
      completed: items.filter(b => b.status === "Approved").length,
    }
  }

  const handleDelete = async (lawyer: Lawyer) => {
    try {
      setPendingDeleteId(lawyer.id); setDeleteLoading(true)
      if (typeof window === "undefined") return
      const token = localStorage.getItem("accessToken")
      if (!token) { setError("Vui lòng đăng nhập lại"); return }
      const userIdForDelete = lawyer.userId ?? lawyer.id
      const res = await fetch(`http://localhost:5001/api/v1/users/${userIdForDelete}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      })
      if (!res.ok) {
        let msg = `Không thể xóa (status ${res.status})`
        try { const j = await res.json(); msg = j?.message || msg } catch {}
        setError(msg); return
      }
      // Optimistic update
      setLawyers(prev => prev.filter(l => l.id !== lawyer.id))
      setTotalCount(prev => Math.max(0, prev - 1))
      fetchLawyers()
    } catch (e) {
      console.error("Error deleting lawyer:", e)
      setError("Có lỗi khi xóa lawyer")
    } finally { setDeleteLoading(false); setPendingDeleteId(null) }
  }

  const filteredLawyers = lawyers.filter(
    (lawyer) => lawyer.fullName.toLowerCase().includes(searchTerm.toLowerCase()) || lawyer.phone.includes(searchTerm),
  )

  // Handle add lawyer
  const handleAddLawyer = () => {
    setFormData({
      fullName: "",
      email: "",
      phone: "",
      dateOfBirth: "",
      password: "",
      degrees: [],
      certifications: [],
      domainIds: [],
      yearsOfExperience: "",
      rating: "",
      feeMultiplier: "",
      status: true,
    })
    setFormErrors({})
    setNewCertification("")
    setIsAddDialogOpen(true)
  }

  // Add degree
  const handleAddDegree = () => {
    try {
      setFormData((prev) => ({
        ...prev,
        degrees: [...prev.degrees, { degree: "", institution: "", year: "" }],
      }))
      console.log("Degree added successfully")
    } catch (error) {
      console.error("Error adding degree:", error)
      setFormErrors({ ...formErrors, education: "Không thể thêm degree. Vui lòng thử lại." })
    }
  }

  // Update degree
  const handleUpdateDegree = (index: number, field: string, value: string) => {
    try {
      setFormData((prev) => {
        const updated = [...prev.degrees]
        updated[index] = { ...updated[index], [field]: value }
        return { ...prev, degrees: updated }
      })
    } catch (error) {
      console.error("Error updating degree:", error)
    }
  }

  // Remove degree
  const handleRemoveDegree = (index: number) => {
    try {
      setFormData((prev) => ({
        ...prev,
        degrees: prev.degrees.filter((_, i) => i !== index),
      }))
      console.log("Degree removed successfully")
    } catch (error) {
      console.error("Error removing degree:", error)
    }
  }

  // Add certification
  const handleAddCertification = () => {
    if (newCertification.trim()) {
      setFormData({
        ...formData,
        certifications: [...formData.certifications, newCertification.trim()],
      })
      setNewCertification("")
    }
  }

  // Remove certification
  const handleRemoveCertification = (index: number) => {
    setFormData({
      ...formData,
      certifications: formData.certifications.filter((_, i) => i !== index),
    })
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

    // Validate degrees if provided
    formData.degrees.forEach((deg, idx) => {
      if (deg.degree || deg.institution || deg.year) {
        if (!deg.degree && !deg.institution && !deg.year) {
          errors[`degree_${idx}`] = "Degree phải có ít nhất degree/institution/year"
        }
        if (deg.year && (isNaN(Number(deg.year)) || Number(deg.year) < 1900 || Number(deg.year) > new Date().getFullYear())) {
          errors[`degree_${idx}_year`] = "Năm không hợp lệ"
        }
      }
    })

    // Validate education - required at least one degree
    if (formData.degrees.length === 0 || !formData.degrees.some(d => d.degree || d.institution || d.year)) {
      errors.education = "Phải thêm ít nhất một bằng cấp (degree)"
    }

    if (formData.yearsOfExperience && isNaN(Number(formData.yearsOfExperience))) {
      errors.yearsOfExperience = "Năm kinh nghiệm phải là số"
    } else if (formData.yearsOfExperience && Number(formData.yearsOfExperience) < 0) {
      errors.yearsOfExperience = "Năm kinh nghiệm phải >= 0"
    }

    if (formData.rating && isNaN(Number(formData.rating))) {
      errors.rating = "Rating phải là số"
    } else if (formData.rating && (Number(formData.rating) < 0 || Number(formData.rating) > 5)) {
      errors.rating = "Rating phải từ 0 đến 5"
    }

    if (formData.feeMultiplier && isNaN(Number(formData.feeMultiplier))) {
      errors.feeMultiplier = "Hệ số phí phải là số"
    } else if (formData.feeMultiplier && Number(formData.feeMultiplier) <= 0) {
      errors.feeMultiplier = "Hệ số phí phải > 0"
    }

    // Validate domains - required at least one
    if (!formData.domainIds || formData.domainIds.length === 0) {
      errors.domainIds = "Phải chọn ít nhất một lĩnh vực chuyên môn"
    }

    setFormErrors(errors)
    return Object.keys(errors).length === 0
  }

  // Submit add lawyer form
  const handleSubmitAddLawyer = async (e: React.FormEvent) => {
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

      // Normalize date to YYYY-MM-DD
      const dobNormalized = (() => {
        try {
          const d = new Date(formData.dateOfBirth)
          if (Number.isNaN(d.getTime())) return formData.dateOfBirth
          return d.toISOString().split('T')[0]
        } catch {
          return formData.dateOfBirth
        }
      })()

      // Build education object from form data
      // Normalize degree label variants and fix certifications order deterministically
      const normalizeDegree = (s?: string) => {
        if (!s) return undefined
        if (s === "LL.B.") return "LLB"
        if (s === "LL.M.") return "LLM"
        return s
      }
      // Fixed priority for certifications to match sample order expectations
      const certificationPriority: Record<string, number> = {
        "Legal Training Certificate": 0,
        "Criminal Procedure Specialist": 1,
        // Optionally prioritize other known items next
        "Trial Advocacy Training": 2,
      }
      const sortCertifications = (items: string[]) =>
        items
          .map((c, idx) => ({
            c,
            p: certificationPriority[c] ?? Number.MAX_SAFE_INTEGER,
            i: idx,
          }))
          .sort((a, b) => (a.p - b.p) || (a.i - b.i))
          .map((x) => x.c)

      const educationValue: Education = {
        degrees: formData.degrees
          .filter(d => d.degree || d.institution || d.year)
          .map(d => ({
            year: d.year ? Number(d.year) : undefined,
            degree: normalizeDegree(d.degree) || undefined,
            institution: d.institution || undefined,
          }))
          .filter(d => d.degree || d.institution || d.year), // Remove if all fields are undefined
        certifications: formData.certifications.length > 0 ? sortCertifications(formData.certifications) : undefined,
      }

      // Convert education to JSON string for API - always send education (required by backend)
      const educationString = JSON.stringify(educationValue)

      const requestBody = {
        fullName: formData.fullName.trim(),
        email: formData.email.trim(),
        phone: formData.phone.trim(),
        dateOfBirth: dobNormalized,
        password: formData.password,
        education: educationString,
        domainIds: formData.domainIds,
        yearsOfExperience: formData.yearsOfExperience ? Number(formData.yearsOfExperience) : 0,
        rating: formData.rating ? Number(formData.rating) : 0,
        feeMultiplier: formData.feeMultiplier ? Number(formData.feeMultiplier) : 1,
        status: formData.status,
      }

      console.log("Request body:", requestBody)
      console.log("Education string:", educationString)

      const response = await fetch("http://localhost:5001/api/v1/auth/register/lawyer", {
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
        let errorMessage = "Có lỗi khi tạo lawyer. Vui lòng thử lại."
        
        try {
          const errorData = await response.json()
          console.error("Error response:", errorData)
          console.error("Status:", response.status)
          
          if (errorData.message) {
            errorMessage = errorData.message
          } else if (errorData.error) {
            errorMessage = errorData.error
          } else if (errorData.payload?.message) {
            errorMessage = errorData.payload.message
          } else if (typeof errorData === 'string') {
            errorMessage = errorData
          }
          
          if (errorData.errors && Array.isArray(errorData.errors)) {
            const validationErrors = errorData.errors.map((err: { message?: string } | string) => 
              typeof err === 'string' ? err : err.message || ''
            ).filter(Boolean).join(", ")
            errorMessage = `Lỗi validation: ${validationErrors}`
          }

          // Handle specific error messages - ensure errorMessage is string
          const errorStr = String(errorMessage).toLowerCase()
          if (errorStr.includes("email") || errorStr.includes("duplicate")) {
            errorMessage = "Email hoặc số điện thoại đã được sử dụng. Vui lòng thử email/phone khác."
          } else if (errorStr.includes("domain")) {
            errorMessage = "Domain ID không hợp lệ. Vui lòng chọn lại lĩnh vực."
          }
        } catch (parseError) {
          console.error("Parse error:", parseError)
          const text = await response.text().catch(() => "")
          console.error("Error response text:", text)
          errorMessage = `Lỗi server (${response.status}): ${text || "Vui lòng thử lại sau."}`
        }
        
        setFormErrors({
          submit: errorMessage,
        })
        return
      }

      // Success - close dialog and refresh lawyers list
      setIsAddDialogOpen(false)
      setFormData({
        fullName: "",
        email: "",
        phone: "",
        dateOfBirth: "",
        password: "",
        degrees: [],
        certifications: [],
        domainIds: [],
        yearsOfExperience: "",
        rating: "",
        feeMultiplier: "",
        status: true,
      })
      setFormErrors({})
      setNewCertification("")
      await fetchLawyers()
      await fetchBookings()
    } catch (err) {
      console.error("Error creating lawyer:", err)
      setFormErrors({
        submit: err instanceof Error ? err.message : "Có lỗi kết nối API. Vui lòng thử lại.",
      })
    } finally {
      setSubmitLoading(false)
    }
  }

  const parseEducation = (raw: unknown): Education | null => {
    try {
      if (!raw) return null
      const value = typeof raw === "string" ? raw.trim() : raw
      if (typeof value === "string") {
        // Try JSON.parse if it looks like JSON
        if ((value.startsWith("{") && value.endsWith("}")) || (value.startsWith("[") && value.endsWith("]"))) {
          const parsed = JSON.parse(value)
          return normalizeEducationObject(parsed)
        }
        return null
      }
      if (typeof value === "object") {
        return normalizeEducationObject(value)
      }
      return null
    } catch {
      return null
    }
  }

  const normalizeEducationObject = (obj: unknown): Education | null => {
    if (!obj || typeof obj !== "object") return null
    const o = obj as Record<string, unknown>
    const degreesRaw = Array.isArray(o.degrees) ? o.degrees : []
    const degrees: Degree[] = degreesRaw
      .map((d: unknown) => {
        const rec = (d ?? {}) as Record<string, unknown>
        const certificate = Array.isArray(rec.certificate)
          ? rec.certificate.filter((x: unknown): x is string => typeof x === "string")
          : typeof rec.certificate === "string"
          ? rec.certificate
          : undefined
        return {
          degree: typeof rec.degree === "string" ? rec.degree : undefined,
          institution: typeof rec.institution === "string" ? rec.institution : undefined,
          year: typeof rec.year === "number" ? rec.year : undefined,
          certificate,
          field: typeof rec.field === "string" ? rec.field : undefined,
          honors: typeof rec.honors === "string" ? rec.honors : undefined,
          notes: typeof rec.notes === "string" ? rec.notes : undefined,
        }
      })
      .filter((d: Degree) => !!d.degree || !!d.institution || !!d.year)

    const certifications = Array.isArray(o.certifications)
      ? o.certifications.filter((c: unknown): c is string => typeof c === "string")
      : undefined

    if (!degrees.length && !certifications?.length) return null
    return { degrees, certifications }
  }

  const renderEducation = (education: string | Education) => {
    const ed = parseEducation(education)
    if (!ed) {
      // Fallback: show plain text if available
      if (typeof education === "string" && education.trim().length > 0) {
        return <span className="whitespace-pre-wrap break-words">{education}</span>
      }
      return <span className="text-muted-foreground">—</span>
    }

    return (
      <div className="space-y-2">
        {ed.degrees?.length ? (
          <ul className="list-disc pl-4 space-y-1">
            {ed.degrees.map((d, idx) => {
              const header = [d.degree, d.institution].filter(Boolean).join(" — ")
              const suffix = d.year ? ` (${d.year})` : ""
              const details: Array<{ label: string; value?: string | string[] }> = [
                d.field ? { label: "Field", value: d.field } : null,
                d.honors ? { label: "Honors", value: d.honors } : null,
                d.certificate
                  ? {
                      label: "Certificate",
                      value: Array.isArray(d.certificate) ? d.certificate.join(", ") : d.certificate,
                    }
                  : null,
                d.notes ? { label: "Notes", value: d.notes } : null,
              ].filter(Boolean) as Array<{ label: string; value: string }>

              return (
                <li key={idx}>
                  <div className="font-medium text-foreground">
                    {header || "Degree"}
                    {suffix}
                  </div>
                  {details.length > 0 && (
                    <ul className="list-[circle] pl-4 text-xs text-muted-foreground mt-1 space-y-0.5">
                      {details.map((it, i2) => (
                        <li key={i2}>
                          <span className="font-normal text-foreground/70">{it.label}:</span> {it.value}
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              )
            })}
          </ul>
        ) : null}

        {ed.certifications?.length ? (
          <div className="text-xs">
            <div className="font-semibold text-foreground mb-1">Certifications:</div>
            <ul className="list-disc pl-4 space-y-0.5 text-muted-foreground">
              {ed.certifications.map((c, i) => (
                <li key={i}>{c}</li>
              ))}
            </ul>
          </div>
        ) : null}
      </div>
    )
  }

  return (
    <Card className="border-border">
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>All Lawyers ({totalCount})</CardTitle>
        <Button className="bg-primary hover:bg-primary/90" onClick={handleAddLawyer}>
          Add Lawyer
        </Button>
      </CardHeader>
      <CardContent>
        <div className="mb-6">
          <div className="relative">
            <Search className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search by name or phone..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-destructive/10 text-destructive rounded-md">{error}</div>
        )}

        {loading ? (
          <div className="text-center py-8 text-muted-foreground">Đang tải dữ liệu...</div>
        ) : (
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-border">
                <th className="text-left py-3 px-4 font-semibold text-foreground">Lawyer</th>
                <th className="text-left py-3 px-4 font-semibold text-foreground">Phone</th>
                <th className="text-left py-3 px-4 font-semibold text-foreground">Education</th>
                <th className="text-left py-3 px-4 font-semibold text-foreground">Experience</th>
                <th className="text-left py-3 px-4 font-semibold text-foreground">Rating</th>
                <th className="text-left py-3 px-4 font-semibold text-foreground">Fee</th>
                <th className="text-left py-3 px-4 font-semibold text-foreground">Bookings</th>
                <th className="text-left py-3 px-4 font-semibold text-foreground">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredLawyers.map((lawyer) => {
                const { active, completed } = getCounts(lawyer.id)
                return (
                <tr key={lawyer.id} className="border-b border-border hover:bg-muted/50 transition-colors">
                  <td className="py-4 px-4">
                    <div className="flex items-center gap-3">
                      {/* <Avatar className="w-8 h-8">
                        <AvatarImage src={lawyer.avatar || "/placeholder.svg"} alt={lawyer.fullName} />
                        <AvatarFallback>{lawyer.fullName.charAt(0)}</AvatarFallback>
                      </Avatar> */}
                      <span className="font-medium text-foreground">{lawyer.fullName}</span>
                    </div>
                  </td>
                  <td className="py-4 px-4 text-muted-foreground">{lawyer.phone}</td>
                  <td className="py-4 px-4 text-muted-foreground text-sm">{renderEducation(lawyer.education)}</td>
                  <td className="py-4 px-4 text-muted-foreground">{lawyer.yearsOfExperience} yrs</td>
                  <td className="py-4 px-4">
                    <div className="flex items-center gap-1">
                      <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                      <span className="font-medium text-foreground">{lawyer.rating}</span>
                    </div>
                  </td>
                  <td className="py-4 px-4 text-muted-foreground">{lawyer.feeMultiplier}x</td>
                  <td className="py-4 px-4">
                    <div className="flex gap-2">
                      <Badge variant="secondary">{active} active</Badge>
                      <Badge variant="outline">{completed} done</Badge>
                    </div>
                  </td>
                  <td className="py-4 px-4">
                    <div className="flex gap-2">
                      <Button 
                        variant="ghost" 
                        size="sm"
                        onClick={() => {
                          setSelectedLawyer(lawyer)
                          setViewDialogOpen(true)
                        }}
                      >
                        View
                      </Button>
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button variant="destructive" size="sm">Delete</Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Xóa luật sư</AlertDialogTitle>
                            <AlertDialogDescription>Bạn có chắc muốn xóa {lawyer.fullName}? Hành động không thể hoàn tác.</AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Hủy</AlertDialogCancel>
                            <AlertDialogAction onClick={() => handleDelete(lawyer)} disabled={deleteLoading && pendingDeleteId === lawyer.id}>
                              {deleteLoading && pendingDeleteId === lawyer.id ? "Đang xóa..." : "Xóa"}
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                  </td>
                </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        )}

        {totalPages > 1 && (
          <div className="flex items-center justify-between mt-6">
            <div className="text-sm text-muted-foreground">Trang {pageNumber} / {totalPages} (Tổng: {totalCount})</div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={() => setPageNumber(p => Math.max(1, p-1))} disabled={pageNumber===1 || loading}>
                <ChevronLeft className="w-4 h-4 mr-1"/> Previous
              </Button>
              <Button variant="outline" size="sm" onClick={() => setPageNumber(p => Math.min(totalPages, p+1))} disabled={pageNumber===totalPages || loading}>
                Next <ChevronRight className="w-4 h-4 ml-1"/>
              </Button>
            </div>
          </div>
        )}
      </CardContent>

      {/* View Lawyer Dialog */}
      <Dialog open={viewDialogOpen} onOpenChange={setViewDialogOpen}>
        <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-2xl">Thông tin Luật sư</DialogTitle>
            <DialogDescription>
              Chi tiết đầy đủ về luật sư {selectedLawyer?.fullName}
            </DialogDescription>
          </DialogHeader>

          {selectedLawyer && (
            <div className="space-y-6 py-4">
              {/* Basic Information */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <h3 className="text-sm font-semibold text-muted-foreground mb-1">Họ và tên</h3>
                  <p className="text-base font-medium">{selectedLawyer.fullName}</p>
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-muted-foreground mb-1">Email</h3>
                  <p className="text-base">{selectedLawyer.email}</p>
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-muted-foreground mb-1">Số điện thoại</h3>
                  <p className="text-base">{selectedLawyer.phone}</p>
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-muted-foreground mb-1">Ngày sinh</h3>
                  <p className="text-base">{new Date(selectedLawyer.dateOfBirth).toLocaleDateString('vi-VN')}</p>
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-muted-foreground mb-1">Kinh nghiệm</h3>
                  <p className="text-base">{selectedLawyer.yearsOfExperience} năm</p>
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-muted-foreground mb-1">Đánh giá</h3>
                  <div className="flex items-center gap-1">
                    <Star className="w-5 h-5 fill-yellow-400 text-yellow-400" />
                    <span className="text-base font-medium">{selectedLawyer.rating}</span>
                  </div>
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-muted-foreground mb-1">Hệ số phí</h3>
                  <p className="text-base">{selectedLawyer.feeMultiplier}x</p>
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-muted-foreground mb-1">Trạng thái</h3>
                  <Badge variant={selectedLawyer.status ? "default" : "secondary"}>
                    {selectedLawyer.status ? "Hoạt động" : "Không hoạt động"}
                  </Badge>
                </div>
              </div>

              {/* Education */}
              <div>
                <h3 className="text-sm font-semibold text-muted-foreground mb-2">Học vấn</h3>
                <div className="bg-muted/50 rounded-md p-4">
                  {renderEducation(selectedLawyer.education)}
                </div>
              </div>

              {/* Domains */}
              {selectedLawyer.domains && selectedLawyer.domains.length > 0 && (
                <div>
                  <h3 className="text-sm font-semibold text-muted-foreground mb-2">Lĩnh vực chuyên môn</h3>
                  <div className="flex flex-wrap gap-2">
                    {selectedLawyer.domains.map((domain) => (
                      <Badge 
                        key={domain.id} 
                        variant={domain.status ? "default" : "outline"}
                        className="text-sm"
                      >
                        {domain.title}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}

              {/* Booking Stats */}
              <div>
                <h3 className="text-sm font-semibold text-muted-foreground mb-2">Thống kê đặt lịch</h3>
                <div className="flex gap-4">
                  <div className="bg-muted/50 rounded-md p-3 flex-1">
                    <div className="text-2xl font-bold text-primary">{getCounts(selectedLawyer.id).active}</div>
                    <div className="text-sm text-muted-foreground">Đang chờ</div>
                  </div>
                  <div className="bg-muted/50 rounded-md p-3 flex-1">
                    <div className="text-2xl font-bold text-green-600">{getCounts(selectedLawyer.id).completed}</div>
                    <div className="text-sm text-muted-foreground">Đã hoàn thành</div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Add Lawyer Dialog */}
      <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Thêm Luật sư mới</DialogTitle>
            <DialogDescription>
              Điền đầy đủ thông tin để tạo luật sư mới
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmitAddLawyer} className="space-y-4">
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

            {/* Email & Phone - Grid 2 columns */}
            <div className="grid grid-cols-2 gap-4">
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
            </div>

            {/* Date of Birth & Password - Grid 2 columns */}
            <div className="grid grid-cols-2 gap-4">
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

              <div>
                <label htmlFor="password" className="block text-sm font-medium mb-2">
                  Mật khẩu <span className="text-red-500">*</span>
                </label>
                <Input
                  id="password"
                  type="password"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  placeholder="Tối thiểu 6 ký tự"
                  className={formErrors.password ? "border-red-500" : ""}
                />
                {formErrors.password && (
                  <p className="text-sm text-red-500 mt-1">{formErrors.password}</p>
                )}
              </div>
            </div>

            {/* Education Section */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="block text-sm font-medium">
                  Học vấn <span className="text-red-500">*</span>
                </label>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleAddDegree}
                >
                  + Thêm Degree
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">Chứng chỉ chỉ nhập tại phần &quot;Chứng chỉ&quot; bên dưới (mức tổng quát), không nhập trong từng degree.</p>

              {formErrors.education && (
                <p className="text-sm text-red-500">{formErrors.education}</p>
              )}

              {/* Degrees */}
              {formData.degrees.length > 0 && (
                <div className="space-y-3">
                  {formData.degrees.map((deg, index) => (
                    <div key={index} className="border rounded-md p-3 space-y-2 bg-muted/30">
                      <div className="flex justify-between items-center mb-2">
                        <span className="text-sm font-medium">Degree #{index + 1}</span>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => handleRemoveDegree(index)}
                          className="h-6 px-2 text-destructive hover:text-destructive"
                        >
                          Xóa
                        </Button>
                      </div>
                      
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <Select
                            value={deg.degree}
                            onValueChange={(value: string) => handleUpdateDegree(index, "degree", value)}
                          >
                            <SelectTrigger className="text-sm">
                              <SelectValue placeholder="Chọn Degree" />
                            </SelectTrigger>
                            <SelectContent>
                              {degreeOptions.map((option) => (
                                <SelectItem key={option} value={option}>
                                  {option}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        <div>
                          <Input
                            placeholder="Institution"
                            value={deg.institution}
                            onChange={(e) => handleUpdateDegree(index, "institution", e.target.value)}
                            className="text-sm"
                          />
                        </div>
                        <div>
                          <Input
                            type="number"
                            placeholder="Year"
                            value={deg.year}
                            onChange={(e) => handleUpdateDegree(index, "year", e.target.value)}
                            className="text-sm"
                          />
                        </div>
                        {/* Per-degree certificate has been removed; certifications are managed globally below. */}
                      </div>
                      {formErrors[`degree_${index}`] && (
                        <p className="text-sm text-red-500">{formErrors[`degree_${index}`]}</p>
                      )}
                      {formErrors[`degree_${index}_year`] && (
                        <p className="text-sm text-red-500">{formErrors[`degree_${index}_year`]}</p>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {/* Certifications */}
              <div className="space-y-2">
                <label className="block text-sm font-medium">Chứng chỉ</label>
                <div className="flex gap-2">
                  <Select
                    value={newCertification}
                    onValueChange={(value: string) => setNewCertification(value)}
                  >
                    <SelectTrigger className="text-sm flex-1">
                      <SelectValue placeholder="Chọn chứng chỉ" />
                    </SelectTrigger>
                    <SelectContent>
                      {certificateOptions
                        .filter(opt => !formData.certifications.includes(opt))
                        .map((option) => (
                          <SelectItem key={option} value={option}>
                            {option}
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleAddCertification}
                  >
                    Thêm
                  </Button>
                </div>
                {formData.certifications.length > 0 && (
                  <div className="flex flex-wrap gap-2 mt-2">
                    {formData.certifications.map((cert, index) => (
                      <Badge key={index} variant="secondary" className="text-sm px-2 py-1">
                        {cert}
                        <button
                          type="button"
                          onClick={() => handleRemoveCertification(index)}
                          className="ml-2 text-muted-foreground hover:text-foreground"
                        >
                          ×
                        </button>
                      </Badge>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Domains Selection */}
            <div className="space-y-2">
              <label className="block text-sm font-medium">
                Lĩnh vực chuyên môn <span className="text-red-500">*</span>
              </label>
              <div className="border rounded-md p-3 max-h-48 overflow-y-auto space-y-2">
                {availableDomains.length === 0 ? (
                  <p className="text-sm text-muted-foreground">Đang tải danh sách lĩnh vực...</p>
                ) : (
                  availableDomains.map((domain) => (
                    <label key={domain.id} className="flex items-center gap-2 cursor-pointer hover:bg-muted/50 p-2 rounded">
                      <input
                        type="checkbox"
                        checked={formData.domainIds.includes(domain.id)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setFormData({
                              ...formData,
                              domainIds: [...formData.domainIds, domain.id],
                            })
                          } else {
                            setFormData({
                              ...formData,
                              domainIds: formData.domainIds.filter(id => id !== domain.id),
                            })
                          }
                        }}
                        className="w-4 h-4"
                      />
                      <span className="text-sm">{domain.title}</span>
                    </label>
                  ))
                )}
              </div>
              {formErrors.domainIds && (
                <p className="text-sm text-red-500 mt-1">{formErrors.domainIds}</p>
              )}
              {formData.domainIds.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-2">
                  {formData.domainIds.map((id) => {
                    const domain = availableDomains.find(d => d.id === id)
                    return domain ? (
                      <Badge key={id} variant="default" className="text-sm">
                        {domain.title}
                      </Badge>
                    ) : null
                  })}
                </div>
              )}
            </div>

            {/* Years, Rating, Fee - Grid 3 columns */}
            <div className="grid grid-cols-3 gap-4">
              <div>
                <label htmlFor="yearsOfExperience" className="block text-sm font-medium mb-2">
                  Kinh nghiệm (năm)
                </label>
                <Input
                  id="yearsOfExperience"
                  type="number"
                  min="0"
                  value={formData.yearsOfExperience}
                  onChange={(e) => setFormData({ ...formData, yearsOfExperience: e.target.value })}
                  placeholder="0"
                  className={formErrors.yearsOfExperience ? "border-red-500" : ""}
                />
                {formErrors.yearsOfExperience && (
                  <p className="text-sm text-red-500 mt-1">{formErrors.yearsOfExperience}</p>
                )}
              </div>

              <div>
                <label htmlFor="rating" className="block text-sm font-medium mb-2">
                  Đánh giá (0-5)
                </label>
                <Input
                  id="rating"
                  type="number"
                  min="0"
                  max="5"
                  step="0.1"
                  value={formData.rating}
                  onChange={(e) => setFormData({ ...formData, rating: e.target.value })}
                  placeholder="0"
                  className={formErrors.rating ? "border-red-500" : ""}
                />
                {formErrors.rating && (
                  <p className="text-sm text-red-500 mt-1">{formErrors.rating}</p>
                )}
              </div>

              <div>
                <label htmlFor="feeMultiplier" className="block text-sm font-medium mb-2">
                  Hệ số phí
                </label>
                <Input
                  id="feeMultiplier"
                  type="number"
                  min="0.1"
                  step="0.1"
                  value={formData.feeMultiplier}
                  onChange={(e) => setFormData({ ...formData, feeMultiplier: e.target.value })}
                  placeholder="1.0"
                  className={formErrors.feeMultiplier ? "border-red-500" : ""}
                />
                {formErrors.feeMultiplier && (
                  <p className="text-sm text-red-500 mt-1">{formErrors.feeMultiplier}</p>
                )}
              </div>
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
