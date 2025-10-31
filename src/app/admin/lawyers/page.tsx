import { LawyersTable } from "@/components/admin/lawyers-table"

export default function LawyersPage() {
  return (
    <div className="p-8 space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-foreground mb-2">Lawyers Management</h1>
        <p className="text-muted-foreground">Manage and view all lawyers</p>
      </div>

      <LawyersTable />
    </div>
  )
}
