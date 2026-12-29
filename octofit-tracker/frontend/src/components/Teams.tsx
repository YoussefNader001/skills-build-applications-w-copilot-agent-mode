import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';
import { CapabilityCard } from './CapabilityCard.js';

type Team = {
  name?: string;
  mascot?: string;
  members?: string[];
};

export default function Teams() {
  const [teams, setTeams] = useState<Team[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getJson<{ teams: Team[] }>('/api/teams')
      .then((body) => setTeams(body.teams))
      .catch((requestError: unknown) => {
        setError(requestError instanceof Error ? requestError.message : 'Unable to load teams');
      });
  }, []);

  return (
    <CapabilityCard title="Teams" description="Manage teams and members.">
      {error ? (
        <p role="alert">Unable to load teams: {error}</p>
      ) : teams === null ? (
        <p role="status">Loading teams...</p>
      ) : teams.length === 0 ? (
        <p>No teams yet.</p>
      ) : (
        <ul>
          {teams.map((team, index) => (
            <li key={index}>
              {team.name ?? 'Unnamed team'}
              {team.mascot ? ` - ${team.mascot}` : ''}
            </li>
          ))}
        </ul>
      )}
    </CapabilityCard>
  );
}
