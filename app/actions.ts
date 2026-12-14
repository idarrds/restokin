"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { buatRencana, type Barang } from "@/lib/plan";

const Masukan = z.object({
  hari: z.number().int().min(1).max(60),
  anggaran: z.number().int().min(1),
  status: z.enum(["disetujui", "ditolak"]),
  jumlah: z.record(z.string(), z.number().int().min(0).max(10000)),
  totalDilihat: z.number().int().min(0),
});

export async function simpanPesanan(input: unknown) {
  const cek = Masukan.safeParse(input);
  if (!cek.success) return "Isian tidak valid.";
  const { hari, anggaran, status, jumlah, totalDilihat } = cek.data;

  const { data, error } = await db()
    .from("barang")
    .select("nama, satuan, stok, jualPerHari:jual_per_hari, kemasan, isi, harga");
  if (error) return "Stok gagal dibaca. Coba lagi.";

  const item = buatRencana(data as Barang[], anggaran, hari).baris.map((b) => ({
    nama: b.nama, kemasan: b.kemasan, jumlah: jumlah[b.nama] ?? b.dibeli, harga: b.harga,
  }));
  const total = item.reduce((t, i) => t + i.jumlah * i.harga, 0);

  if (total !== totalDilihat) return "Stok atau harga berubah. Muat ulang halaman.";
  if (status === "disetujui" && (total === 0 || total > anggaran))
    return "Total kosong atau melebihi anggaran.";

  const simpan = await db().from("pesanan").insert({ hari, anggaran, total, item, status });
  if (simpan.error) return "Pesanan gagal disimpan. Coba lagi.";

  revalidatePath("/");
  return null;
}