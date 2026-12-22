import { Suspense } from "react";
import { connection } from "next/server";
import { db, KOLOM_BARANG } from "@/lib/db";
import type { Barang } from "@/lib/plan";
import Aplikasi from "./aplikasi";
import Nota from "./nota";
import Riwayat from "./riwayat";

async function Konten() {
  await connection();
  const { data, error } = await db().from("barang").select(KOLOM_BARANG);
  if (error) return <p role="alert" className="p-6">Stok gagal dimuat. Muat ulang halaman.</p>;
    return <Aplikasi barang={data as Barang[]} riwayat={<Riwayat />} nota={<Nota />} />;
}

export default function Home() {
  return (
    <main className="mx-auto max-w-7xl p-3 sm:p-6">
      <div className="overflow-hidden rounded-xl border border-garis bg-kertas shadow-sm">
        <Suspense fallback={<p className="p-6">Memuat stok...</p>}>
          <Konten />
        </Suspense>
      </div>
    </main>
  );
}