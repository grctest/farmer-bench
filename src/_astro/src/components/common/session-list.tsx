import { api } from '@/api/client';
import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { useResource } from '@/hooks/use-resource';
import { ErrorState } from './states';

// @lat: [[operator-dashboard#Web client#Components#Session List]]
export function SessionList({
  onOpen,
  title = 'Sessions',
}: {
  onOpen: (sessionId: string) => void;
  title?: string;
}) {
  const sessions = useResource(() => api.listSessions(), []);
  const items = sessions.data?.sessions ?? [];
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
              <li key={session.sessionId}>
                <button
                  type="button"
                  onClick={() => onOpen(session.sessionId)}
                  className="flex w-full flex-wrap items-center gap-2 rounded border px-3 py-2 text-left text-sm hover:bg-muted/50"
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
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
