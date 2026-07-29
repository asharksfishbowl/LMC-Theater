import { VoteBallot } from "@/components/vote/vote-ballot";
import { TheaterShell } from "@/components/theater/theater-shell";

export default async function VotePage({
  params,
}: {
  params: Promise<{ sessionId: string }>;
}) {
  const { sessionId } = await params;

  return (
    <TheaterShell
      variant="vote"
      badge="Your ballot"
      title="Cast your vote"
      subtitle="Pick every movie you're willing to watch tonight."
    >
      <VoteBallot sessionId={sessionId} />
    </TheaterShell>
  );
}
