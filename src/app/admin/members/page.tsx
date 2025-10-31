import { MembersTable } from "@/components/admin/members-table"

export default function MembersPage() {
  return (
    <div className="p-8 space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-foreground mb-2">Members Management</h1>
        <p className="text-muted-foreground">Manage and view all members</p>
      </div>

      <MembersTable />
    </div>
  )
}
