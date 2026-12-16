"use client";

import { useState, useTransition, type ReactNode } from "react";
import { mintaAgen } from "./agen-actions";
import type { HasilAgen } from "@/lib/agen";
import type { Barang } from "@/lib/plan";
import DrafPesanan, { type Draf } from "./draf-pesanan";
import JejakAgen from "./jejak-agen";
import StokTabel from "./stok-tabel";

type Tab = "stok" | "riwayat";

const kolom =
  "mt-1 block w-full rounded-md border border-garis bg-white px-3 py-2 text-sm font-normal text-tinta";

export default function Aplikasi({ barang, riwayat }: { barang: Barang[]; riwayat: ReactNode }) {
  const [tab, setTab] = useState<Tab>("stok");
  const [instruksi, setInstruksi] = useState("Belanja stok untuk 7 hari ke depan, prioritaskan barang yang hampir habis.");
  const [hari, setHari] = useState("7");
  const [anggaran, setAnggaran] = useState("3000000");
  const [hasil, setHasil] = useState<HasilAgen | null>(null);
  const [draf, setDraf] = useState<Draf | null>(null);
  const [galat, setGalat] = useState("");
  const [bekerja, mulai] = useTransition();

  function susun() {
    setGalat("");
    mulai(async () => {
      const r = await mintaAgen({ instruksi, hari: Number(hari), anggaran: Number(anggaran) });
      if ("galat" in r) {
        setGalat(r.galat);
        return;
      }
      setHasil(r);
      const { hari: h, anggaran: a } = r;
      if (h && a) {
        setHari(String(h));
        setAnggaran(String(a));
        setDraf((d) => ({ hari: h, anggaran: a, versi: (d?.versi ?? 0) + 1 }));
      }
    });
  }

  const tabs: { id: Tab; nama: string }[] = [
    { id: "stok", nama: "1. Stok & Rencana Belanja" },
    { id: "riwayat", nama: "2. Verifikasi Nota & Riwayat" },
  ];

  return (
    <>
      <header className="flex flex-wrap items-center gap-x-6 gap-y-2 border-b border-garis px-6 pt-4">
        <div className="flex items-baseline gap-3 pb-3">
          <span className="text-2xl font-extrabold tracking-tight">Restokin</span>
          <span className="hidden border-l border-garis pl-3 text-xs text-tinta/60 sm:inline">
            Agen belanja toko sembako
          </span>
        </div>
        <div role="tablist" aria-label="Halaman" className="order-last flex w-full gap-6 md:order-none md:w-auto md:flex-1 md:justify-center">
          {tabs.map((t) => (
            <button key={t.id} type="button" role="tab" id={`tab-${t.id}`} aria-selected={tab === t.id}
              aria-controls={`panel-${t.id}`} onClick={() => setTab(t.id)}
              className={`border-b-2 pb-3 text-sm font-semibold ${
                tab === t.id ? "border-tinta" : "border-transparent text-tinta/60 hover:text-tinta"
              }`}>
              {t.nama}
            </button>
          ))}
        </div>
        <div className="ml-auto flex items-center gap-2 pb-3 text-sm">
          <span className="size-2 rounded-full bg-hijau" aria-hidden />
          <span>
            <b className="font-semibold">Toko Sembako Berkah</b>
            <span className="text-tinta/60"> · Tersambung</span>
          </span>
        </div>
      </header>

      <div role="tabpanel" id="panel-stok" aria-labelledby="tab-stok" hidden={tab !== "stok"}>
        <section aria-label="Instruksi belanja"
          className="m-6 grid gap-3 rounded-lg border border-garis bg-panel p-4 md:grid-cols-[1fr_auto_auto_auto] md:items-end">
          <label className="block text-xs font-semibold">
            Instruksi Belanja Pemilik
            <input value={instruksi} onChange={(e) => setInstruksi(e.target.value)} maxLength={300} className={kolom} />
          </label>
          <label className="block text-xs font-semibold">
            Target Hari
            <span className="mt-1 flex items-center rounded-md border border-garis bg-white px-3 py-2 md:w-32">
              <input type="number" min={1} max={60} value={hari} onChange={(e) => setHari(e.target.value)}
                className="w-full bg-transparent text-right font-mono text-sm font-normal outline-none" />
              <span className="ml-2 font-mono text-sm font-normal">hari</span>
            </span>
          </label>
          <label className="block text-xs font-semibold">
            Batas Anggaran
            <span className="mt-1 flex items-center rounded-md border border-garis bg-white px-3 py-2 md:w-44">
              <span className="mr-2 font-mono text-sm font-normal">Rp</span>
              <input type="number" min={1} step={100000} value={anggaran} onChange={(e) => setAnggaran(e.target.value)}
                className="w-full bg-transparent text-right font-mono text-sm font-normal outline-none" />
            </span>
          </label>
          <button type="button" onClick={susun} disabled={bekerja}
            className="rounded-md bg-tinta px-5 py-2.5 text-sm font-semibold text-white hover:bg-tinta/90 disabled:opacity-60">
            {bekerja ? "Agen bekerja..." : "Susun Rencana"}
          </button>
          {galat && <p role="alert" className="text-sm text-merah md:col-span-4">{galat}</p>}
        </section>

        <div className="grid grid-cols-[minmax(0,1fr)] gap-8 px-6 pb-8 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
          <div>
            <StokTabel barang={barang} />
            <JejakAgen langkah={hasil?.langkah ?? []} jawaban={hasil?.jawaban ?? ""} bekerja={bekerja} />
          </div>
          <DrafPesanan barang={barang} draf={draf} />
        </div>
      </div>

      <div role="tabpanel" id="panel-riwayat" aria-labelledby="tab-riwayat" hidden={tab !== "riwayat"} className="space-y-8 p-6">
        {riwayat}
        <section>
          <h2 className="text-lg font-bold">Verifikasi nota barang datang</h2>
          <p className="mt-2 rounded-lg border border-dashed border-tinta/30 p-4 text-sm text-tinta/70">
            Belum tersedia. Tahap berikutnya: foto nota dibaca, dicocokkan dengan pesanan, lalu pembayaran menunggu persetujuan kedua.
          </p>
        </section>
      </div>
    </>
  );
}