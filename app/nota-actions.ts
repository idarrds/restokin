"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { GEMINI_SIBUK } from "@/lib/agen";
import { bacaFotoNota, NOTA_TIDAK_TERBACA } from "@/lib/nota";
import type { Asing, BarisPesan, Terbaca } from "@/lib/nota-hitung";

type ItemPesanan = { nama: string; kemasan: string; pemasok?: string; jumlah: number; harga: number };
export type HasilBaca =
  | { ok: false; pesan: string }
  | { ok: true; terbaca: Terbaca[]; asing: Asing[] };
export type Hasil = { ok: boolean; pesan: string };

const rupiah = (n: number) => "Rp " + n.toLocaleString("id-ID");

async function muatBarisPesan(pesananId: string, pemasok: string): Promise<BarisPesan[] | null> {
  const { data, error } = await db().from("pesanan").select("item, status").eq("id", pesananId).single();
  if (error || !data || data.status !== "disetujui") return null;
  const baris = (data.item as ItemPesanan[])
    .filter((i) => i.pemasok === pemasok && i.jumlah > 0)
    .map((i) => ({ nama: i.nama, kemasan: i.kemasan, dipesan: i.jumlah, harga: i.harga }));
  return baris.length ? baris : null;
}

async function sudahDiproses(pesananId: string, pemasok: string) {
  const { data } = await db().from("penerimaan").select("id").eq("pesanan_id", pesananId).eq("pemasok", pemasok);
  return (data?.length ?? 0) > 0;
}

const MasukanBaca = z.object({
  pesananId: z.string().uuid(),
  pemasok: z.string().min(1).max(100),
  mime: z.enum(["image/jpeg", "image/png", "image/webp"]),
  gambar: z.string().min(100).max(900_000),
});

export async function bacaNota(input: unknown): Promise<HasilBaca> {
  const m = MasukanBaca.safeParse(input);
  if (!m.success) return { ok: false, pesan: "Foto tidak valid atau terlalu besar." };
  if (!process.env.GEMINI_API_KEY) return { ok: false, pesan: "GEMINI_API_KEY belum diisi." };

  const pesan = await muatBarisPesan(m.data.pesananId, m.data.pemasok);
  if (!pesan) return { ok: false, pesan: "Pesanan tidak ditemukan." };
  if (await sudahDiproses(m.data.pesananId, m.data.pemasok))
    return { ok: false, pesan: "Nota pemasok ini sudah diproses." };

  try {
    const r = await bacaFotoNota(m.data.gambar, m.data.mime, pesan.map((p) => p.nama));
    return { ok: true, ...r };
  } catch (e) {
    if (e instanceof Error && e.message === GEMINI_SIBUK)
      return { ok: false, pesan: "Gemini sedang sibuk. Coba lagi, atau isi manual tanpa foto." };
    if (e instanceof Error && e.message === NOTA_TIDAK_TERBACA)
      return { ok: false, pesan: "Nota tidak terbaca. Coba foto yang lebih jelas, atau isi manual." };
    console.error("BACA NOTA GAGAL:", e);
    return { ok: false, pesan: "Nota gagal dibaca. Coba lagi, atau isi manual." };
  }
}

const MasukanPutus = z.object({
  pesananId: z.string().uuid(),
  pemasok: z.string().min(1).max(100),
  keputusan: z.enum(["bayar", "tahan"]),
  baris: z.array(z.object({
    nama: z.string().max(200),
    diterima: z.number().int().min(0).max(10000),
    hargaNota: z.number().int().min(0).max(10_000_000),
  })).min(1).max(50),
  totalDilihat: z.number().int().min(0),
});

export async function putuskanNota(input: unknown): Promise<Hasil> {
  const m = MasukanPutus.safeParse(input);
  if (!m.success) return { ok: false, pesan: "Isian tidak valid." };
  const { pesananId, pemasok, keputusan, baris, totalDilihat } = m.data;

  // Daftar barang diambil ulang dari database. Nama dan harga pesanan dari layar tidak dipercaya.
  const pesan = await muatBarisPesan(pesananId, pemasok);
  if (!pesan) return { ok: false, pesan: "Pesanan tidak ditemukan." };
  const nama = new Set(baris.map((b) => b.nama));
  if (nama.size !== baris.length || baris.length !== pesan.length || pesan.some((p) => !nama.has(p.nama)))
    return { ok: false, pesan: "Daftar barang tidak sesuai pesanan." };

  const total = baris.reduce((t, b) => t + b.diterima * b.hargaNota, 0);
  if (total !== totalDilihat) return { ok: false, pesan: "Angka berubah. Muat ulang halaman." };
  if (keputusan === "bayar" && total === 0) return { ok: false, pesan: "Total pembayaran masih nol." };

  const { error } = await db().rpc("proses_penerimaan", {
    p_pesanan: pesananId,
    p_pemasok: pemasok,
    p_status: keputusan === "bayar" ? "dibayar" : "ditahan",
    p_baris: baris.map((b) => {
      const p = pesan.find((x) => x.nama === b.nama)!;
      return { nama: b.nama, diterima: b.diterima, harga_nota: b.hargaNota, dipesan: p.dipesan, harga_pesan: p.harga };
    }),
    p_total: total,
  });
  if (error) {
    return { ok: false, pesan: error.code === "23505" ? "Nota pemasok ini sudah diproses." : "Gagal menyimpan. Coba lagi." };
  }

  revalidatePath("/");
  return {
    ok: true,
    pesan: keputusan === "bayar"
      ? `Pembayaran ${rupiah(total)} disetujui dan dicatat (simulasi, tidak ada uang yang bergerak). Stok sudah bertambah.`
      : "Pembayaran ditahan. Stok sudah bertambah sesuai barang yang diterima.",
  };
}

export async function bayarDitahan(id: unknown): Promise<Hasil> {
  const cek = z.string().uuid().safeParse(id);
  if (!cek.success) return { ok: false, pesan: "Data tidak valid." };
  const { data, error } = await db()
    .from("penerimaan").update({ status: "dibayar" }).eq("id", cek.data).eq("status", "ditahan").select("id");
  if (error || !data?.length) return { ok: false, pesan: "Tagihan tidak ditemukan atau sudah dibayar." };
  revalidatePath("/");
  return { ok: true, pesan: "Pembayaran dicatat (simulasi)." };
}