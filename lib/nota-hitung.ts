// Bagian murni (tanpa AI, tanpa database) untuk mencocokkan nota dan menghitung uang.
export type BarisPesan = { nama: string; kemasan: string; dipesan: number; harga: number };
export type Terbaca = { nama: string; jumlah: number | null; harga: number | null };
export type Asing = { nama: string; jumlah: number | null };
export type BarisNota = {
  nama: string; kemasan: string; dipesan: number; hargaPesan: number;
  diterima: number; hargaNota: number; terbaca: boolean;
};
export type Catatan = { teks: string; tingkat: "ok" | "awas" | "info" };

const rupiah = (n: number) => "Rp " + n.toLocaleString("id-ID");

// Angka yang tidak terbaca dibuat 0 (jumlah) atau harga pesanan, dan ditandai agar diperiksa pemilik.
export function gabung(pesan: BarisPesan[], terbaca: Terbaca[]): BarisNota[] {
  return pesan.map((p) => {
    const t = terbaca.find((x) => x.nama === p.nama);
    const jelas = t?.jumlah != null && t?.harga != null;
    return {
      nama: p.nama, kemasan: p.kemasan, dipesan: p.dipesan, hargaPesan: p.harga,
      diterima: t?.jumlah ?? 0, hargaNota: t?.harga ?? p.harga, terbaca: jelas,
    };
  });
}

export function manual(pesan: BarisPesan[]): BarisNota[] {
  return gabung(pesan, []);
}

export const totalBayar = (b: BarisNota[]) => b.reduce((t, x) => t + x.diterima * x.hargaNota, 0);
export const totalPesan = (p: BarisPesan[]) => p.reduce((t, x) => t + x.dipesan * x.harga, 0);

export function catatan(b: BarisNota): Catatan[] {
  const hasil: Catatan[] = [];
  if (!b.terbaca) hasil.push({ teks: "tidak terbaca di nota, isi manual", tingkat: "info" });
  if (b.diterima < b.dipesan) hasil.push({ teks: `kurang ${b.dipesan - b.diterima} ${b.kemasan}`, tingkat: "awas" });
  if (b.diterima > b.dipesan) hasil.push({ teks: `lebih ${b.diterima - b.dipesan} ${b.kemasan}`, tingkat: "info" });
  if (b.hargaNota > b.hargaPesan) hasil.push({ teks: `harga naik ${rupiah(b.hargaNota - b.hargaPesan)}`, tingkat: "awas" });
  if (b.hargaNota < b.hargaPesan) hasil.push({ teks: `harga turun ${rupiah(b.hargaPesan - b.hargaNota)}`, tingkat: "info" });
  if (hasil.length === 0) hasil.push({ teks: "cocok dengan pesanan", tingkat: "ok" });
  return hasil;
}

export const jumlahSelisih = (b: BarisNota[]) => b.filter((x) => catatan(x)[0].tingkat !== "ok").length;