import { useState } from 'react';
import type { EntityRecordView } from '@/api/types.ts';
import {
  MetricGauge,
  RiskBadge,
  StatusCard,
  type Tone,
} from '@/components/common/game-ui';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  bandFor,
  type CounterpartyCause,
  type CounterpartyRow,
  counterparties,
  counterpartyCauses,
  counterpartyGroups,
  counterpartyHistory,
  counterpartyPlan,
  nextBandThreshold,
} from '@/game/counterparty-plan';
import type { GameActionView } from '@/game/types';
import { titleCase } from '@/lib/format';

// @lat: [[web-client#Web client#Components#Counterparty panel]]
const MUTED = 'text-muted-foreground';
const HEADING =
  'mb-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground';
const ROW =
  'flex w-full flex-wrap items-center gap-2 rounded px-2 py-1 text-left text-xs hover:bg-muted';

function asRecord(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null
    ? (value as Record<string, unknown>)
    : {};
}

const PREFILL_KEYS = [
  'counterparty_id',
  'counterpartyId',
  'neighbour_id',
  'neighbourId',
  'organization_id',
  'coop_id',
  'buyer_id',
  'supplier_id',
  'landlord_id',
  'regulator_id',
  'processor_id',
  'elevator_id',
] as const;

export interface CounterpartyPanelProps {
  readonly records: readonly EntityRecordView[];
  readonly community?: unknown;
  readonly actions: readonly GameActionView[];
  readonly heading?: string;
  readonly scopeNote?: string;
  readonly onOpenAction: (
    id: string,
    prefill?: Record<string, unknown>,
  ) => void;
}

