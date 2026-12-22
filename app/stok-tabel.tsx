"use client";

import { useState, useTransition } from "react";
import type { Barang } from "@/lib/plan";
import ResetData from "./reset-data";
import { ubahStok } from "./stok-actions";

const BATAS_KRITIS = 1.5; // hari
const BATAS_MENIPIS = 7; // hari

function tingkat(sisaHari: number) {
  if (sisaHari < BATAS_KRITIS) return { label: "Kritis", kelas: "border-merah/40 bg-merah/10 text-merah" };
  if (sisaHari < BATAS_MENIPIS) return { label: "Menipis", kelas: "border-emas/40 bg-emas/10 text-emas" };
  return { label: "Aman", kelas: "border-hijau/40 bg-hijau/10 text-hijau" };
}

function SelStok({ barang }: { barang: Barang }) {
  const [edit, setEdit] = useState(false);
  const [nilai, setNilai] = useState("");
  const [galat, setGalat] = useState("");
  const [menyimpan, mulai] = useTransition();

  if (!edit) {
    return (
      <span className="inline-flex items-center gap-2">
        <span className="font-mono">{barang.stok} {barang.satuan}</span>
        <button type="button" aria-label={`Ubah stok ${barang.nama}`}
          onClick={() => { setNilai(String(barang.stok)); setGalat(""); setEdit(true); }}
          className="text-xs text-tinta/60 underline hover:text-tinta">Ubah</button>
      </span>
    );
  }

  return (
    <form className="inline-flex flex-col items-end gap-1"
      onSubmit={(e) => {
        e.preventDefault();
        if (nilai.trim() === "") { setGalat("Isi angkanya dulu."); return; }
        setGalat("");
        mulai(async () => {
          const r = await ubahStok({ nama: barang.nama, stok: Number(nilai) });
          if (r.ok) setEdit(false);
          else setGalat(r.pesan);
        });
      }}>
      <input type="number" min={0} max={100000} autoFocus value={nilai} onChange={(e) => setNilai(e.target.value)}
        aria-label={`Stok ${barang.nama} dalam ${barang.satuan}`}
        className="w-20 rounded border border-garis bg-white px-2 py-1 text-right font-mono" />
      <span className="flex gap-2 text-xs">
        <button type="submit" disabled={menyimpan} className="font-semibold underline">
          {menyimpan ? "Menyimpan..." : "Simpan"}
        </button>
        <button type="button" onClick={() => setEdit(false)} disabled={menyimpan} className="underline">Batal</button>
      </span>
      {galat && <span role="alert" className="text-xs text-merah">{galat}</span>}
    </form>
  );
}

export default function StokTabel({ barang }: { barang: Barang[] }) {
  const daftar = barang
    .map((b) => ({ ...b, sisaHari: b.stok / b.jualPerHari }))
    .sort((a, b) => a.sisaHari - b.sisaHari);

  return (
    <section>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-lg font-bold">Pantauan Stok Gudang</h2>
        <span className="text-xs text-tinta/60">{daftar.length} barang terpantau · Urut paling kritis</span>
      </div>
      <div className="mt-2 flex justify-end"><ResetData /></div>
      <div className="mt-2 overflow-x-auto rounded-lg border border-garis bg-panel">
        <table className="w-full min-w-[620px] text-sm">
          <thead>
            <tr className="text-left text-xs text-tinta/70">
              <th scope="col" className="px-3 py-3 font-medium">Barang</th>
              <th scope="col" className="whitespace-nowrap px-3 py-3 text-right font-medium">Sisa Stok</th>
              <th scope="col" className="px-3 py-3 text-right font-medium">Laku/Hari</th>
              <th scope="col" className="px-3 py-3 font-medium">Estimasi Habis</th>
              <th scope="col" className="px-3 py-3 font-medium">Pemasok</th>
            </tr>
          </thead>
          <tbody>
            {daftar.map((b) => {
              const t = tingkat(b.sisaHari);
              return (
                <tr key={b.nama} className="border-t border-garis">
                  <th scope="row" className="px-3 py-3 text-left font-semibold">{b.nama}</th>
                  <td className="whitespace-nowrap px-3 py-3 text-right"><SelStok barang={b} /></td>
                  <td className="whitespace-nowrap px-3 py-3 text-right font-mono">{b.jualPerHari} {b.satuan}/hari</td>
                  <td className="px-3 py-3">
                    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded border px-2 py-0.5 font-mono text-xs ${t.kelas}`}>
                      <span aria-hidden>●</span>
                      {b.sisaHari.toFixed(1).replace(".", ",")} hari · {t.label}
                    </span>
                  </td>
                  <td className="px-3 py-3">{b.pemasok}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}