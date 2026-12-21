import { useState } from 'react';
import { api } from '@/api/client';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { useResource } from '@/hooks/use-resource';
import { ErrorState } from './states';

// @lat: [[web-client#Web client#Components#Session List]]
export function SessionList({
  onOpen,
  title = 'Sessions',
}: {
  onOpen: (sessionId: string) => void;
  title?: string;
}) {
  const sessions = useResource(() => api.listSessions(), []);
  const [branching, setBranching] = useState<string | undefined>();
  const [branchError, setBranchError] = useState<unknown>();
  const items = sessions.data?.sessions ?? [];
  // A branch opens a new session and leaves the current one saved, which is
  // exactly what a practice run promises. Scored runs cannot branch.
  const branch = (sessionId: string): void => {
    setBranching(sessionId);
    setBranchError(undefined);
    void api
      .branchSession(sessionId)
      .then((response) => onOpen(response.session.sessionId))
      .catch((cause: unknown) => setBranchError(cause))
      .finally(() => setBranching(undefined));
  };
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>
          Live and resumable human sessions on this server.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-2">
        {sessions.loading ? (
          <p className="text-sm text-muted-foreground">Loading sessions…</p>
        ) : sessions.error !== undefined ? (
          <ErrorState error={sessions.error} />
        ) : items.length === 0 ? (
          <p className="text-sm text-muted-foreground">No sessions yet.</p>
        ) : (
          <ul className="space-y-1">
            {items.map((session) => (
              <li
                key={session.sessionId}
                className="flex flex-wrap items-center gap-1"
              >
                <button
                  type="button"
                  onClick={() => onOpen(session.sessionId)}
                  className="flex min-w-0 flex-1 flex-wrap items-center gap-2 rounded border px-3 py-2 text-left text-sm hover:bg-muted/50"
                >
                  <Badge variant="outline">{session.status}</Badge>
                  <span>{session.participant}</span>
                  <span className="text-xs text-muted-foreground">
                    day {session.day} · {session.phase}
                  </span>
                  {session.practice ? (
                    <Badge variant="destructive">practice</Badge>
                  ) : (
                    <Badge variant="secondary">scored</Badge>
                  )}
                  {session.resumable ? (
                    <Badge variant="outline">resumable</Badge>
                  ) : null}
                </button>
                {session.practice ? (
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={branching === session.sessionId}
                    onClick={() => branch(session.sessionId)}
                  >
                    {branching === session.sessionId ? 'Branching…' : 'Branch'}
                  </Button>
                ) : null}
              </li>
            ))}
          </ul>
        )}
        <ErrorState error={branchError} />
      </CardContent>
    </Card>
  );
}
