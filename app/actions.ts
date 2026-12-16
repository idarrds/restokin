"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db, KOLOM_BARANG } from "@/lib/db";
import { buatRencana, type Barang } from "@/lib/plan";

const Masukan = z.object({
  hari: z.number().int().min(1).max(60),
  anggaran: z.number().int().min(1),
  status: z.enum(["disetujui", "ditolak"]),
  jumlah: z.record(z.string(), z.number().int().min(0).max(10000)),
  totalDilihat: z.number().int().min(0),
});

export type Tautan = { pemasok: string; url: string | null };
export type Hasil = { ok: boolean; pesan: string; tautan?: Tautan[] };
const gagal = (pesan: string): Hasil => ({ ok: false, pesan });
const rupiah = (n: number) => "Rp " + n.toLocaleString("id-ID");

export async function simpanPesanan(input: unknown): Promise<Hasil> {
  const cek = Masukan.safeParse(input);
  if (!cek.success) return gagal("Isian tidak valid.");
  const { hari, anggaran, status, jumlah, totalDilihat } = cek.data;

  const { data, error } = await db().from("barang").select(KOLOM_BARANG);
  if (error) return gagal("Stok gagal dibaca. Coba lagi.");

  const item = buatRencana(data as Barang[], anggaran, hari).baris.map((b) => ({
    nama: b.nama, kemasan: b.kemasan, pemasok: b.pemasok,
    jumlah: jumlah[b.nama] ?? b.dibeli, harga: b.harga,
  }));
  const total = item.reduce((t, i) => t + i.jumlah * i.harga, 0);

  if (total !== totalDilihat) return gagal("Stok atau harga berubah. Muat ulang halaman.");
  if (status === "disetujui" && (total === 0 || total > anggaran))
    return gagal("Total kosong atau melebihi anggaran.");

  const simpan = await db()
    .from("pesanan")
    .insert({ hari, anggaran, total, item, status })
    .select("id")
    .single();
  if (simpan.error) return gagal("Pesanan gagal disimpan. Coba lagi.");

  revalidatePath("/");
  if (status === "ditolak") return { ok: true, pesan: "Draf ditolak dan dicatat." };

  // Pesanan sudah tersimpan dan disetujui. Siapkan satu pesan WhatsApp per pemasok.
  // Pengiriman dilakukan pemilik dengan menekan tombol kirim di WhatsApp.
  const perPemasok = new Map<string, typeof item>();
  for (const i of item.filter((i) => i.jumlah > 0)) {
    perPemasok.set(i.pemasok, [...(perPemasok.get(i.pemasok) ?? []), i]);
  }

  const { data: kontak } = await db().from("pemasok").select("nama, telepon");
  const telepon = new Map((kontak ?? []).map((k) => [k.nama as string, String(k.telepon)]));

  const tautan: Tautan[] = [...perPemasok].map(([pemasok, daftar]) => {
    const subtotal = daftar.reduce((t, i) => t + i.jumlah * i.harga, 0);
    const teks = [
      "Halo, saya dari Toko Sembako Berkah. Mohon dibantu pesanan berikut:",
      ...daftar.map((i) => `- ${i.nama}: ${i.jumlah} ${i.kemasan}`),
      `Total: ${rupiah(subtotal)}`,
      "Mohon konfirmasi ketersediaan barang. Terima kasih.",
    ].join("\n");
    const nomor = (telepon.get(pemasok) ?? "").replace(/\D/g, "");
    return { pemasok, url: nomor ? `https://wa.me/${nomor}?text=${encodeURIComponent(teks)}` : null };
  });

  return {
    ok: true,
    pesan: "Pesanan disetujui dan tersimpan. Kirim ke tiap pemasok lewat tombol WhatsApp di bawah.",
    tautan,
  };
}