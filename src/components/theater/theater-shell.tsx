import type { ReactNode } from "react";

type TheaterShellProps = {
  children: ReactNode;
  variant?: "kiosk" | "admin" | "vote";
  title: string;
  subtitle?: string;
  badge?: string;
};

export function TheaterShell({
  children,
  variant = "kiosk",
  title,
  subtitle,
  badge,
}: TheaterShellProps) {
  const isKiosk = variant === "kiosk";

  return (
    <div className="theater-curtain-bg relative min-h-screen overflow-hidden">
      {/* Side curtain folds */}
      <div
        className="pointer-events-none absolute inset-y-0 left-0 w-[min(12vw,5rem)] bg-gradient-to-r from-[#2a0810]/90 to-transparent"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute inset-y-0 right-0 w-[min(12vw,5rem)] bg-gradient-to-l from-[#2a0810]/90 to-transparent"
        aria-hidden
      />

      <div className="relative z-10 flex min-h-screen flex-col items-center px-4 py-8 sm:px-8 sm:py-12">
        <header
          className={`mb-8 w-full text-center ${isKiosk ? "max-w-4xl" : "max-w-2xl"}`}
        >
          {badge ? <p className="theater-label mb-3">{badge}</p> : null}

          <div className="relative mx-auto inline-block px-6 py-4 sm:px-10">
            <div
              className="theater-marquee-lights pointer-events-none absolute -inset-x-2 -top-3 h-3 rounded-full opacity-80"
              aria-hidden
            />
            <div
              className="theater-marquee-lights pointer-events-none absolute -inset-x-2 -bottom-3 h-3 rounded-full opacity-80"
              aria-hidden
              style={{ animationDelay: "1.4s" }}
            />
            <h1
              className={`theater-marquee-text font-display font-semibold tracking-wide ${
                isKiosk ? "text-4xl sm:text-6xl" : "text-3xl sm:text-4xl"
              }`}
            >
              {title}
            </h1>
          </div>

          {subtitle ? (
            <p
              className={`mx-auto mt-4 text-theater-muted ${
                isKiosk ? "max-w-xl text-lg sm:text-xl" : "text-base"
              }`}
            >
              {subtitle}
            </p>
          ) : null}

          <div
            className="mx-auto mt-6 h-px w-32 bg-gradient-to-r from-transparent via-theater-gold-dim to-transparent"
            aria-hidden
          />
        </header>

        <div
          className={`w-full flex-1 ${
            variant === "admin"
              ? "max-w-4xl"
              : variant === "vote"
                ? "max-w-lg"
                : "max-w-3xl"
          }`}
        >
          {children}
        </div>

        <footer className="mt-10 text-center">
          <p className="theater-label text-[0.6rem] text-theater-muted/80">
            Local Multi-Cinema Theater
          </p>
        </footer>
      </div>
    </div>
  );
}
