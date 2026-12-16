"use client";

import { useState, useTransition } from "react";
import { simpanPesanan, type Tautan } from "./actions";
import { buatRencana, type Barang } from "@/lib/plan";

export type Draf = { hari: number; anggaran: number; versi: number };

const rupiah = (n: number) => "Rp " + n.toLocaleString("id-ID");
const tombolKecil =
  "size-7 rounded border border-garis bg-white leading-none hover:bg-panel disabled:opacity-40";

function Kerangka({ judulSlip, children }: { judulSlip: string; children: React.ReactNode }) {
  return (
    <aside className="rounded-lg border border-dashed border-tinta/30 bg-white p-5 lg:sticky lg:top-6">
      <span className="inline-block rounded border border-tinta/60 px-2 py-0.5 font-mono text-[11px] font-semibold tracking-wide">
        GERBANG PERSETUJUAN 1 · DRAF PESANAN
      </span>
      <h2 className="mt-3 text-lg font-bold">Draf Pesanan &amp; Gerbang Persetujuan</h2>
      <p className="mt-1 border-b border-dashed border-tinta/30 pb-4 font-mono text-[11px] uppercase tracking-wide text-tinta/60">
        {judulSlip}
      </p>
      {children}
    </aside>
  );
}

function DrafIsi({ barang, draf }: { barang: Barang[]; draf: Draf }) {
  const [ubahan, setUbahan] = useState<Record<string, number>>({});
  const [status, setStatus] = useState<"draf" | "disetujui" | "ditolak">("draf");
  const [galat, setGalat] = useState("");
  const [info, setInfo] = useState("");
  const [tautan, setTautan] = useState<Tautan[]>([]);
  const [dibuka, setDibuka] = useState<string[]>([]);
  const [menyimpan, mulai] = useTransition();

  const baris = buatRencana(barang, draf.anggaran, draf.hari).baris.map((b) => {
    const jumlah = ubahan[b.nama] ?? b.dibeli;
    return { ...b, jumlah, subtotal: jumlah * b.harga };
  });
  const total = baris.reduce((t, b) => t + b.subtotal, 0);
  const sisa = draf.anggaran - total;
  const lewat = sisa < 0;
  const terkunci = status !== "draf";
  const jumlahPemasok = new Set(baris.filter((b) => b.jumlah > 0).map((b) => b.pemasok)).size;

  const ubah = (nama: string, n: number) =>
    setUbahan({ ...ubahan, [nama]: Math.min(10000, Math.max(0, n)) });

  function putuskan(keputusan: "disetujui" | "ditolak") {
    setGalat("");
    mulai(async () => {
      const r = await simpanPesanan({
        hari: draf.hari,
        anggaran: draf.anggaran,
        status: keputusan,
        jumlah: Object.fromEntries(baris.map((b) => [b.nama, b.jumlah])),
        totalDilihat: total,
      });
      if (!r.ok) setGalat(r.pesan);
      else {
        setInfo(r.pesan);
        setTautan(r.tautan ?? []);
        setStatus(keputusan);
      }
    });
  }

  function buatBaru() {
    setUbahan({});
    setStatus("draf");
    setGalat("");
    setInfo("");
    setTautan([]);
    setDibuka([]);
  }

  return (
    <Kerangka judulSlip={`Draf · ${jumlahPemasok} pemasok · ${draf.hari} hari`}>
      <ul className="divide-y divide-garis">
        {baris.map((b) => (
          <li key={b.nama} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 py-3">
            <div className="min-w-0 flex-1 basis-36">
              <p className="text-sm font-semibold">{b.nama}</p>
              <p className="text-xs text-tinta/60">{b.pemasok}</p>
              {b.jumlah < b.diminta && (
                <p className="text-xs text-emas">butuh {b.diminta} {b.kemasan}</p>
              )}
            </div>
            <div className="ml-auto flex shrink-0 items-center gap-1">
              <button type="button" aria-label={`Kurangi ${b.nama}`} className={tombolKecil}
                disabled={terkunci || b.jumlah <= 0} onClick={() => ubah(b.nama, b.jumlah - 1)}>−</button>
              <span className="w-8 text-center font-mono text-sm" aria-live="polite">{b.jumlah}</span>
              <button type="button" aria-label={`Tambah ${b.nama}`} className={tombolKecil}
                disabled={terkunci} onClick={() => ubah(b.nama, b.jumlah + 1)}>+</button>
              <span className="w-9 pl-1 text-xs text-tinta/60">{b.kemasan}</span>
              <span className="w-24 text-right font-mono text-sm">{rupiah(b.subtotal)}</span>
            </div>
          </li>
        ))}
      </ul>

      <dl className="mt-2 space-y-2 border-t border-dashed border-tinta/30 pt-4 text-sm">
        <div className="flex justify-between text-tinta/70">
          <dt>Batas Anggaran</dt><dd className="font-mono">{rupiah(draf.anggaran)}</dd>
        </div>
        <div className="flex justify-between text-base font-bold">
          <dt>Total Belanja</dt><dd className="font-mono">{rupiah(total)}</dd>
        </div>
        <div className={`flex justify-between ${lewat ? "font-semibold text-merah" : "text-hijau"}`}>
          <dt>{lewat ? "Melebihi Anggaran" : "Sisa Anggaran"}</dt>
          <dd className="font-mono">{rupiah(Math.abs(sisa))}</dd>
        </div>
      </dl>

      {galat && <p role="alert" className="mt-3 text-sm text-merah">{galat}</p>}

      {status === "draf" ? (
        <div className="mt-5 space-y-2">
          <button type="button" onClick={() => putuskan("disetujui")}
            disabled={menyimpan || lewat || total === 0}
            className="w-full rounded-md bg-tinta px-4 py-3 text-sm font-semibold text-white hover:bg-tinta/90 disabled:opacity-40">
            {menyimpan ? "Menyimpan..." : "Setujui Pesanan"}
          </button>
          <button type="button" onClick={() => putuskan("ditolak")} disabled={menyimpan}
            className="w-full rounded-md border border-garis bg-white px-4 py-3 text-sm font-semibold hover:bg-panel disabled:opacity-40">
            Tolak Draf
          </button>
          <p className="pt-1 text-xs text-tinta/60">
            Setelah disetujui, muncul tombol WhatsApp untuk tiap pemasok. Kamu yang menekan kirim.
          </p>
        </div>
      ) : (
        <div role="status" className="mt-5 rounded-md border border-current p-3 text-sm">
          <p className={status === "disetujui" ? "font-semibold text-hijau" : "font-semibold text-merah"}>
            {info}
          </p>
          {tautan.length > 0 && (
            <ul className="mt-3 space-y-2">
              {tautan.map((t) => (
                <li key={t.pemasok}>
                  {t.url ? (
                    <a href={t.url} target="_blank" rel="noopener noreferrer"
                      onClick={() => setDibuka((d) => (d.includes(t.pemasok) ? d : [...d, t.pemasok]))}
                      className="block rounded-md bg-hijau px-3 py-2 text-center font-semibold text-white hover:bg-hijau/90">
                      {dibuka.includes(t.pemasok) ? "✓ " : ""}Kirim ke {t.pemasok} lewat WhatsApp <span aria-hidden>↗</span>
                    </a>
                  ) : (
                    <p className="rounded-md border border-garis px-3 py-2 text-xs text-emas">
                      {t.pemasok}: nomor WhatsApp belum diisi.
                    </p>
                  )}
                </li>
              ))}
            </ul>
          )}
          <button type="button" onClick={buatBaru} className="mt-2 underline">Buat draf baru</button>
        </div>
      )}
    </Kerangka>
  );
}

export default function DrafPesanan({ barang, draf }: { barang: Barang[]; draf: Draf | null }) {
  if (!draf) {
    return (
      <Kerangka judulSlip="Belum ada draf">
        <p className="mt-4 text-sm leading-relaxed text-tinta/80">
          Tulis instruksi, lalu tekan Susun Rencana. Agen memeriksa stok dan menyusun draf,
          tetapi tidak ada pesanan yang tersimpan sebelum kamu menyetujuinya.
        </p>
      </Kerangka>
    );
  }
  return <DrafIsi key={draf.versi} barang={barang} draf={draf} />;
}