import { api } from '@/api/client';
import type { LensEvidenceView } from '@/api/types.ts';
import { NotPublished, StatusCard } from '@/components/common/game-ui';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useResource } from '@/hooks/use-resource';
import { money } from '@/lib/format';

// @lat: [[web-client#Web client#Components#Lens library]]
const MUTED = 'text-muted-foreground';
const LABEL = `text-[11px] font-medium uppercase tracking-wide ${MUTED}`;

type Verdict = LensEvidenceView['entries'][number]['verdicts'][number];

const VERDICT_BADGE: Record<
  Verdict['state'],
  { label: string; variant: 'secondary' | 'destructive' | 'outline' }
> = {
  match: { label: 'match', variant: 'secondary' },
  mismatch: { label: 'mismatch', variant: 'destructive' },
  unsupported: { label: 'unsupported', variant: 'outline' },
  'not-replayed': { label: 'not replayed', variant: 'outline' },
};

/** Signed money with a visible minus and the cents unit. */
export function signedMoney(cents: number): string {
  const sign = cents < 0 ? '−' : '+';
  return `${sign}${money(Math.abs(cents))}`;
}

/** A hash in 8-character monospace blocks, never a bare unbroken string. */
export function groupedHash(hash: string): string {
  return hash.match(/.{1,8}/g)?.join(' ') ?? hash;
}

function VerdictRow({ verdict }: { verdict: Verdict }) {
  const badge = VERDICT_BADGE[verdict.state];
  return (
    <li className="flex flex-wrap items-baseline gap-2 text-xs">
      <span className="w-12 font-medium">{verdict.label}</span>
      <Badge variant={badge.variant}>{badge.label}</Badge>
      <span className="font-mono">{verdict.recorded}</span>
      {verdict.recomputed === undefined ? null : (
        <>
          <span className={MUTED}>→</span>
          <span className="font-mono">{verdict.recomputed}</span>
        </>
      )}
      <span className={MUTED}>{verdict.detail}</span>
    </li>
  );
}

function HashLine({ label, hash }: { label: string; hash: string }) {
  return (
    <p className="flex flex-wrap items-baseline gap-2 text-xs">
      <span className={LABEL}>{label}</span>
      <span className="break-all font-mono">{groupedHash(hash)}</span>
      <Button
        size="sm"
        variant="ghost"
        aria-label={`Copy ${label} hash`}
        onClick={() => {
          void navigator.clipboard?.writeText(hash);
        }}
      >
        Copy
      </Button>
    </p>
  );
}

