import { TheaterShell } from "@/components/theater/theater-shell";

export default function DisplayPage() {
  return (
    <TheaterShell
      variant="kiosk"
      badge="Now Showing"
      title="LMC Theater"
      subtitle="Tonight's feature starts when the family picks a winner."
    >
      <div className="theater-panel rounded-3xl p-8 text-center sm:p-12">
        <p className="theater-label mb-4">Kiosk display</p>
        <p className="text-2xl font-display font-semibold text-theater-cream sm:text-3xl">
          Lobby · Voting · Results
        </p>
        <p className="mx-auto mt-6 max-w-md text-theater-muted">
          Idle attract screen, live ballot, QR for phones, and showtime countdown
          — coming in phase 4.
        </p>
        <div className="mx-auto mt-10 flex max-w-xs justify-center gap-2">
          {Array.from({ length: 7 }).map((_, index) => (
            <span
              key={index}
              className="h-2 w-2 rounded-full bg-theater-gold"
              style={{
                opacity: 0.35 + (index % 3) * 0.2,
                animation: `marquee-glow 2.8s ease-in-out ${index * 0.2}s infinite`,
              }}
            />
          ))}
        </div>
      </div>
    </TheaterShell>
  );
}
