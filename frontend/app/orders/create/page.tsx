"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";

export default function CreateOrderPage() {
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [supplierId, setSupplierId] = useState("");
  const [item, setItem] = useState("");
  const [qty, setQty] = useState("");
  const [price, setPrice] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch("http://127.0.0.1:8000/api/suppliers/")
      .then((res) => res.json())
      .then((data) => {
        setSuppliers(data);
        if (data.length > 0) setSupplierId(data[0].id);
      })
      .catch(() => setError("Could not load suppliers"));
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage("");
    setError("");

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error("You must be logged in.");

      const total = parseFloat(qty) * parseFloat(price);

      // 1. Create purchase order
      const response = await fetch("http://127.0.0.1:8000/api/orders/", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          supplier: supplierId,
          total: total,
          created_by: session.user.id,
        }),
      });

      const data = await response.json();
      if (!response.ok) throw new Error(JSON.stringify(data));

      // 2. Save the PO item into po_items
      await fetch("http://127.0.0.1:8000/api/po-items/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          po: data.id,
          item: item,
          qty: parseInt(qty),
          price: parseFloat(price),
        }),
      });

      if (data.status === "approved") {
        setMessage(`Order created! Total $${total} is under $1000 → AUTO-APPROVED ✅`);
      } else {
        setMessage(`Order created! Total $${total} is over $1000 → PENDING approval ⏳`);
      }

      setItem("");
      setQty("");
      setPrice("");
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-10 font-sans max-w-2xl mx-auto">
      <div className="flex gap-6 mb-6">
        <Link href="/dashboard" className="text-blue-400 hover:underline">
          ← Dashboard
        </Link>
        <Link href="/orders" className="text-blue-400 hover:underline">
          ← Back to Orders
        </Link>
      </div>

      <div className="flex justify-between items-center mb-8">
        <h1 className="text-4xl font-bold text-blue-600">Create Order</h1>
      </div>

      <form onSubmit={handleSubmit} className="bg-white text-gray-900 p-6 rounded-lg shadow-md border-2 border-gray-400 space-y-4">
        <div>
          <label className="block font-bold mb-1">Supplier</label>
          <select
            value={supplierId}
            onChange={(e) => setSupplierId(e.target.value)}
            required
            className="w-full p-3 border rounded-lg"
          >
            {suppliers.map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="block font-bold mb-1">Item</label>
          <input
            type="text"
            value={item}
            onChange={(e) => setItem(e.target.value)}
            required
            placeholder="e.g. Laptop"
            className="w-full p-3 border rounded-lg"
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block font-bold mb-1">Quantity</label>
            <input
              type="number"
              min="1"
              value={qty}
              onChange={(e) => setQty(e.target.value)}
              required
              placeholder="e.g. 2"
              className="w-full p-3 border rounded-lg"
            />
          </div>
          <div>
            <label className="block font-bold mb-1">Unit Price ($)</label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              required
              placeholder="e.g. 600"
              className="w-full p-3 border rounded-lg"
            />
          </div>
        </div>

        <p className="text-sm text-gray-700 font-bold">
          Total: ${(parseFloat(qty || "0") * parseFloat(price || "0")).toFixed(2)}
        </p>

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-blue-600 text-white font-bold py-3 rounded-lg hover:bg-blue-700 disabled:bg-gray-400"
        >
          {loading ? "Submitting..." : "Submit Order"}
        </button>
      </form>

      {message && (
        <div className="mt-6 p-4 bg-green-100 text-green-900 rounded-lg font-bold border border-green-400">
          {message}
        </div>
      )}
      {error && (
        <div className="mt-6 p-4 bg-red-100 text-red-900 rounded-lg font-bold border border-red-400">
          Error: {error}
        </div>
      )}
    </div>
  );
}