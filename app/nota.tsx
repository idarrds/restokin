import { db } from "@/lib/db";
import BayarDitahan from "./bayar-ditahan";
import PeriksaNota from "./periksa-nota";

type Item = { nama: string; kemasan: string; pemasok?: string; jumlah: number; harga: number };

const rupiah = (n: number) => "Rp " + n.toLocaleString("id-ID");

export default async function Nota() {
  const pesanan = await db()
    .from("pesanan").select("id, dibuat, item").eq("status", "disetujui")
    .order("dibuat", { ascending: false }).limit(10);
  const terima = await db().from("penerimaan").select("id, pesanan_id, pemasok, status, total").limit(200);

  if (pesanan.error || terima.error) {
    return <section><h2 className="text-lg font-bold">Verifikasi nota barang datang</h2><p className="mt-2 text-sm">Data nota gagal dimuat.</p></section>;
  }

  const diproses = new Map((terima.data ?? []).map((t) => [`${t.pesanan_id}|${t.pemasok}`, t]));
  const kartu = (pesanan.data ?? []).flatMap((p) => {
    const perPemasok = new Map<string, Item[]>();
    for (const i of p.item as Item[]) {
      if (i.pemasok && i.jumlah > 0) perPemasok.set(i.pemasok, [...(perPemasok.get(i.pemasok) ?? []), i]);
    }
    return [...perPemasok].map(([pemasok, items]) => ({ p, pemasok, items, hasil: diproses.get(`${p.id}|${pemasok}`) }));
  });

  return (
    <section>
      <h2 className="text-lg font-bold">Verifikasi nota barang datang</h2>
      {kartu.length === 0 ? (
        <p className="mt-2 rounded-lg border border-dashed border-tinta/30 p-4 text-sm text-tinta/70">
          Belum ada pesanan yang menunggu nota. Setujui pesanan di tab pertama dulu.
        </p>
      ) : (
        <ul className="mt-3 space-y-3">
          {kartu.map(({ p, pemasok, items, hasil }) => {
            const subtotal = items.reduce((t, i) => t + i.jumlah * i.harga, 0);
            return (
              <li key={`${p.id}|${pemasok}`} className="rounded-lg border border-garis bg-white p-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="font-bold">{pemasok}</p>
                  <p className="font-mono text-xs text-tinta/70">
                    {new Date(p.dibuat).toLocaleString("id-ID", { timeZone: "Asia/Jakarta" })} · pesanan {rupiah(subtotal)}
                  </p>
                </div>
                <p className="mt-1 text-sm text-tinta/70">
                  {items.map((i) => `${i.nama} ${i.jumlah} ${i.kemasan}`).join(" · ")}
                </p>
                <div className="mt-3">
                  {hasil ? (
                    <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
                      <span className={`rounded border px-2 py-0.5 text-xs font-semibold ${
                        hasil.status === "dibayar" ? "border-hijau/40 bg-hijau/10 text-hijau" : "border-emas/40 bg-emas/10 text-emas"
                      }`}>
                        {hasil.status === "dibayar" ? "Dibayar (dicatat)" : "Pembayaran ditahan"} · {rupiah(hasil.total)} · stok sudah bertambah
                      </span>
                      {hasil.status === "ditahan" && <BayarDitahan id={hasil.id} total={hasil.total} />}
                    </div>
                  ) : (
                    <details className="group">
                      <summary className="cursor-pointer text-sm font-semibold underline">Periksa nota</summary>
                      <div className="mt-3">
                        <PeriksaNota pesananId={p.id} pemasok={pemasok}
                          pesan={items.map((i) => ({ nama: i.nama, kemasan: i.kemasan, dipesan: i.jumlah, harga: i.harga }))} />
                      </div>
                    </details>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}