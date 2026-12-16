"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function OrderDetailPage() {
  const params = useParams();
  const id = params.id as string;

  const [order, setOrder] = useState<any>(null);
  const [supplierName, setSupplierName] = useState("");
  const [currentUserId, setCurrentUserId] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionMessage, setActionMessage] = useState("");

  const loadData = async () => {
    setLoading(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (session) setCurrentUserId(session.user.id);

      const [orderRes, suppliersRes] = await Promise.all([
        fetch(`http://127.0.0.1:8000/api/orders/${id}/`),
        fetch("http://127.0.0.1:8000/api/suppliers/"),
      ]);

      if (!orderRes.ok) throw new Error("Order not found");

      const orderData = await orderRes.json();
      const suppliersData = await suppliersRes.json();

      const found = suppliersData.find((s: any) => s.id === orderData.supplier);
      setSupplierName(found ? found.name : orderData.supplier);
      setOrder(orderData);
      setError("");
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (id) loadData();
  }, [id]);

  const handleApprove = async () => {
    setActionMessage("");
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      setActionMessage("You must be logged in.");
      return;
    }

    const res = await fetch(`http://127.0.0.1:8000/api/orders/${id}/`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${session.access_token}`,
      },
      body: JSON.stringify({ action: "approve" }),
    });

    const data = await res.json();
    if (!res.ok) {
      setActionMessage(`❌ ${data.error || "Could not approve"}`);
    } else {
      setActionMessage("✅ Order approved successfully");
      loadData();
    }
  };

  if (loading) return <div className="p-10 text-xl text-gray-900">Loading order... ⏳</div>;
  if (error) return <div className="p-10 text-xl text-red-600">Error: {error} 🚨</div>;
  if (!order) return <div className="p-10 text-xl text-gray-900">No order found.</div>;

  const isOwner = String(order.created_by) === String(currentUserId);

  return (
    <div className="p-10 font-sans max-w-3xl mx-auto">
      <Link href="/orders" className="text-blue-400 hover:underline">← Back to Orders</Link>
      <h1 className="text-3xl font-bold text-blue-400 mt-4 mb-6">Order Details</h1>

      <div className="bg-white text-gray-900 p-6 rounded-lg shadow border-2 border-gray-400 space-y-3">
        <p><strong>Order Number:</strong> {order.id.slice(0, 8)}…</p>
        <p><strong>Supplier:</strong> {supplierName}</p>
        <p><strong>Total:</strong> ${order.total}</p>
        <p>
          <strong>Status:</strong>{" "}
          <span
            className={
              order.status === "approved"
                ? "bg-green-100 text-green-800 px-2 py-1 rounded font-bold"
                : "bg-yellow-100 text-yellow-800 px-2 py-1 rounded font-bold"
            }
          >
            {order.status}
          </span>
        </p>
        <p>
          <strong>Created By:</strong>{" "}
          {isOwner ? "You" : `${String(order.created_by).slice(0, 8)}…`}
        </p>
      </div>

      {order.status === "pending" && (
        <button
          onClick={handleApprove}
          className="mt-6 bg-green-600 text-white px-6 py-3 rounded-lg font-bold hover:bg-green-700"
        >
          Approve Order
        </button>
      )}

      {actionMessage && (
        <div className="mt-4 p-4 bg-gray-100 text-gray-900 rounded-lg font-bold border border-gray-400">
          {actionMessage}
        </div>
      )}
    </div>
  );
}