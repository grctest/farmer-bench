import type { RunReportView } from '@/api/types.ts';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { titleCase } from '@/lib/format';

export const GATE_STATES = [
  'pass',
  'fail',
  'missing verifier',
  'self-attested',
  'not reported',
] as const;

export type GateState = (typeof GATE_STATES)[number];

/** The server's validity summary, narrowed from the run report contract. */
export type ValiditySummary = NonNullable<RunReportView['validity']>;
export type ValidityRow = ValiditySummary['rows'][number];

const STATE_LABELS: Record<ValidityRow['state'], GateState> = {
  pass: 'pass',
  fail: 'fail',
  'missing-verifier': 'missing verifier',
  'self-attested': 'self-attested',
  'not-reported': 'not reported',
};

/** Player-readable label for a gate state. */
export function gateStateLabel(state: ValidityRow['state']): GateState {
  return STATE_LABELS[state] ?? 'not reported';
}

function stateVariant(
  state: ValidityRow['state'],
): 'secondary' | 'destructive' | 'outline' {
  if (state === 'pass') return 'secondary';
  if (state === 'fail') return 'destructive';
  return 'outline';
}

function ReleaseBadge({ releaseReady }: { releaseReady: boolean | undefined }) {
  if (releaseReady === undefined) {
    return <Badge variant="outline">Gate summary not reported</Badge>;
  }
  return releaseReady ? (
    <Badge variant="secondary">Release-ready</Badge>
  ) : (
    <Badge variant="destructive">Not release-ready</Badge>
  );
}

export function EvidenceCard({ report }: { report: RunReportView }) {
  const validity = report.validity;
  const outcome = report.score?.outcome ?? report.item.outcome ?? 'no score';
  const hasEvidence = validity !== undefined || report.provenance !== undefined;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="outline" className="font-mono">
          {report.item.runId}
        </Badge>
        <Badge variant="secondary">{outcome}</Badge>
        <ReleaseBadge releaseReady={validity?.releaseReady} />
      </div>

      {validity === undefined ? null : (
        <section className="space-y-2" aria-label="Validity gates">
          <h3 className="text-sm font-medium">Validity gates</h3>
          {validity.rows.length === 0 ? (
            <p className="text-muted-foreground">No gate rows reported.</p>
          ) : (
            <ul className="space-y-2">
              {validity.rows.map((row) => (
                <li key={row.id} className="rounded border p-2">
                  <div className="flex flex-wrap items-baseline gap-2">
                    <span className="font-mono text-xs text-muted-foreground">
                      {row.id}
                    </span>
                    <span className="font-medium">{row.label}</span>
                    <Badge variant={stateVariant(row.state)}>
                      {gateStateLabel(row.state)}
                    </Badge>
                  </div>
                  {row.detail ? (
                    <p className="mt-1 text-xs text-muted-foreground">
                      {row.detail}
                    </p>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
          {validity.note ? (
            <p className="text-muted-foreground">{validity.note}</p>
          ) : null}
        </section>
      )}

      {report.provenance === undefined ? null : (
        <dl className="grid gap-x-4 gap-y-1 md:grid-cols-2">
          {Object.entries(report.provenance).map(([key, value]) => (
            <div key={key} className="contents">
              <dt className="text-muted-foreground">{titleCase(key)}</dt>
              <dd className="break-all font-mono text-xs">{String(value)}</dd>
            </div>
          ))}
        </dl>
      )}

      {hasEvidence ? null : (
        <p className="text-muted-foreground">No report evidence yet.</p>
      )}

      <Button
        size="sm"
        variant="outline"
        onClick={() => {
          const blob = new Blob([JSON.stringify(report, null, 2)], {
            type: 'application/json',
          });
          const url = URL.createObjectURL(blob);
          const anchor = document.createElement('a');
          anchor.href = url;
          anchor.download = `run-report-${report.item.runRef.slice(0, 12)}.json`;
          anchor.click();
          URL.revokeObjectURL(url);
        }}
      >
        Download JSON
      </Button>
    </div>
  );
}
