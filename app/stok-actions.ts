"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import type { Hasil } from "./actions";

const Masukan = z.object({
  nama: z.string().min(1).max(200),
  stok: z.number().int().min(0).max(100000),
});

export async function ubahStok(input: unknown): Promise<Hasil> {
  const m = Masukan.safeParse(input);
  if (!m.success) return { ok: false, pesan: "Stok harus bilangan bulat 0 sampai 100000." };

  const { data, error } = await db()
    .from("barang").update({ stok: m.data.stok }).eq("nama", m.data.nama).select("nama");
  if (error || !data?.length) return { ok: false, pesan: "Stok gagal disimpan." };

  revalidatePath("/");
  return { ok: true, pesan: "Stok disimpan." };
}

export async function resetData(): Promise<Hasil> {
  const { error } = await db().rpc("reset_demo");
  if (error) {
    console.error("RESET GAGAL:", error);
    return { ok: false, pesan: "Data gagal direset." };
  }
  revalidatePath("/");
  return { ok: true, pesan: "Data dikembalikan ke kondisi awal." };
}