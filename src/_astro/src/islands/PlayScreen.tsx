import { useEffect, useState } from 'react';
import { $session, selectedSessionId } from '@/api/queries';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useStore } from '@/hooks/use-store';
import { money } from '@/lib/format';
import {
  parsePlayQuery,
  type PlayQuery,
  serializePlayQuery,
} from '@/lib/route-query';

export function PlayScreen() {
  const [query, setLocalQuery] = useState<PlayQuery>({});
  const [participant, setParticipant] = useState('local');
  const [mode, setMode] = useState<'manual' | 'advisor' | 'copilot'>('manual');
  const session = useStore($session);

  useEffect(() => {
    const sync = () => setLocalQuery(parsePlayQuery(window.location.search));
    sync();
    window.addEventListener('popstate', sync);
    return () => window.removeEventListener('popstate', sync);
  }, []);

  useEffect(() => {
    selectedSessionId.set(query.session);
  }, [query.session]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Play</h1>
        <p className="text-sm text-muted-foreground">
          Drive the same simulation as a model: same dispatcher, phases, and
          round budget.
        </p>
      </div>

      {query.session !== undefined ? (
        <Card>
          <CardHeader>
            <CardTitle>Session</CardTitle>
            <CardDescription className="font-mono text-xs">
              {query.session}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            {session.data === undefined ? (
              session.error === undefined ? (
                <p className="text-muted-foreground">Loading session…</p>
              ) : (
                <p className="text-destructive">
                  {session.error instanceof Error
                    ? session.error.message
                    : String(session.error)}
                </p>
              )
            ) : (
              <>
                <div className="flex flex-wrap gap-2">
                  <Badge variant="outline">{session.data.session.status}</Badge>
                  <Badge variant="outline">{session.data.session.mode}</Badge>
                  <Badge variant="secondary">
                    {session.data.session.autonomyLabel}
                  </Badge>
                  <Badge variant="outline">
                    day {session.data.session.day} · {session.data.session.phase}
                  </Badge>
                  <Badge variant="outline">
                    rounds left {session.data.session.roundsLeft}
                  </Badge>
                  <Badge variant="outline">
                    cash {money(session.data.session.cashCents)}
                  </Badge>
                  <Badge variant="outline">
                    debt {money(session.data.session.debtCents)}
                  </Badge>
                </div>
                <p className="text-muted-foreground">
                  The turn workspace (tool browser, schema forms, batch
                  composer, farm map) is the next milestone. This build exposes
                  the session record only.
                </p>
              </>
            )}
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                window.history.pushState(null, '', '/play');
                setLocalQuery({});
              }}
            >
              Leave session
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Start a human session</CardTitle>
            <CardDescription>
              Session creation is wired to <code>/api/sessions</code>, which is
              not enabled in this milestone. The form is shown for review and
              stays disabled until the human-provider milestone lands.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <label className="block">
              <span className="mb-1 block text-muted-foreground">
                Participant
              </span>
              <Input
                className="w-64"
                value={participant}
                onChange={(event) => setParticipant(event.target.value)}
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-muted-foreground">
                Autonomy
              </span>
              <select
                className="rounded border bg-background px-2 py-1"
                value={mode}
                onChange={(event) =>
                  setMode(event.target.value as 'manual' | 'advisor' | 'copilot')
                }
              >
                <option value="manual">Manual</option>
                <option value="advisor">Advisor</option>
                <option value="copilot">Copilot</option>
              </select>
            </label>
            <Button disabled>Start session</Button>
            <p className="text-xs text-muted-foreground">
              Scored runs use exact round parity; practice mode is opt-in and
              unranked.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
