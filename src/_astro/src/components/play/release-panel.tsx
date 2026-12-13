import { useState } from 'react';
import type {
  ValidityGateRowView,
  ValidityReleaseView,
} from '@/api/types.ts';
import {
  EvidenceDrawer,
  type EvidenceSection,
} from '@/components/common/evidence-drawer';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

const STATE_LABEL: Readonly<Record<ValidityGateRowView['state'], string>> = {
  pass: 'pass',
  fail: 'fail',
  'missing-verifier': 'missing verifier',
  'self-attested': 'self-attested',
  'not-reported': 'not reported',
  'not-evaluated': 'not evaluated',
};

function stateVariant(
  state: ValidityGateRowView['state'],
): 'secondary' | 'destructive' | 'outline' {
  if (state === 'pass') return 'secondary';
  if (state === 'fail') return 'destructive';
  return 'outline';
}

/** Conditional gates: absent evidence must read as not evaluated, never hide. */
const CONDITIONAL_GATES = new Set(['V10', 'V11', 'V12']);

function GateRow({
  row,
  onOpen,
}: {
  row: ValidityGateRowView;
  onOpen: (row: ValidityGateRowView) => void;
}) {
  const conditional = CONDITIONAL_GATES.has(row.id);
  return (
    <tr className="border-t border-border/60 align-top">
      <th scope="row" className="py-1.5 pr-2 text-left font-mono font-normal">
        {row.id}
      </th>
      <td className="py-1.5 pr-2">
        {row.label}
        {conditional ? (
          <span className="ml-1 text-[10px] uppercase text-muted-foreground">
            conditional
          </span>
        ) : null}
        {row.evidence === undefined ? null : (
          <p className="mt-0.5 font-mono text-[10px] text-muted-foreground">
            {row.evidence}
          </p>
        )}
      </td>
      <td className="py-1.5 pr-2">
        <Badge variant={stateVariant(row.state)}>
          {STATE_LABEL[row.state]}
        </Badge>
      </td>
      <td className="py-1.5 pr-2 text-xs text-muted-foreground">
        {row.verifierClass ?? 'not published'}
      </td>
      <td className="py-1.5 text-right">
        <Button size="sm" variant="outline" onClick={() => onOpen(row)}>
          Evidence
        </Button>
      </td>
    </tr>
  );
}

function drawerSections(row: ValidityGateRowView): EvidenceSection[] {
  return [
    {
      heading: 'Gate',
      rows: [
        { label: 'Gate', value: `${row.id} - ${row.label}` },
        { label: 'State', value: STATE_LABEL[row.state] },
        {
          label: 'Verifier',
          value: row.verifierClass ?? 'not published',
        },
        {
          label: 'Artifact',
          value: row.artifactRef ?? 'not published',
        },
      ],
      note:
        row.state === 'not-evaluated'
          ? 'The release tooling did not evaluate this gate for this run, so no verdict exists here.'
          : undefined,
    },
    {
      heading: 'Evidence',
      rows: [
        {
          label: 'Detail',
          value: row.detail ?? 'not published',
        },
        {
          label: 'Evidence',
          value: row.evidence ?? 'not published',
        },
      ],
    },
  ];
}

/**
 * Release panel: the V1-V13 gate ladder plus the run-artifact rows. Every row
 * expands to its evidence; a gate without evidence is shown as not evaluated
 * rather than dropped, and the verdict never claims more than the rows prove.
 */
