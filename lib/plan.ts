export type Barang = {
  nama: string; satuan: string; stok: number; jualPerHari: number;
  kemasan: string; isi: number; harga: number; pemasok: string;
};

export function buatRencana(barang: Barang[], anggaran: number, hari: number) {
  let sisa = anggaran;
  const baris = barang
    .map((b) => ({
      ...b,
      sisaHari: b.stok / b.jualPerHari,
      butuh: Math.max(0, Math.ceil(b.jualPerHari * hari - b.stok)),
    }))
    .filter((b) => b.butuh > 0)
    .sort((a, b) => a.sisaHari - b.sisaHari)
    .map((b) => {
      const diminta = Math.ceil(b.butuh / b.isi);
      const dibeli = Math.min(diminta, Math.floor(sisa / b.harga));
      sisa -= dibeli * b.harga;
      return { ...b, diminta, dibeli, subtotal: dibeli * b.harga };
    });
  return { baris, total: anggaran - sisa, sisa };
}