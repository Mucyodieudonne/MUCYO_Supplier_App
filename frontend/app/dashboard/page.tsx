"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function DashboardPage() {
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("");
  const [analytics, setAnalytics] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    const load = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        router.push("/login");
        return;
      }

      setEmail(session.user.email || "");
      const meta = session.user.user_metadata || {};
      const appMeta = session.user.app_metadata || {};
      setRole(meta.role || appMeta.role || "");

      fetch("http://127.0.0.1:8000/api/analytics/")
        .then((res) => res.json())
        .then((data) => setAnalytics(data))
        .catch(() => setAnalytics([]))
        .finally(() => setLoading(false));
    };
    load();
  }, [router]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push("/login");
  };

  if (loading) {
    return <div className="p-10 text-xl text-gray-900">Loading dashboard... ⏳</div>;
  }

  return (
    <div className="p-10 font-sans max-w-5xl mx-auto">
      {/* Top bar */}
      <div className="flex justify-between items-center mb-8 bg-white text-gray-900 p-5 rounded-lg border-2 border-gray-400">
        <div>
          <p className="text-sm text-gray-600 font-bold">Logged in as:</p>
          <p className="text-blue-700 font-bold">{email}</p>
          <span className="inline-block mt-1 bg-blue-100 text-blue-800 px-2 py-1 rounded text-xs font-bold uppercase">
            Role: {role || "user"}
          </span>
        </div>
        <button
          onClick={handleLogout}
          className="bg-red-500 text-white px-4 py-2 rounded-lg font-bold hover:bg-red-600"
        >
          Log Out
        </button>
      </div>

      <h1 className="text-4xl font-bold text-blue-400 mb-8">Dashboard</h1>

      {/* Role-based menu */}
      <div className="grid md:grid-cols-2 gap-5 mb-10">
        <Link
          href="/suppliers"
          className="bg-white text-gray-900 p-6 rounded-lg border-2 border-gray-400 hover:shadow-lg transition"
        >
          <h2 className="text-2xl font-bold mb-1">🏢 Suppliers</h2>
          <p className="text-gray-600">View supplier directory</p>
        </Link>

        <Link
          href="/orders"
          className="bg-white text-gray-900 p-6 rounded-lg border-2 border-gray-400 hover:shadow-lg transition"
        >
          <h2 className="text-2xl font-bold mb-1">📦 Purchase Orders</h2>
          <p className="text-gray-600">View all orders</p>
        </Link>

        <Link
          href="/orders/create"
          className="bg-white text-gray-900 p-6 rounded-lg border-2 border-gray-400 hover:shadow-lg transition"
        >
          <h2 className="text-2xl font-bold mb-1">➕ Create Order</h2>
          <p className="text-gray-600">Submit a new purchase order</p>
        </Link>

        {role === "approver" && (
          <Link
            href="/orders"
            className="bg-yellow-50 text-gray-900 p-6 rounded-lg border-2 border-yellow-500 hover:shadow-lg transition"
          >
            <h2 className="text-2xl font-bold mb-1">✅ Approvals Queue</h2>
            <p className="text-gray-700">Review pending orders (approver only)</p>
          </Link>
        )}
      </div>

      {/* Spend per Supplier (Analytics) */}
      <h2 className="text-2xl font-bold text-gray-100 mb-3">Spend per Supplier</h2>
      {analytics.length === 0 ? (
        <p className="text-gray-300">No spending data yet.</p>
      ) : (
        <div className="grid gap-3">
          {analytics.map((a) => (
            <div
              key={a.supplier_id}
              className="bg-white text-gray-900 p-4 rounded-lg border-2 border-gray-400 flex justify-between"
            >
              <span className="font-bold">{a.supplier_name}</span>
              <span className="text-green-700 font-bold">
                ${Number(a.total_spent).toFixed(2)}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}