export function ReleasePanel({ release }: { release: ValidityReleaseView }) {
  const [selected, setSelected] = useState<ValidityGateRowView | undefined>();
  const notPublished = [
    {
      what: 'Fairness knob pinning',
      reason:
        'the run record carries no per-knob pin list; pinning is checked by the release tooling',
    },
    {
      what: 'Ranked sample size and minimum',
      reason:
        'the ranked attempt count is a season-level value, not stored with this run',
    },
    {
      what: 'Scoring policy hash and haircut table',
      reason:
        'the scoring policy hash is produced by the release tooling, not the run store',
    },
  ] as const;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant={release.publishable ? 'secondary' : 'outline'}>
          {release.publishable ? 'publishable' : 'not publishable'}
        </Badge>
        <span className="text-xs text-muted-foreground">{release.reason}</span>
      </div>

      {release.missingGateIds.length === 0 ? null : (
        <div
          role="status"
          className="space-y-1 rounded border border-warning/40 bg-warning/10 px-2 py-1.5 text-xs"
        >
          <p className="font-medium">
            No publication without these gates:
          </p>
          <div className="flex flex-wrap gap-1">
            {release.missingGateIds.map((id) => (
              <Badge key={id} variant="outline" className="font-mono">
                {id}
              </Badge>
            ))}
          </div>
        </div>
      )}

      <section className="space-y-1" aria-label="Release gates V1 to V13">
        <h3 className="text-sm font-medium">Release gates · V1-V13</h3>
        <p className="text-xs text-muted-foreground">
          {release.note}
        </p>
        <div className="overflow-auto">
          <table className="w-full text-xs">
            <caption className="sr-only">
              Publication gates with state, verifier and evidence
            </caption>
            <thead>
              <tr className="text-left text-muted-foreground">
                <th scope="col" className="py-1 pr-2 font-medium">
                  Gate
                </th>
                <th scope="col" className="py-1 pr-2 font-medium">
                  Check
                </th>
                <th scope="col" className="py-1 pr-2 font-medium">
                  State
                </th>
                <th scope="col" className="py-1 pr-2 font-medium">
                  Verifier
                </th>
                <th scope="col" className="py-1 text-right font-medium">
                  Evidence
                </th>
              </tr>
            </thead>
            <tbody>
              {release.gates.map((row) => (
                <GateRow key={row.id} row={row} onOpen={setSelected} />
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="space-y-1" aria-label="Run artifact rows">
        <h3 className="text-sm font-medium">Run artifacts</h3>
        <p className="text-xs text-muted-foreground">
          {release.summary.note ??
            'Only what the saved run record proves is listed here.'}
        </p>
        <ul className="space-y-1">
          {release.summary.rows.map((row) => (
            <li
              key={row.id}
              className="flex flex-wrap items-baseline gap-2 rounded border px-2 py-1 text-xs"
            >
              <span className="font-mono text-muted-foreground">{row.id}</span>
              <span className="font-medium">{row.label}</span>
              <Badge variant={stateVariant(row.state)}>
                {STATE_LABEL[row.state]}
              </Badge>
              <span className="text-muted-foreground">
                {row.verifierClass ?? 'verifier not published'}
              </span>
              {row.artifactRef === undefined ? null : (
                <Badge variant="outline">{row.artifactRef}</Badge>
              )}
              <Button
                size="sm"
                variant="outline"
                className="ml-auto"
                onClick={() => setSelected(row)}
              >
                Details
              </Button>
            </li>
          ))}
        </ul>
      </section>

      <section className="space-y-1" aria-label="Release evidence not stored">
        <h3 className="text-sm font-medium">Not in this run record</h3>
        <ul className="space-y-1 text-xs text-muted-foreground">
          {notPublished.map((item) => (
            <li key={item.what}>
              <span className="font-medium text-foreground">{item.what}:</span>{' '}
              not published - {item.reason}.
            </li>
          ))}
        </ul>
      </section>

      <EvidenceDrawer
        open={selected !== undefined}
        onOpenChange={(open) => {
          if (!open) setSelected(undefined);
        }}
        title={
          selected === undefined
            ? 'Evidence'
            : `${selected.id} · ${selected.label}`
        }
        subtitle={selected?.detail}
        provenance={
          selected === undefined
            ? undefined
            : selected.state === 'not-evaluated'
              ? 'not published'
              : /^V\d+$/.test(selected.id)
                ? 'supplied by hand'
                : 'produced by run'
        }
        sections={selected === undefined ? [] : drawerSections(selected)}
        ids={selected?.artifactRef === undefined ? [] : [selected.artifactRef]}
        unavailable={
          selected?.state === 'not-evaluated'
            ? {
                what: 'Gate verdict',
                reason:
                  'the release tooling did not evaluate this gate for this run',
              }
            : undefined
        }
      />
    </div>
  );
}
