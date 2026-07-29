"use client";

import { useState } from "react";

type LoginFormProps = {
  onSuccess: () => void;
};

export function LoginForm({ onSuccess }: LoginFormProps) {
  const [pin, setPin] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const response = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin }),
        credentials: "include",
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.error ?? "Login failed");
        return;
      }

      onSuccess();
    } catch {
      setError("Could not reach the server");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="theater-panel w-full max-w-sm rounded-2xl p-8"
    >
      <p className="theater-label mb-4">House access</p>
      <label className="block text-sm text-theater-muted" htmlFor="pin">
        Organizer PIN
      </label>
      <input
        id="pin"
        type="password"
        inputMode="numeric"
        autoComplete="current-password"
        value={pin}
        onChange={(event) => setPin(event.target.value)}
        className="theater-input mt-2 text-lg"
        placeholder="••••"
      />
      {error ? (
        <p className="mt-3 text-sm text-theater-danger" role="alert">
          {error}
        </p>
      ) : null}
      <button
        type="submit"
        disabled={loading || pin.length === 0}
        className="theater-btn-primary mt-6 w-full text-base"
      >
        {loading ? "Signing in…" : "Enter backstage"}
      </button>
    </form>
  );
}
