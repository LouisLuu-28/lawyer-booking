"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("http://localhost:5001/api/v1/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      if (!res.ok) {
        setError("Sai tài khoản hoặc mật khẩu");
        setLoading(false);
        return;
      }
      const data = await res.json();
      // data phải chứa thông tin role
      if (data.payload?.role?.toLowerCase() === "admin") {
        localStorage.setItem("isLoggedIn", "true");
        localStorage.setItem("accessToken", data.payload.accessToken || ""); // nếu có token thì lưu
        router.push("/admin");
      } else {
        setError("Tài khoản không có quyền vào trang admin");
      }
    } catch (err) {
      setError("Có lỗi kết nối API");
    }
    setLoading(false);
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-50 dark:bg-black">
      <form onSubmit={handleSubmit} className="w-full max-w-sm p-6 bg-white dark:bg-zinc-900 rounded shadow">
        <h2 className="text-2xl font-semibold mb-6 text-center">Đăng nhập Admin</h2>
        {error && <div className="text-red-500 text-center mb-4">{error}</div>}
        <div className="mb-4">
          <label className="block mb-1 font-medium">Email</label>
          <input type="text" className="w-full p-2 border rounded" value={email} onChange={e => setEmail(e.target.value)} />
        </div>
        <div className="mb-6">
          <label className="block mb-1 font-medium">Password</label>
          <input type="password" className="w-full p-2 border rounded" value={password} onChange={e => setPassword(e.target.value)} />
        </div>
        <button type="submit" className="w-full py-2 bg-black text-white rounded hover:bg-zinc-800" disabled={loading}>{loading ? "Đang đăng nhập..." : "Đăng nhập"}</button>
      </form>
    </div>
  );
}