function kindPattern(kind: string): RegExp {
  if (/neighbour/i.test(kind)) return /neighbo[u]?r/i;
  if (/food.?bank/i.test(kind)) return /food.?bank/i;
  if (/coop|organization/i.test(kind)) return /coop|co-?op|organization/i;
  return new RegExp(kind.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
}

function prefillFor(
  action: GameActionView,
  row: CounterpartyRow,
): Record<string, unknown> {
  const candidates: readonly string[] = [
    `${row.kind}_id`,
    `${row.kind}Id`,
    ...PREFILL_KEYS,
  ];
  const key = action.propertyKeys.find((entry) => candidates.includes(entry));
  return key === undefined ? {} : { [key]: row.id };
}

function matchesQuery(row: CounterpartyRow, needle: string): boolean {
  if (needle.length === 0) return true;
  return `${row.name ?? ''} ${row.id} ${row.kind} ${row.role ?? ''} ${row.band ?? ''}`
    .toLowerCase()
    .includes(needle);
}

function standingTone(row: CounterpartyRow): Tone {
  if (row.blacklisted === true) return 'danger';
  if (row.standing === undefined) return 'muted';
  if (row.standing < 35) return 'danger';
  if (row.standing < 65) return 'warning';
  return 'success';
}

function RowButton({
  row,
  active,
  complaintDelta,
  onPick,
}: {
  row: CounterpartyRow;
  active: boolean;
  complaintDelta?: number;
  onPick: () => void;
}) {
  return (
    <li>
      <button
        type="button"
        aria-pressed={active}
        onClick={onPick}
        className={`${ROW} ${active ? 'bg-muted' : ''}`}
      >
        <span className="font-mono" title={row.id}>
          {row.name ?? row.id}
        </span>
        {complaintDelta === undefined ? null : (
          <span
            className={`tabular-nums ${complaintDelta < 0 ? 'text-destructive' : MUTED}`}
            title="Latest complaint delta"
          >
            {complaintDelta > 0 ? '+' : ''}
            {complaintDelta} standing
          </span>
        )}
        <span className={MUTED}>{row.name === undefined ? row.role ?? row.kind : row.kind}</span>
        {row.distanceKm === undefined ? null : (
          <span className={`tabular-nums ${MUTED}`}>
            {Math.round(row.distanceKm * 10) / 10} km
            {row.bearing === undefined ? '' : ` · ${Math.round(row.bearing)}°`}
          </span>
        )}
        {row.acres === undefined ? null : (
          <span className={`tabular-nums ${MUTED}`}>{row.acres} ac</span>
        )}
        {row.standing === undefined ? null : (
          <span className={`ml-auto tabular-nums ${MUTED}`}>
            {row.standing}
          </span>
        )}
        {row.blacklisted === true ? (
          <RiskBadge level="critical" />
        ) : row.standing !== undefined && row.standing < 35 ? (
          <RiskBadge level="high" />
        ) : null}
      </button>
    </li>
  );
}

const CAUSE_SOURCE_LABEL: Record<CounterpartyCause['source'], string> = {
  complaint: 'Complaint',
  donation: 'Donation',
  reputation: 'Reputation',
};

function SelectedCounterparty({
  row,
  records,
  actions,
  causes,
  onOpenAction,
}: {
  row: CounterpartyRow;
  records: readonly EntityRecordView[];
  actions: readonly GameActionView[];
  causes: readonly CounterpartyCause[];
  onOpenAction: CounterpartyPanelProps['onOpenAction'];
}) {
  const plan = counterpartyPlan(row);
  const history = counterpartyHistory(records, row.id);
  const band =
    row.band ??
    (row.standing === undefined ? undefined : bandFor(row.standing));
  const pattern = kindPattern(row.kind);
  const quickActions = actions
    .filter((action) =>
      pattern.test(
        `${action.toolName} ${action.label} ${action.description ?? ''}`,
      ),
    )
    .slice(0, 8);
  const standingLines = plan.lines.filter((line) =>
    /standing|band|reputation|blacklist|role|kind|counterparty/i.test(
      line.label,
    ),
  );
  const termLines = plan.lines.filter((line) => !standingLines.includes(line));

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm" title={row.id}>
          {row.name === undefined
            ? `${row.kind} · ${row.id}`
            : `${row.name} · ${row.kind}`}
        </span>
        {row.role === undefined ? null : (
          <Badge variant="outline">{row.role}</Badge>
        )}
        {row.distanceKm === undefined ? null : (
          <Badge variant="outline">
            {Math.round(row.distanceKm * 10) / 10} km
            {row.bearing === undefined ? '' : ` · bearing ${Math.round(row.bearing)}°`}
          </Badge>
        )}
        {band === undefined ? null : <Badge variant="outline">{band}</Badge>}
      </div>

      <StatusCard
        title="Standing"
        status={band ?? 'not reported'}
        tone={standingTone(row)}
        hint={
          row.standing === undefined
            ? 'No standing value is published for this counterparty.'
            : undefined
        }
      >
        {row.standing === undefined ? null : (
          <>
            <MetricGauge
              label="Standing"
              value={row.standing}
              unit="/100"
              tone={
                row.standing < 35
                  ? 'danger'
                  : row.standing < 65
                    ? 'warning'
                    : 'success'
              }
            />
            {(() => {
              const next = nextBandThreshold(row.standing);
              return (
                <p className="text-[11px] text-muted-foreground">
                  {next === undefined
                    ? 'Top band reached.'
                    : `Next band: ${next.band} at ${next.at} - higher bands unlock better terms.`}
                </p>
              );
            })()}
          </>
        )}
        <dl className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-xs">
          {standingLines.map((line) => (
            <div key={line.label} className="contents">
              <dt className={MUTED}>{line.label}</dt>
              <dd className="text-right tabular-nums">{line.value}</dd>
            </div>
          ))}
        </dl>
      </StatusCard>

      <StatusCard
        title="Standing causes"
        status={`${causes.length}`}
        tone={causes.length === 0 ? 'muted' : 'warning'}
        hint="Per-event causes the engine published; older events are not retained."
      >
        {causes.length === 0 ? (
          <p className={`text-xs ${MUTED}`}>
            No standing change is on record for this counterparty. The engine
            keeps only the latest reputation reason, so older events cannot be
            listed.
          </p>
        ) : (
          <ul className="space-y-0.5 text-xs tabular-nums">
            {causes.map((cause, index) => (
              <li
                key={`${cause.day ?? 'unknown'}-${cause.source}-${cause.kind}-${index}`}
                className="flex flex-wrap items-baseline gap-2"
              >
                <span className={MUTED}>day {cause.day ?? '–'}</span>
                <Badge variant="outline">
                  {CAUSE_SOURCE_LABEL[cause.source]}
                </Badge>
                <span>
                  {titleCase(cause.kind)}
                  {cause.detail === undefined ? '' : ` · ${cause.detail}`}
                </span>
                <span
                  className={
                    cause.delta === undefined
                      ? `ml-auto ${MUTED}`
                      : cause.delta < 0
                        ? 'ml-auto text-destructive'
                        : 'ml-auto'
                  }
                >
                  {cause.delta === undefined
                    ? 'delta not published'
                    : `${cause.delta > 0 ? '+' : ''}${cause.delta} standing`}
                </span>
              </li>
            ))}
          </ul>
        )}
      </StatusCard>

      {termLines.length === 0 ? null : (
        <StatusCard title="Terms & payments" tone="warning">
          <dl className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-xs">
            {termLines.map((line) => (
              <div key={line.label} className="contents">
                <dt className={MUTED}>{line.label}</dt>
                <dd className="text-right tabular-nums">{line.value}</dd>
              </div>
            ))}
          </dl>
        </StatusCard>
      )}

      {plan.warnings.length === 0 ? null : (
        <StatusCard
          title="Warnings"
          status={`${plan.warnings.length}`}
          tone={row.blacklisted === true ? 'danger' : 'warning'}
        >
          <ul className="list-disc space-y-0.5 pl-4 text-xs">
            {plan.warnings.map((warning) => (
              <li key={warning}>{warning}</li>
            ))}
          </ul>
        </StatusCard>
      )}

      <StatusCard
        title="History"
        status={`${history.length}`}
        tone={history.length === 0 ? 'muted' : 'info'}
      >
        {history.length === 0 ? (
          <p className={`text-xs ${MUTED}`}>
            No linked or mentioning records for this counterparty.
          </p>
        ) : (
          <div className="overflow-auto">
            <table className="w-full text-xs">
              <caption className="sr-only">
                Linked history for counterparty {row.id}
              </caption>
              <thead>
                <tr className="border-b text-left text-muted-foreground">
                  <th scope="col" className="py-1 text-right font-medium">
                    Day
                  </th>
                  <th scope="col" className="py-1 font-medium">
                    Event
                  </th>
                </tr>
              </thead>
              <tbody>
                {history.map((entry, index) => (
                  <tr
                    key={`${entry.day ?? 'unknown'}-${index}`}
                    className="border-t border-border/50"
                  >
                    <td className="py-1 text-right tabular-nums">
                      {entry.day ?? '–'}
                    </td>
                    <th scope="row" className="py-1 text-left font-normal">
                      {entry.text}
                    </th>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </StatusCard>

      <StatusCard
        title="Quick actions"
        status={`${quickActions.length}`}
        tone={quickActions.length === 0 ? 'muted' : 'info'}
        hint={`Actions whose tool text mentions ${row.kind}.`}
      >
        <div className="flex flex-wrap gap-1.5">
          {quickActions.map((action) => (
            <Button
              key={action.id}
              variant="outline"
              disabled={!action.available}
              title={action.reason}
              onClick={() => onOpenAction(action.id, prefillFor(action, row))}
            >
              {action.label}
            </Button>
          ))}
          {quickActions.length === 0 ? (
            <p className={`text-xs ${MUTED}`}>No matching actions.</p>
          ) : null}
        </div>
      </StatusCard>
    </div>
  );
}

export function CounterpartyPanel({
  records,
  community,
  actions,
  heading,
  scopeNote,
  onOpenAction,
}: CounterpartyPanelProps) {
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<CounterpartyRow | undefined>();
  const needle = query.trim().toLowerCase();
  const rows = counterparties(records, community).filter((row) =>
    matchesQuery(row, needle),
  );
  const groups = counterpartyGroups(rows);
  const standing = asRecord(asRecord(community)['standing']);
  const averageStanding =
    typeof standing['averageStanding'] === 'number'
      ? standing['averageStanding']
      : undefined;
  const communityBand =
    typeof standing['band'] === 'string' ? standing['band'] : undefined;
  const neighbourCount =
    typeof standing['neighbourCount'] === 'number'
      ? standing['neighbourCount']
      : undefined;
  const intakeRemaining =
    typeof standing['intakeRemainingUnits'] === 'number'
      ? standing['intakeRemainingUnits']
      : undefined;
  const causes =
    selected === undefined ? [] : counterpartyCauses(community, selected.id);
  const complaintDeltaFor = (id: string): number | undefined => {
    const entries = counterpartyCauses(community, id).filter(
      (cause) => cause.source === 'complaint' && cause.delta !== undefined,
    );
    return entries.length === 0
      ? undefined
      : entries[entries.length - 1]?.delta;
  };

  return (
    <Card size="sm">
      <CardContent className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-sm font-medium">
            {heading ?? 'Counterparties'}
          </h2>
          <Badge variant="outline">
            {rows.length} of {records.length} records
          </Badge>
          {averageStanding === undefined ? null : (
            <Badge variant="outline">
              Community {averageStanding}/100
              {communityBand === undefined
                ? ''
                : ` · ${titleCase(communityBand)}`}
            </Badge>
          )}
          {neighbourCount === undefined ? null : (
            <Badge variant="outline">{neighbourCount} neighbours</Badge>
          )}
          {intakeRemaining === undefined ? null : (
            <Badge variant="outline">Intake {intakeRemaining} units left</Badge>
          )}
        </div>
        {scopeNote === undefined ? null : (
          <p className={`text-[11px] ${MUTED}`}>{scopeNote}</p>
        )}
        <Input
          aria-label="Search counterparties"
          placeholder="Search counterparties by id, kind, role or band…"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <div className="grid gap-3 lg:grid-cols-2">
          <div className="max-h-96 space-y-2 overflow-auto">
            {groups.length === 0 ? (
              <p className={`text-sm ${MUTED}`}>
                No counterparties match this search.
              </p>
            ) : (
              groups.map((group) => (
                <section key={group.kind}>
                  <h3 className={HEADING}>
                    {titleCase(group.kind)} ({group.rows.length})
                  </h3>
                  <ul className="space-y-0.5">
                    {group.rows.map((row) => (
                      <RowButton
                        key={`${row.kind}:${row.id}`}
                        row={row}
                        active={selected?.id === row.id}
                        {...(complaintDeltaFor(row.id) === undefined
                          ? {}
                          : { complaintDelta: complaintDeltaFor(row.id) })}
                        onPick={() => setSelected(row)}
                      />
                    ))}
                  </ul>
                </section>
              ))
            )}
          </div>
          <div>
            {selected === undefined ? (
              <p className={`text-sm ${MUTED}`}>
                Select a counterparty to see standing, warnings and history.
              </p>
            ) : (
              <SelectedCounterparty
                row={selected}
                records={records}
                actions={actions}
                causes={causes}
                onOpenAction={onOpenAction}
              />
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