function LensCard({ entry }: { entry: LensEvidenceView['entries'][number] }) {
  const duplicates = entry.duplicateLensIds ?? [];
  return (
    <Card size="sm">
      <CardHeader>
        <CardTitle className="flex flex-wrap items-center gap-2 text-sm">
          <span className="font-mono">{entry.lens}</span>
          <Badge variant={entry.pass ? 'secondary' : 'destructive'}>
            {entry.pass ? 'pass' : 'fail'}
          </Badge>
          <Badge
            variant={
              entry.seedProfitable === undefined
                ? 'outline'
                : entry.seedProfitable
                  ? 'secondary'
                  : 'destructive'
            }
          >
            {entry.seedProfitable === undefined
              ? 'seed not reported'
              : entry.seedProfitable
                ? 'seed profitable'
                : 'seed loss'}
          </Badge>
          <Badge variant="outline">{entry.metric}</Badge>
          {entry.proxy === true ? <Badge variant="outline">proxy</Badge> : null}
          {duplicates.length === 0 ? null : (
            <Badge variant="destructive">
              shared evidence · {duplicates.length + 1} lenses
            </Badge>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        <p className="flex flex-wrap gap-x-4 text-xs tabular-nums">
          <span>
            Fixture seed <strong>{entry.seed}</strong>
          </span>
          {entry.proxy === true ? (
            <span className={MUTED}>proxy metric - no cash delta</span>
          ) : (
            <span>
              Delta <strong>{signedMoney(entry.deltaCents)}</strong>
            </span>
          )}
          <span className={MUTED}>pair {entry.pairId}</span>
        </p>
        <HashLine label="Careful" hash={entry.carefulHash} />
        <HashLine label="Control" hash={entry.controlHash} />
        {duplicates.length === 0 ? null : (
          <p className="text-xs text-destructive">
            Same two terminal hashes as {duplicates.slice(0, 3).join(', ')}
            {duplicates.length > 3 ? ` and ${duplicates.length - 3} more` : ''}
            {' - the named seam is not what is priced.'}
          </p>
        )}
        <ul className="space-y-1" aria-label="Lens verdicts" aria-live="polite">
          {entry.verdicts.map((verdict) => (
            <VerdictRow key={verdict.id} verdict={verdict} />
          ))}
        </ul>
        <Button
          size="sm"
          variant="outline"
          disabled
          title="Not published - no lens replay endpoint; replay is a CLI operation"
        >
          Replay
        </Button>
      </CardContent>
    </Card>
  );
}

/** Seed selector: profitable seeds are preferred, with the designated fixture seed as the fallback. */
export function SeedSelector({ evidence }: { evidence: LensEvidenceView }) {
  return (
    <StatusCard
      title="Seed selector"
      status={`fixture seed ${evidence.publishedSeed}`}
      tone="info"
      hint="A seed marked profitable in the artifact is preferred; when none clears the floor the published lens set grades the designated fallback seed as a relative-delta fixture, and a losing seed stays disabled with its reason."
    >
      {evidence.seeds.length === 0 ? (
        <p className={`text-xs ${MUTED}`}>
          No seed is recorded in the artifact.
        </p>
      ) : (
        <ul className="space-y-1 text-xs">
          {evidence.seeds.map((seed) => (
            <li key={seed.seed} className="flex flex-wrap items-baseline gap-2">
              <Button
                size="sm"
                variant="outline"
                disabled={!seed.graded}
                title={
                  seed.reason ??
                  'Marked profitable in the artifact, so it may be graded'
                }
              >
                Fixture seed {seed.seed}
              </Button>
              <Badge variant={seed.profitable ? 'secondary' : 'destructive'}>
                {seed.profitable ? 'profitable' : 'loss'}
              </Badge>
              {seed.profitCents === undefined ? null : (
                <span className="tabular-nums">{money(seed.profitCents)}</span>
              )}
              <span className={MUTED}>
                {seed.graded ? 'graded' : 'not graded'}
                {seed.reason === undefined ? '' : ` - ${seed.reason}`}
              </span>
            </li>
          ))}
        </ul>
      )}
    </StatusCard>
  );
}

/** The reconciliation panel, also rendered directly by tests. */
export function LensLibraryBody({ evidence }: { evidence: LensEvidenceView }) {
  const { summary } = evidence;
  const duplicated = evidence.pairs.filter((pair) => pair.lensIds.length > 1);
  return (
    <div className="space-y-3">
      <Card size="sm">
        <CardContent className="space-y-1 pt-3 text-xs">
          <p className="flex flex-wrap gap-x-4">
            <span className="font-medium">Lens library</span>
            <span className={MUTED}>{evidence.artifactPath}</span>
            <span>
              {summary.lenses} lenses · {summary.uniquePairs} unique arm pairs
            </span>
            <span>{summary.passCount} pass</span>
            <span>{summary.proxyCount} proxy</span>
            {summary.metrics.map((metric) => (
              <span key={metric.metric}>
                {metric.metric} {metric.count}
              </span>
            ))}
          </p>
          <p className={MUTED}>
            Every verdict below is read from the committed artifact. A value the
            artifact does not carry is marked unsupported or not replayed, never
            assumed. Seeds are public committed fixture seeds from the artifact,
            labelled as such; they are never per-run effective seeds.
          </p>
        </CardContent>
      </Card>

      <SeedSelector evidence={evidence} />

      {duplicated.length === 0 ? null : (
        <StatusCard
          title="Shared-evidence finding"
          status={`${summary.duplicateLenses} lenses share a pair`}
          tone="warning"
          hint="Held amber until acknowledged: two lens ids that record the same two terminal hashes price the same arms, whatever their seam labels say."
        >
          <ul className="space-y-1 text-xs">
            {duplicated.slice(0, 12).map((pair) => (
              <li key={pair.pairId} className="flex flex-wrap gap-2">
                <span className="font-mono">{pair.pairId}</span>
                <span className="tabular-nums">
                  {signedMoney(pair.deltaCents)}
                </span>
                <span className={MUTED}>
                  {pair.lensIds.length} lenses:{' '}
                  {pair.lensIds.slice(0, 4).join(', ')}
                  {pair.lensIds.length > 4
                    ? ` and ${pair.lensIds.length - 4} more`
                    : ''}
                </span>
                {pair.consistentDelta === false ? (
                  <span className="text-destructive">
                    same arms, different deltas
                  </span>
                ) : null}
              </li>
            ))}
          </ul>
        </StatusCard>
      )}

      <StatusCard
        title="Claim ledger"
        status="no claims published"
        tone="muted"
        hint="A claim with no artifact entry reads unsupported, never true."
      >
        <p className="text-xs">
          No curated document claim is published with this artifact, so the
          claim verdict on every lens is <strong>unsupported</strong>. The
          artifact can still settle a claim that cites one of its entries; it
          never promotes prose to evidence.
        </p>
      </StatusCard>

      <div className="grid gap-2 xl:grid-cols-2">
        {evidence.entries.map((entry) => (
          <LensCard key={entry.lens} entry={entry} />
        ))}
      </div>

      <Card size="sm">
        <CardHeader>
          <CardTitle>Not published</CardTitle>
        </CardHeader>
        <CardContent className="space-y-1">
          {evidence.unpublished.map((field) => (
            <NotPublished
              key={field.field}
              field={field.field}
              reason={field.reason}
            />
          ))}
        </CardContent>
      </Card>
    </div>
  );
}

/** Fetches the reconciled artifact from the server and renders the library. */
export function LensLibrary() {
  const resource = useResource(() => api.getLensEvidence(), []);
  if (resource.loading) {
    return <p className={`text-sm ${MUTED}`}>Loading the lens artifact…</p>;
  }
  if (resource.error !== undefined) {
    return (
      <p className="text-sm text-destructive">
        The lens artifact could not be read:{' '}
        {resource.error instanceof Error
          ? resource.error.message
          : 'unknown error'}
        . Nothing is reconstructed here.
      </p>
    );
  }
  if (resource.data === undefined) return null;
  return <LensLibraryBody evidence={resource.data} />;
}
