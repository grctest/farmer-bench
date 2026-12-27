import { useState } from 'react';
import type {
  CatalogProvenanceView,
  ValidityGateRowView,
  ValidityReleaseView,
} from '@/api/types.ts';
import {
  EvidenceDrawer,
  type EvidenceSection,
} from '@/components/common/evidence-drawer';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  NOT_PUBLISHED_RELEASE_EVIDENCE,
  notPublishedForGate,
} from '@/game/release-evidence';

// @lat: [[web-client#Web client#Components#Release Panel]]
const STATE_LABEL: Readonly<Record<ValidityGateRowView['state'], string>> = {
  pass: 'pass',
  fail: 'fail',
  'missing-verifier': 'missing verifier',
  'self-attested': 'self-attested',
  'not-reported': 'not reported',
  'not-evaluated': 'not evaluated',
};

const STATE_ICON: Readonly<Record<ValidityGateRowView['state'], string>> = {
  pass: '✓',
  fail: '×',
  'missing-verifier': '!',
  'self-attested': 'i',
  'not-reported': '?',
  'not-evaluated': '–',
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
  const notPublished = notPublishedForGate(row.id);
  return (
    <tr className="border-t border-border/60 align-top">
      <th
        scope="row"
        className="py-1.5 pr-2 text-left font-mono font-normal tabular-nums"
      >
        {row.id}
      </th>
      <td className="py-1.5 pr-2">
        {row.label}
        {conditional ? (
          <span className="ml-1 text-[10px] uppercase text-muted-foreground">
            conditional
          </span>
        ) : null}
        {notPublished.length === 0 ? null : (
          <span className="ml-1 text-[10px] text-muted-foreground">
            {notPublished.length} evidence item
            {notPublished.length === 1 ? '' : 's'} not published
          </span>
        )}
        {row.evidence === undefined ? null : (
          <p className="mt-0.5 font-mono text-[10px] text-muted-foreground">
            {row.evidence}
          </p>
        )}
      </td>
      <td className="py-1.5 pr-2">
        <Badge variant={stateVariant(row.state)}>
          <span aria-hidden="true">{STATE_ICON[row.state]}</span>{' '}
          {STATE_LABEL[row.state]}
        </Badge>
      </td>
      <td className="py-1.5 pr-2 text-xs text-muted-foreground">
        {row.verifierClass ?? 'not published'}
      </td>
      <td className="py-1.5 text-right">
        <Button
          size="sm"
          variant="outline"
          aria-label={`Evidence for gate ${row.id} ${row.label}`}
          onClick={() => onOpen(row)}
        >
          Evidence
        </Button>
      </td>
    </tr>
  );
}

function drawerSections(row: ValidityGateRowView): EvidenceSection[] {
  const notPublished = notPublishedForGate(row.id);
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
    ...(notPublished.length === 0
      ? []
      : [
          {
            heading: `Not published for ${row.id}`,
            rows: notPublished.map((entry) => ({
              label: entry.what,
              value: `not published - ${entry.reason}`,
            })),
          },
        ]),
  ];
}

/**
 * Release panel: the V1-V13 gate ladder plus the run-artifact rows. Every row
 * expands to its evidence; a gate without evidence is shown as not evaluated
 * rather than dropped, and the verdict never claims more than the rows prove.
 */
export function ReleasePanel({
  release,
  catalog,
}: {
  release: ValidityReleaseView;
  catalog?: CatalogProvenanceView;
}) {
  const [selected, setSelected] = useState<ValidityGateRowView | undefined>();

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
          <p className="font-medium">No publication without these gates:</p>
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
        <p className="text-xs text-muted-foreground">{release.note}</p>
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
        <p className="text-xs text-muted-foreground">
          The release report is produced by the validity tooling and is not
          stored with the run. Each row below is evidence a gate would show if
          it were, with the reason it is unavailable here - never a guessed
          verdict.
        </p>
        <ul className="space-y-1 text-xs text-muted-foreground">
          {NOT_PUBLISHED_RELEASE_EVIDENCE.map((entry) => (
            <li key={entry.id}>
              <Badge variant="outline" className="mr-1 font-mono">
                {entry.gate ?? 'bundle'}
              </Badge>
              <span className="font-medium text-foreground">{entry.what}:</span>{' '}
              not published - {entry.reason}.
            </li>
          ))}
        </ul>
      </section>

      {catalog === undefined ? null : (
        <section className="space-y-1" aria-label="Catalog provenance advisory">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-medium">Catalog provenance</h3>
            <Badge variant="outline">advisory - not a gate</Badge>
          </div>
          <p className="break-all font-mono text-[11px] text-muted-foreground">
            current register hash {catalog.provenanceHash}
          </p>
          <p className="text-xs text-muted-foreground">
            {catalog.counts.total} registered constants:{' '}
            {catalog.counts.sourced} sourced, {catalog.counts.decision}{' '}
            decision, {catalog.counts.provisional} provisional,{' '}
            {catalog.counts.untagged} untagged. Required coverage{' '}
            {catalog.coverage.covered} of {catalog.coverage.required}.
          </p>
          <p className="text-xs text-muted-foreground">
            Run-scoped split, untagged probe and a publication rejection naming
            a constant: not published - the register projection is catalog-wide,
            and the publication gate does not consume the register today.
          </p>
        </section>
      )}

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
                ? 'produced by validity tooling'
                : 'produced by run'
        }
        sections={selected === undefined ? [] : drawerSections(selected)}
        ids={
          selected === undefined
            ? []
            : [
                selected.id,
                ...(selected.artifactRef === undefined
                  ? []
                  : [selected.artifactRef]),
              ]
        }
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
