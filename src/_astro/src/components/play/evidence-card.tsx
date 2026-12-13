import type { CatalogProvenanceView, RunReportView } from '@/api/types.ts';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { titleCase } from '@/lib/format';

export const GATE_STATES = [
  'pass',
  'fail',
  'missing verifier',
  'self-attested',
  'not reported',
  'not evaluated',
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
  'not-evaluated': 'not evaluated',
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

/**
 * The five-row run-artifact summary is not the publication seam: the V1-V9
 * release report and the publication gate decide whether anything is
 * published. The badge says only what the run record proves.
 */
function ReleaseBadge({ releaseReady }: { releaseReady: boolean | undefined }) {
  if (releaseReady === undefined) {
    return <Badge variant="outline">Gate summary not reported</Badge>;
  }
  return releaseReady ? (
    <Badge variant="secondary">Run artifacts verified</Badge>
  ) : (
    <Badge variant="destructive">Run artifacts incomplete</Badge>
  );
}

const GATE_MEANINGS: Readonly<Record<string, string>> = {
  manifest: 'The run manifest matches the latest saved state.',
  archive: 'The archive manifest and its recorded files verify.',
  ranking: 'Whether this run counts for the leaderboard.',
  outcome: 'The run finished without a recorded failure class.',
  provenance: 'A provenance fingerprint ties the run to its inputs.',
};

function GateMeaning({ id }: { id: string }) {
  const meaning = GATE_MEANINGS[id];
  return meaning === undefined ? null : (
    <p className="mt-1 text-[11px] text-muted-foreground">{meaning}</p>
  );
}

/** Tag chip text; the tag is always spelled out so color is never the signal. */
const TAG_LABELS: Record<
  CatalogProvenanceView['constants'][number]['tag'],
  string
> = {
  sourced: 'Source',
  decision: 'Decision',
  provisional: 'Provisional',
  untagged: 'Untagged',
};

function tagVariant(
  tag: CatalogProvenanceView['constants'][number]['tag'],
): 'secondary' | 'outline' | 'destructive' {
  if (tag === 'sourced') return 'secondary';
  if (tag === 'untagged') return 'destructive';
  return 'outline';
}

/**
 * Catalog provenance register: the loader's provenance hash, the exclusive
 * sourced / decision / provisional / untagged split, register coverage, the
 * provisional gap report and the constant table. It is advisory evidence, so
 * it is labelled as such and never rendered as a passing gate.
 */
export function CatalogProvenanceSection({
  register,
  catalogHash,
}: {
  register: CatalogProvenanceView;
  catalogHash?: string;
}) {
  const { counts } = register;
  return (
    <section className="space-y-2" aria-label="Catalog provenance">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="text-sm font-medium">Catalog provenance</h3>
        <Badge variant="outline">advisory evidence, not a gate</Badge>
      </div>
      <p className="text-xs text-muted-foreground">
        Every constant a run uses must be sourced or explicitly listed as
        provisional. Tags are exclusive: source, then a scoped decision, then
        provisional; an unregistered constant is untagged, never provisional by
        default.
      </p>
      <dl className="grid gap-x-4 gap-y-1 md:grid-cols-2">
        <dt className="text-muted-foreground">Provenance hash</dt>
        <dd className="select-all break-all font-mono text-xs">
          {register.provenanceHash}
        </dd>
        <dt className="text-muted-foreground">Run catalog hash</dt>
        <dd className="select-all break-all font-mono text-xs">
          {catalogHash ?? 'unavailable - this run has no manifest'}
        </dd>
        <dt className="text-muted-foreground">Register standing</dt>
        <dd className="text-xs">
          {register.standing} - the publication gate decides release
        </dd>
      </dl>

      <fieldset className="flex flex-wrap items-center gap-2">
        <legend className="sr-only">Tag split</legend>
        <Badge variant="secondary">Sourced {counts.sourced}</Badge>
        <Badge variant="outline">Decision {counts.decision}</Badge>
        <Badge variant="outline">Provisional {counts.provisional}</Badge>
        <Badge
          variant={counts.untagged > 0 ? 'destructive' : 'outline'}
          className={
            counts.untagged > 0 ? 'border-warning/40 bg-warning/10' : undefined
          }
        >
          Untagged {counts.untagged}
        </Badge>
        <span className="text-xs text-muted-foreground">
          of {counts.total} registered constants
        </span>
      </fieldset>

      <dl className="grid gap-x-4 gap-y-1 md:grid-cols-2">
        <dt className="text-muted-foreground">Required constants covered</dt>
        <dd className="tabular-nums">
          {register.coverage.covered} / {register.coverage.required} (
          {Math.round(register.coverage.coveragePct)}%)
        </dd>
        <dt className="text-muted-foreground">Missing from the register</dt>
        <dd className="text-xs">
          {register.coverage.missing.length === 0
            ? 'None - every required constant has a register row'
            : register.coverage.missing.join(', ')}
        </dd>
        <dt className="text-muted-foreground">Provisional gap report</dt>
        <dd className="text-xs">
          {register.provisionalGapTotal} provisional constant(s) without
          retrieval evidence
        </dd>
        <dt className="text-muted-foreground">Low-confidence uncovered</dt>
        <dd className="text-xs">
          {register.uncoveredLowConfidence.length === 0
            ? 'None - every low-confidence source row is enumerated'
            : register.uncoveredLowConfidence.join(', ')}
        </dd>
      </dl>

      {register.provisionalGaps.length === 0 ? null : (
        <details>
          <summary className="cursor-pointer text-xs text-muted-foreground">
            Provisional gap ids ({register.provisionalGaps.length})
          </summary>
          <p className="mt-1 break-all font-mono text-[11px] text-muted-foreground">
            {register.provisionalGaps.join(', ')}
          </p>
        </details>
      )}

      <details>
        <summary className="cursor-pointer text-xs text-muted-foreground">
          Constant table ({register.constants.length} shown
          {register.truncated > 0
            ? `, ${register.truncated} more not shown`
            : ''}
          )
        </summary>
        <div className="mt-1 overflow-auto">
          <table className="w-full text-xs">
            <caption className="sr-only">
              Catalog constants with tag, value, unit, domain and register entry
            </caption>
            <thead>
              <tr className="text-left text-muted-foreground">
                <th scope="col" className="py-1 pr-2 font-medium">
                  Constant
                </th>
                <th scope="col" className="py-1 pr-2 font-medium">
                  Tag
                </th>
                <th scope="col" className="py-1 pr-2 font-medium">
                  Value
                </th>
                <th scope="col" className="py-1 pr-2 font-medium">
                  Domain
                </th>
                <th scope="col" className="py-1 font-medium">
                  Register entry
                </th>
              </tr>
            </thead>
            <tbody>
              {register.constants.map((constant) => (
                <tr key={constant.id} className="border-t border-border/60">
                  <th
                    scope="row"
                    className="py-1 pr-2 text-left font-mono font-normal"
                  >
                    {constant.id}
                  </th>
                  <td className="py-1 pr-2">
                    <Badge variant={tagVariant(constant.tag)}>
                      {TAG_LABELS[constant.tag]}
                    </Badge>
                    {constant.decision === null ? null : (
                      <span className="ml-1 text-[10px] text-muted-foreground">
                        {constant.decision}
                        {constant.decisionExpiresOn === null
                          ? ''
                          : ` until ${constant.decisionExpiresOn}`}
                      </span>
                    )}
                  </td>
                  <td className="py-1 pr-2 tabular-nums">
                    {constant.value === null
                      ? register.uncoveredLowConfidence.includes(constant.id)
                        ? 'source unavailable'
                        : '-'
                      : `${constant.value}${constant.unit === null ? '' : ` ${constant.unit}`}`}
                  </td>
                  <td className="py-1 pr-2">{constant.domain ?? '-'}</td>
                  <td className="py-1 break-all text-muted-foreground">
                    {constant.registerEntry ??
                      (constant.tag === 'untagged'
                        ? 'No source or provisional entry covers this constant'
                        : 'source unavailable - no citation recorded')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </section>
  );
}

export function EvidenceCard({ report }: { report: RunReportView }) {
  const validity = report.validity;
  const outcome = report.score?.outcome ?? report.item.outcome ?? 'no score';
  const hasEvidence =
    validity !== undefined ||
    report.provenance !== undefined ||
    report.catalogProvenance !== undefined;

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
          <p className="text-xs text-muted-foreground">
            These rows cover the saved run record only. Whether a result may be
            published is decided by the release report and the publication gate,
            not by this badge.
          </p>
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
                  <GateMeaning id={row.id} />
                </li>
              ))}
            </ul>
          )}
          {validity.note ? (
            <p className="text-muted-foreground">{validity.note}</p>
          ) : null}
        </section>
      )}

      {report.catalogProvenance === undefined ? null : (
        <CatalogProvenanceSection
          register={report.catalogProvenance}
          catalogHash={report.manifest?.catalogHash}
        />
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
