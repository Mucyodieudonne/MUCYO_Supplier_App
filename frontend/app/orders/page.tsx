"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

export default function OrdersPage() {
  const [orders, setOrders] = useState<any[]>([]);
  const [role, setRole] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadOrders = () => {
    setLoading(true);
    fetch("http://127.0.0.1:8000/api/orders/")
      .then((res) => {
        if (!res.ok) throw new Error("Failed to fetch orders");
        return res.json();
      })
      .then((data) => {
        setOrders(data);
        setError("");
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    const getUser = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (session) {
        const meta = session.user.user_metadata || {};
        const appMeta = session.user.app_metadata || {};
        setRole(meta.role || appMeta.role || "");
      }
    };
    getUser();
    loadOrders();
  }, []);

  const handleApprove = async (orderId: string) => {
    setMessage("");
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      setMessage("You must be logged in.");
      return;
    }

    const res = await fetch(`http://127.0.0.1:8000/api/orders/${orderId}/`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${session.access_token}`,
      },
      body: JSON.stringify({ action: "approve" }),
    });

    const data = await res.json();
    if (!res.ok) {
      setMessage(`❌ ${data.error || "Approval failed"}`);
    } else {
      setMessage("✅ Order approved");
      loadOrders();
    }
  };

  const pendingOrders = orders.filter((o) => o.status === "pending");

  if (loading) return <div className="p-10 text-xl text-gray-900">Loading orders... ⏳</div>;
  if (error) return <div className="p-10 text-xl text-red-600">Error: {error} 🚨</div>;

  return (
    <div className="p-10 font-sans max-w-5xl mx-auto">
      <Link href="/dashboard" className="text-blue-400 hover:underline block mb-4">
        ← Dashboard
      </Link>

      <div className="flex justify-between items-center mb-6 gap-4">
        <h1 className="text-3xl font-bold text-blue-400">Purchase Orders</h1>
        <Link
          href="/orders/create"
          className="bg-blue-600 text-white px-5 py-2 rounded-lg font-bold hover:bg-blue-700"
        >
          + Create Order
        </Link>
      </div>

      {message && (
        <div className="mb-6 p-4 bg-gray-100 text-gray-900 border-2 border-gray-400 rounded-lg font-bold">
          {message}
        </div>
      )}

      {role === "approver" && (
        <div className="mb-10">
          <h2 className="text-2xl font-bold mb-3 text-yellow-400">
            Approvals Queue (Pending)
          </h2>
          {pendingOrders.length === 0 ? (
            <p className="text-gray-300">No pending orders right now. 🎉</p>
          ) : (
            <div className="grid gap-3">
              {pendingOrders.map((order) => (
                <div
                  key={order.id}
                  className="p-4 border-2 border-yellow-500 rounded-lg bg-yellow-50 text-gray-900 flex justify-between items-center"
                >
                  <div>
                    <p className="font-bold text-lg">Total: ${order.total}</p>
                    <p className="text-sm text-gray-700">
                      Order #{order.id.slice(0, 8)}
                    </p>
                  </div>
                  <button
                    onClick={() => handleApprove(order.id)}
                    className="bg-green-600 text-white px-4 py-2 rounded-lg font-bold hover:bg-green-700"
                  >
                    Approve
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <h2 className="text-2xl font-bold mb-3 text-gray-100">All Orders</h2>
      {orders.length === 0 ? (
        <p className="text-gray-300">No orders yet. Create the first one!</p>
      ) : (
        <div className="grid gap-4">
          {orders.map((order) => (
            <Link
              key={order.id}
              href={`/orders/${order.id}`}
              className="block p-5 border-2 border-gray-400 rounded-lg shadow-sm bg-white text-gray-900 hover:shadow-md transition"
            >
              <div className="flex justify-between">
                <p className="font-bold text-lg">Total: ${order.total}</p>
                <span
                  className={
                    order.status === "approved"
                      ? "bg-green-100 text-green-800 px-2 py-1 rounded font-bold"
                      : "bg-yellow-100 text-yellow-800 px-2 py-1 rounded font-bold"
                  }
                >
                  {order.status}
                </span>
              </div>
              <p className="text-gray-600 text-sm mt-1">
                Order #{order.id.slice(0, 8)}
              </p>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}