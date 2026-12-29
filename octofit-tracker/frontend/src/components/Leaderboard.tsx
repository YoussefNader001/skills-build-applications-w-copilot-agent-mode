import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';
import { CapabilityCard } from './CapabilityCard.js';

type Ranking = {
  teamName?: string;
  totalPoints?: number;
  rank?: number;
};

export default function Leaderboard() {
  const [leaderboard, setLeaderboard] = useState<Ranking[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getJson<{ leaderboard: Ranking[] }>('/api/leaderboard')
      .then((body) => setLeaderboard(body.leaderboard))
      .catch((requestError: unknown) => {
        setError(requestError instanceof Error ? requestError.message : 'Unable to load leaderboard');
      });
  }, []);

  return (
    <CapabilityCard title="Leaderboard" description="Compare team point totals.">
      {error ? (
        <p role="alert">Unable to load leaderboard: {error}</p>
      ) : leaderboard === null ? (
        <p role="status">Loading leaderboard...</p>
      ) : leaderboard.length === 0 ? (
        <p>No leaderboard rankings yet.</p>
      ) : (
        <ol>
          {leaderboard.map((entry, index) => (
            <li key={entry.teamName ?? index}>
              {entry.teamName ?? 'Unknown team'}
              {entry.totalPoints !== undefined ? ` - ${entry.totalPoints} points` : ''}
            </li>
          ))}
        </ol>
      )}
    </CapabilityCard>
  );
}
