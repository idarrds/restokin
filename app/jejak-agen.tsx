import type { Langkah } from "@/lib/agen";

export default function JejakAgen({
  langkah, jawaban, bekerja,
}: { langkah: Langkah[]; jawaban: string; bekerja: boolean }) {
  return (
    <section className="mt-8">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-lg font-bold">Jejak Kerja Agen AI</h2>
        <span className="text-xs text-tinta/60">Log eksekusi alat · Transparan</span>
      </div>
      <div aria-live="polite" className="mt-3 rounded-lg border border-garis bg-panel p-4 text-[13px] leading-relaxed">
        {bekerja ? (
          <p className="font-mono">Agen bekerja...</p>
        ) : langkah.length === 0 ? (
          <p className="text-tinta/60">Belum ada eksekusi. Tulis instruksi, lalu tekan Susun Rencana.</p>
        ) : (
          <>
            {langkah.map((l, i) => {
              const gagal = l.hasil.startsWith("Gagal");
              return (
                <p key={i} className="flex gap-2 font-mono">
                  <span className={gagal ? "text-merah" : "text-hijau"}>{gagal ? "[✗]" : "[✓]"}</span>
                  <span><b className="font-semibold">{l.tool}</b> — {l.hasil}</span>
                </p>
              );
            })}
            {jawaban && (
              <p className="mt-3 border-t border-garis pt-3 text-sm">
                <span className="mb-1 block text-xs font-semibold text-tinta/60">Ringkasan agen</span>
                {jawaban}
              </p>
            )}
          </>
        )}
      </div>
    </section>
  );
}