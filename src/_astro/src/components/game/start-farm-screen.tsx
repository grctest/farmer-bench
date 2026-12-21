import { useState } from 'react';
import type { CreateSessionRequest } from '@/api/types.ts';
import { SessionList } from '@/components/common/session-list';
import { ErrorState } from '@/components/common/states';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';

// @lat: [[web-client#Web client#Components#Start farm screen]]
const TURN_STEPS: readonly (readonly [string, string])[] = [
  ['Pick a chore', 'From the dock, or follow the recommendation.'],
  ['Read the preview', 'What changes and what it costs, before you commit.'],
  ['Confirm', 'The journal keeps the receipt in plain words.'],
];

/**
 * Front door for Guided Farm: one hero, one form, one explanation of the loop,
 * and the list of farms already in progress.
 */
export function StartFarmScreen({
  initialFarmName,
  onStart,
  busy,
  error,
  onOpenSession,
}: {
  initialFarmName: string;
  onStart: (body: CreateSessionRequest, farmName: string) => void;
  busy: boolean;
  error?: unknown;
  onOpenSession: (sessionId: string) => void;
}) {
  const [farmName, setFarmName] = useState(initialFarmName);
  const [participant, setParticipant] = useState('local');
  const [days, setDays] = useState('365');
  const [seed, setSeed] = useState('');
  const [blindSeed, setBlindSeed] = useState(false);
  const [practice, setPractice] = useState(false);
  const start = (): void => {
    onStart(
      {
        mode: 'manual',
        participant,
        ...(practice ? { practice: true } : {}),
        ...(seed.trim() === '' ? {} : { seed: seed.trim() }),
        ...(days.trim() === '' ? {} : { days: Number(days) }),
        ...(blindSeed ? { blindSeed: true } : {}),
      },
      farmName,
    );
  };
  return (
    <div className="space-y-5">
      <section className="relative overflow-hidden rounded-2xl border bg-card px-5 py-6">
        <div
          className="fb-furrows pointer-events-none absolute inset-0 opacity-30"
          aria-hidden="true"
        />
        <div className="relative max-w-2xl space-y-2">
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-muted-foreground">
            Guided farm
          </p>
          <h1 className="text-3xl font-semibold tracking-tight">
            Run a farm for a year.
          </h1>
          <p className="text-sm text-muted-foreground">
            Pick chores from a menu, read the preview, and the crew does the
            work. The same scored simulation as Manual, with the paperwork
            handled for you.
          </p>
          <p className="font-mono text-xs text-muted-foreground">
            <span aria-hidden="true">▸</span> 365 days · 4 phases a day · one
            seeded farm · no tool names or JSON
          </p>
        </div>
      </section>

      <div className="grid gap-3 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>New farm</CardTitle>
            <CardDescription>
              Name it and go - the defaults are a full scored year.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="text-sm">
                <span className="mb-1 block text-muted-foreground">
                  Farm name
                </span>
                <Input
                  aria-label="Farm name"
                  value={farmName}
                  onChange={(event) => setFarmName(event.target.value)}
                />
              </div>
              <div className="text-sm">
                <span className="mb-1 block text-muted-foreground">
                  Farmer name
                </span>
                <Input
                  aria-label="Farmer name"
                  value={participant}
                  onChange={(event) => setParticipant(event.target.value)}
                />
              </div>
            </div>
            <details className="rounded-lg border px-3 py-2">
              <summary className="cursor-pointer text-sm text-muted-foreground">
                Starting conditions
              </summary>
              <div className="mt-2 grid gap-3 sm:grid-cols-2">
                <div className="text-sm">
                  <span className="mb-1 block text-muted-foreground">
                    Horizon (days)
                  </span>
                  <Input
                    aria-label="Horizon (days)"
                    value={days}
                    onChange={(event) => setDays(event.target.value)}
                  />
                </div>
                <div className="text-sm">
                  <span className="mb-1 block text-muted-foreground">
                    Seed (optional)
                  </span>
                  <Input
                    aria-label="Seed"
                    value={seed}
                    onChange={(event) => setSeed(event.target.value)}
                  />
                  <p className="mt-1 text-[11px] text-muted-foreground">
                    Any text is a valid seed; leave it blank for the default.
                    Reuse a seed to replay the same starting conditions.
                  </p>
                </div>
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={blindSeed}
                    onChange={(event) => setBlindSeed(event.target.checked)}
                  />
                  Blind seed
                </label>
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={practice}
                    onChange={(event) => setPractice(event.target.checked)}
                  />
                  Practice (unranked)
                </label>
              </div>
            </details>
            <div className="flex flex-wrap items-center gap-2">
              <Button onClick={start} disabled={busy}>
                Start farming
              </Button>
              <span className="text-xs text-muted-foreground">
                Runs locally; nothing leaves this machine.
              </span>
            </div>
            <ErrorState error={error} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>How a turn works</CardTitle>
            <CardDescription>Three steps, one round each.</CardDescription>
          </CardHeader>
          <CardContent>
            <ol className="space-y-2 text-sm">
              {TURN_STEPS.map(([title, body], index) => (
                <li key={title} className="flex gap-2">
                  <span
                    aria-hidden="true"
                    className="flex size-5 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary"
                  >
                    {index + 1}
                  </span>
                  <span>
                    <span className="font-medium">{title}</span>
                    <span className="block text-xs text-muted-foreground">
                      {body}
                    </span>
                  </span>
                </li>
              ))}
            </ol>
            <p className="mt-3 text-xs text-muted-foreground">
              Ten rounds per phase. The pips in the HUD are the clock; press
              Next phase when the work is done.
            </p>
          </CardContent>
        </Card>
      </div>

      <SessionList title="Continue a farm" onOpen={onOpenSession} />
    </div>
  );
}
