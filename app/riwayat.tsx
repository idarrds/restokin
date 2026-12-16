import { db } from "@/lib/db";

export default async function Riwayat() {
  const { data, error } = await db()
    .from("pesanan")
    .select("id, total, status, dibuat")
    .order("dibuat", { ascending: false })
    .limit(10);

  return (
    <section>
      <h2 className="text-lg font-bold">Riwayat pesanan</h2>
      {error ? (
        <p className="mt-2 text-sm">Riwayat gagal dimuat.</p>
      ) : data.length === 0 ? (
        <p className="mt-2 text-sm text-tinta/70">Belum ada pesanan.</p>
      ) : (
        <ul className="mt-3 divide-y divide-garis rounded-lg border border-garis bg-panel text-sm">
          {data.map((p) => (
            <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
              <span className="font-mono text-xs text-tinta/70">
                {new Date(p.dibuat).toLocaleString("id-ID", { timeZone: "Asia/Jakarta" })}
              </span>
              <span className="flex items-center gap-3">
                <span className="font-mono">Rp {p.total.toLocaleString("id-ID")}</span>
                <span className={`rounded border px-2 py-0.5 text-xs font-semibold ${
                  p.status === "disetujui" ? "border-hijau/40 bg-hijau/10 text-hijau" : "border-merah/40 bg-merah/10 text-merah"
                }`}>
                  {p.status === "disetujui" ? "Disetujui" : "Ditolak"}
                </span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}