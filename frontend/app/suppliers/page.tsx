"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function SuppliersPage() {
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const router = useRouter();

  useEffect(() => {
    const checkUser = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        router.push("/login");
      }
    };

    checkUser();

    fetch("http://127.0.0.1:8000/api/suppliers/")
      .then((res) => {
        if (!res.ok) throw new Error("Failed to fetch suppliers");
        return res.json();
      })
      .then((data) => {
        setSuppliers(data);
        setLoading(false);
      })
      .catch((err) => {
        setError(err.message);
        setLoading(false);
      });
  }, [router]);

  if (loading) return <div className="p-10 text-xl text-gray-900">Loading suppliers... ⏳</div>;
  if (error) return <div className="p-10 text-xl text-red-600">Error: {error} 🚨</div>;

  return (
    <div className="p-10 font-sans max-w-4xl mx-auto">
      <Link href="/dashboard" className="text-blue-400 hover:underline block mb-6">
        ← Dashboard
      </Link>

      <h1 className="text-4xl font-bold mb-6 text-blue-400">Supplier Directory</h1>

      {suppliers.length === 0 ? (
        <p className="text-gray-300">No suppliers found.</p>
      ) : (
        <div className="grid gap-4">
          {suppliers.map((supplier: any) => (
            <div
              key={supplier.id}
              className="p-5 border-2 border-gray-400 rounded-lg shadow-sm bg-white text-gray-900"
            >
              <h2 className="text-2xl font-bold text-gray-900">{supplier.name}</h2>
              <p className="text-gray-600 font-medium">📞 {supplier.phone}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}