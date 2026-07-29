import { AdminGate } from "@/components/admin/admin-gate";
import { AdminPanel } from "@/components/admin/admin-panel";
import { TheaterShell } from "@/components/theater/theater-shell";
import { isAdmin } from "@/lib/admin-auth";

type AdminPageProps = {
  searchParams: Promise<{ session?: string }>;
};

export default async function AdminPage({ searchParams }: AdminPageProps) {
  const params = await searchParams;
  const loggedIn = await isAdmin();

  return (
    <TheaterShell
      variant="admin"
      badge="Backstage"
      title="Organizer"
      subtitle="Build the ballot, set the crowd size, and run the show."
    >
      {loggedIn ? (
        <AdminPanel initialSessionId={params.session} />
      ) : (
        <AdminGate initialSessionId={params.session} />
      )}
    </TheaterShell>
  );
}
