import Riwayat from "./riwayat";
import { Suspense } from "react";
import { connection } from "next/server";
import { createClient } from "@supabase/supabase-js";
import type { Barang } from "@/lib/plan";
import Rencana from "./rencana";
<Riwayat />

async function Stok() {
  await connection();
  const db = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!);
  const { data, error } = await db
    .from("barang")
    .select("nama, satuan, stok, jualPerHari:jual_per_hari, kemasan, isi, harga");

  if (error) return <p>{error.code} - {error.message}</p>;

  const barang = data as Barang[];
  const daftar = barang
    .map((b) => ({ ...b, sisaHari: b.stok / b.jualPerHari }))
    .sort((a, b) => a.sisaHari - b.sisaHari);

  return (
    <>
      <table className="w-full tabular-nums">
        <thead>
          <tr className="border-b-2 border-[#1D2A57] text-left">
            <th className="py-2">Barang</th>
            <th className="py-2 text-right">Stok</th>
            <th className="py-2 text-right">Habis dalam</th>
          </tr>
        </thead>
        <tbody>
          {daftar.map((b) => (
            <tr key={b.nama} className="border-b border-[#1D2A57]/15">
              <td className="py-3">{b.nama}</td>
              <td className="py-3 text-right">{b.stok} {b.satuan}</td>
              <td className={`py-3 text-right ${b.sisaHari < 3 ? "font-bold text-[#B3372F]" : ""}`}>
                {b.sisaHari.toFixed(1).replace(".", ",")} hari
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <Rencana barang={barang} />
    </>
  );
}

export default function Home() {
  return (
    <main className="min-h-screen bg-[#FCFCFA] p-6 text-[#1D2A57]">
      <div className="mx-auto max-w-2xl">
        <h1 className="text-2xl font-bold">Stok toko</h1>
        <p className="mt-1 mb-6">Diurutkan dari yang paling cepat habis.</p>
        <Suspense fallback={<p>Memuat stok...</p>}>
          <Stok />
        </Suspense>
      </div>
    </main>
  );
}