"use client"
import { useEffect } from "react"
import { useRouter } from "next/navigation"

export function AuthGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  useEffect(() => {
    if (typeof window !== "undefined" && localStorage.getItem("isLoggedIn") !== "true") {
      router.replace("/login");
    }
  }, [router]);
  return <>{children}</>;
}
