import { useState } from 'react';
import type { EntityRecordView } from '@/api/types.ts';
import { ModeBadge, RiskBadge } from '@/components/common/game-ui';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  fieldIdOf,
  harvestLots,
  lossFactors,
} from '@/game/harvest-attribution';
import {
  beneficialRelease,
  PEST_GROUP_KINDS,
  type PlantBackWindow,
  pestGroups,
  plantBackWindow,
  type ResistanceBand,
  type ResistanceHistoryEntry,
  type ResistanceRisk,
  resistanceAdvice,
  resistanceHistory,
  resistanceRisk,
  type ThresholdStatus,
  thresholdStatus,
  wildlifeControls,
} from '@/game/pest-plan';
import { liveMetricsFor, type RecordMetric } from '@/game/record-context';
import { money, titleCase } from '@/lib/format';
import type { DeskProps } from './desk-types';
import { PestTriageWizard } from './pest-triage-wizard';

const PEST_KIND =
  /pest|weed|scout|trap|beneficial|wildlife|disease|pressure|forecast|threshold/i;
const PEST_TOOL =
  /scout|pest|weed|spray|beneficial|wildlife|trap|disease|release|threshold/i;
const LABEL =
  'mb-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground';
const MUTED = 'text-muted-foreground';

type Scalar = string | number | boolean;
type Fact = { readonly label: string; readonly value: Scalar };

const HINT_GROUPS: readonly { label: string; pattern: RegExp }[] = [
  { label: 'Pressure', pattern: /pressure|infestation/i },
  { label: 'Counts', pattern: /count|captured|catch|population|trap/i },
  { label: 'Threshold', pattern: /threshold|economic/i },
  { label: 'GDD', pattern: /gdd|degree.?day/i },
  { label: 'Resistance', pattern: /resistan|mode.?of.?action|moa/i },
  { label: 'Host crop', pattern: /host|crop/i },
  { label: 'Severity', pattern: /severity|damage/i },
  {
    label: 'Treatment window',
    pattern: /window|phi|rei|harvest|re.?entry|interval|due/i,
  },
];

function formatValue(key: string, value: Scalar): string {
  if (typeof value === 'boolean') return value ? 'yes' : 'no';
  if (typeof value !== 'number') return value;
  if (/cents$/i.test(key)) return money(value);
  const ratio = /pct|percent|pressure|severity|threshold/i.test(key);
  if (ratio && value >= 0 && value <= 1) return `${Math.round(value * 100)}%`;
  return String(Math.round(value * 100) / 100);
}

function prefillFor(
  action: DeskProps['actions'][number],
  record: EntityRecordView | undefined,
): Record<string, unknown> {
  if (record === undefined) return {};
  const base = record.kind.replace(/([a-z])([A-Z])/g, '$1_$2').toLowerCase();
  const key = [
    `${base}_id`,
    `${base}Id`,
    'field_id',
    'zone_id',
    'beneficial_id',
    'control_id',
  ].find((entry) => action.propertyKeys.includes(entry));
  return key === undefined ? {} : { [key]: record.id };
}

function FieldList({ entries }: { entries: readonly Fact[] }) {
  if (entries.length === 0) return null;
  return (
    <dl className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-xs">
      {entries.map((entry, index) => (
        <div key={`${entry.label}-${index}`} className="contents">
          <dt className={MUTED}>{titleCase(entry.label)}</dt>
          <dd className="text-right tabular-nums">
            {formatValue(entry.label, entry.value)}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function pestHints(facts: readonly Fact[]): Fact[] {
  const hints: Fact[] = [];
  for (const group of HINT_GROUPS) {
    const matches = facts
      .filter((fact) => group.pattern.test(fact.label))
      .slice(0, 2);
    for (const match of matches) {
      hints.push({
        label:
          matches.length > 1
            ? `${group.label} · ${titleCase(match.label)}`
            : group.label,
        value: match.value,
      });
    }
  }
  return hints;
}

function pressureOutlook(facts: readonly Fact[]): string | undefined {
  const pressure = facts.find((fact) => /pressure/i.test(fact.label));
  if (pressure === undefined) return undefined;
  const shown = formatValue(pressure.label, pressure.value);
  const threshold = facts.find((fact) => /threshold/i.test(fact.label));
  if (
    typeof pressure.value !== 'number' ||
    typeof threshold?.value !== 'number'
  ) {
    return `Observed pressure is ${shown}.`;
  }
  const limit = formatValue(threshold.label, threshold.value);
  const state = pressure.value >= threshold.value ? 'at or above' : 'below';
  return `Pressure ${shown} is ${state} the threshold ${limit}.`;
}

export function PestDesk({ context, actions, onOpenAction }: DeskProps) {
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<EntityRecordView | undefined>();
  const [triageOpen, setTriageOpen] = useState(false);

  const pestRecords = context.records.filter((record) =>
    PEST_KIND.test(record.kind),
  );
  const groups = pestGroups(context.records);
  const releases = beneficialRelease(context.records);
  const wildlife = wildlifeControls(context.records);
  const history = resistanceHistory(context.records);
  const plantBack = plantBackWindow(context.fields);
  const countOf = (pattern: RegExp): number =>
    pestRecords.filter((record) => pattern.test(record.kind)).length;

  const needle = query.trim().toLowerCase();
  const grouped = new Map<string, EntityRecordView[]>();
  for (const record of pestRecords) {
    const hay =
      `${record.kind} ${record.id} ${record.label ?? ''}`.toLowerCase();
    if (!hay.includes(needle)) continue;
    grouped.set(record.kind, [...(grouped.get(record.kind) ?? []), record]);
  }
  const isActive = (record: EntityRecordView): boolean =>
    selected?.kind === record.kind && selected.id === record.id;

  const fields = Object.entries(selected?.fields ?? {}) as [string, Scalar][];
  const liveMetrics: readonly RecordMetric[] =
    selected === undefined ? [] : liveMetricsFor(selected, context);
  const facts: Fact[] = [
    ...fields.map(([label, value]) => ({ label, value })),
    ...liveMetrics,
  ];
  const hints = selected === undefined ? [] : pestHints(facts);
  const outlook = selected === undefined ? undefined : pressureOutlook(facts);
  const metricValues: Record<string, Scalar> = {};
  for (const [label, value] of fields) metricValues[label] = value;
  for (const metric of liveMetrics) metricValues[metric.label] = metric.value;
  const threshold = thresholdStatus(metricValues);
  const risks =
    selected === undefined
      ? []
      : resistanceRisk(context.records).filter(
          (risk) =>
            risk.target === selected.id ||
            Object.values(selected.fields ?? {}).some(
              (value) => String(value) === risk.target,
            ),
        );
  const resistance = risks[0];
  const selectedFieldId =
    selected === undefined ? undefined : fieldIdOf(selected);
  const selectedLinks = new Set(selected?.links ?? []);
  const targetIds = new Set<string>();
  if (selected !== undefined) {
    targetIds.add(selected.id);
    for (const link of selected.links ?? []) targetIds.add(link);
    for (const record of context.records) {
      if (record.links?.includes(selected.id) === true)
        targetIds.add(record.id);
    }
  }
  const attributionLots =
    selected === undefined
      ? []
      : harvestLots(context.records).filter(
          (lot) =>
            (lot.fieldId !== undefined &&
              (lot.fieldId === selectedFieldId ||
                selectedLinks.has(lot.fieldId))) ||
            targetIds.has(lot.id),
        );
  const attributionFactors = (() => {
    if (selected === undefined) return [];
    const rows = lossFactors(context.records, selected.id);
    if (selectedFieldId !== undefined) {
      for (const factor of lossFactors(context.records, selectedFieldId)) {
        if (targetIds.has(factor.id)) rows.push(factor);
      }
    }
    const seen = new Set<string>();
    return rows.filter((factor) => {
      const key = `${factor.id}:${factor.factor}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  })();
  const windowFacts = facts.filter((fact) =>
    /stage|window|phi|rei|re.?entry|interval|harvest|due/i.test(fact.label),
  );
  const gdd = facts.find((fact) => /gdd|degree.?day/i.test(fact.label));
  const quickActions = actions
    .filter((action) =>
      PEST_TOOL.test(`${action.toolName} ${action.description}`),
    )
    .sort(
      (left, right) =>
        Number(right.available) - Number(left.available) ||
        left.label.localeCompare(right.label),
    )
    .slice(0, 14);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-1.5">
        <ModeBadge mode="guided" />
        <Badge variant="secondary">Scouting records: {countOf(/scout/i)}</Badge>
        <Badge variant="secondary">
          Pest / disease records:{' '}
          {countOf(/pest|disease|weed|pressure|forecast|threshold/i)}
        </Badge>
        <Badge variant="secondary">
          Beneficial releases: {countOf(/beneficial/i)}
        </Badge>
        <Badge variant="secondary">
          Wildlife records: {countOf(/wildlife|trap/i)}
        </Badge>
        <Button
          size="sm"
          variant={triageOpen ? 'default' : 'outline'}
          aria-pressed={triageOpen}
          onClick={() => setTriageOpen((open) => !open)}
        >
          {triageOpen ? 'Hide triage' : 'Guided triage'}
        </Button>
      </div>

      {triageOpen ? (
        <PestTriageWizard
          context={context}
          actions={actions}
          onOpenAction={onOpenAction}
          onClose={() => setTriageOpen(false)}
        />
      ) : null}

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardContent className="space-y-2">
            <h2 className="font-medium">Pest &amp; scouting records</h2>
            <Input
              aria-label="Search pest and scouting records"
              placeholder="Search pests, scouting, traps…"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
            {grouped.size === 0 ? (
              <p className={`py-4 text-center text-sm ${MUTED}`}>
                No pest records match.
              </p>
            ) : (
              <div className="max-h-96 space-y-3 overflow-auto">
                {[...grouped.entries()].map(([kind, entries]) => (
                  <section key={kind} aria-label={titleCase(kind)}>
                    <h3 className={LABEL}>
                      {titleCase(kind)} ({entries.length})
                    </h3>
                    <ul className="space-y-0.5">
                      {entries.map((record) => (
                        <li key={`${record.kind}:${record.id}`}>
                          <button
                            type="button"
                            aria-pressed={isActive(record)}
                            onClick={() => setSelected(record)}
                            className={`flex w-full flex-wrap items-baseline gap-2 rounded px-2 py-1 text-left text-xs hover:bg-muted ${isActive(record) ? 'bg-muted' : ''}`}
                          >
                            <span className="font-mono">{record.id}</span>
                            {record.label === undefined ? null : (
                              <span className={MUTED}>{record.label}</span>
                            )}
                          </button>
                        </li>
                      ))}
                    </ul>
                  </section>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-3">
            <h2 className="font-medium">Record details</h2>
            {selected === undefined ? (
              <p className={`text-sm ${MUTED}`}>
                Select a pest, scouting, beneficial, or wildlife record on the
                left to see its details.
              </p>
            ) : (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="outline">{selected.kind}</Badge>
                  <span className="font-mono text-sm">{selected.id}</span>
                  <Button
                    size="sm"
                    variant="outline"
                    className="ml-auto"
                    aria-label={`Copy id ${selected.id}`}
                    onClick={() =>
                      void navigator.clipboard?.writeText(selected.id)
                    }
                  >
                    Copy id
                  </Button>
                </div>
                {selected.detail === undefined ? null : (
                  <p className={`text-xs ${MUTED}`}>{selected.detail}</p>
                )}
                <FieldList
                  entries={fields.map(([label, value]) => ({ label, value }))}
                />
                <div>
                  <h3 className={LABEL}>Live status</h3>
                  {liveMetrics.length === 0 ? (
                    <p className={`text-xs ${MUTED}`}>
                      No live values reported for this record.
                    </p>
                  ) : (
                    <FieldList entries={liveMetrics} />
                  )}
                </div>
                {hints.length === 0 ? null : (
                  <div>
                    <h3 className={LABEL}>Pest hints</h3>
                    <FieldList entries={hints} />
                    {outlook === undefined ? null : (
                      <p className={`mt-1 text-xs ${MUTED}`}>{outlook}</p>
                    )}
                  </div>
                )}
                <div className="space-y-2">
                  <h3 className={LABEL}>Pressure &amp; treatment</h3>
                  <ThresholdMeter status={threshold} />
                  <ResistanceSegments risk={resistance} />
                  <StageWindowStrip
                    entries={windowFacts}
                    plantBack={plantBack}
                  />
                  {gdd === undefined ? null : (
                    <section
                      aria-label="Degree-day advisory"
                      className="rounded border border-dashed px-2 py-1.5"
                    >
                      <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs">
                        <span className="font-medium">
                          {titleCase(gdd.label)}
                        </span>
                        <span className="tabular-nums">
                          {formatValue(gdd.label, gdd.value)}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[10px] uppercase tracking-wide text-muted-foreground">
                        Advisory forecast - not a loss estimate
                      </p>
                    </section>
                  )}
                </div>
                <section className="space-y-1" aria-label="Harvest attribution">
                  <h3 className={LABEL}>Harvest attribution</h3>
                  <p className={`text-[10px] ${MUTED}`}>
                    Linked lots and reported factors for this target.
                    Attribution names causes, not a final loss number.
                  </p>
                  {attributionLots.length === 0 &&
                  attributionFactors.length === 0 ? (
                    <p className={`text-xs ${MUTED}`}>
                      No linked harvest lots or loss factors reported.
                    </p>
                  ) : (
                    <>
                      {attributionLots.length === 0 ? (
                        <p className={`text-xs ${MUTED}`}>
                          No linked harvest lots reported.
                        </p>
                      ) : (
                        <div className="overflow-auto">
                          <table className="w-full text-xs tabular-nums">
                            <caption className="sr-only">
                              Harvest lots linked to {selected.id}
                            </caption>
                            <thead>
                              <tr className="border-b text-left text-muted-foreground">
                                <th scope="col" className="py-0.5 font-medium">
                                  Lot
                                </th>
                                <th scope="col" className="py-0.5 font-medium">
                                  Field
                                </th>
                                <th scope="col" className="py-0.5 font-medium">
                                  Product
                                </th>
                                <th
                                  scope="col"
                                  className="py-0.5 text-right font-medium"
                                >
                                  Quantity
                                </th>
                                <th
                                  scope="col"
                                  className="py-0.5 text-right font-medium"
                                >
                                  Moisture
                                </th>
                              </tr>
                            </thead>
                            <tbody>
                              {attributionLots.map((lot) => (
                                <tr
                                  key={lot.id}
                                  className="border-b border-border/50"
                                >
                                  <th
                                    scope="row"
                                    className="py-0.5 text-left font-mono font-normal"
                                  >
                                    {lot.id}
                                  </th>
                                  <td className="py-0.5 font-mono">
                                    {lot.fieldId ?? (
                                      <span className={MUTED}>
                                        not reported
                                      </span>
                                    )}
                                  </td>
                                  <td className="py-0.5">
                                    {lot.productId ?? (
                                      <span className={MUTED}>
                                        not reported
                                      </span>
                                    )}
                                  </td>
                                  <td className="py-0.5 text-right">
                                    {lot.quantity === undefined ? (
                                      <span className={MUTED}>
                                        not reported
                                      </span>
                                    ) : (
                                      `${Math.round(lot.quantity * 100) / 100}${
                                        lot.unit === undefined
                                          ? ''
                                          : ` ${lot.unit}`
                                      }`
                                    )}
                                  </td>
                                  <td className="py-0.5 text-right">
                                    {lot.moisturePct === undefined ? (
                                      <span className={MUTED}>
                                        not reported
                                      </span>
                                    ) : (
                                      `${Math.round(lot.moisturePct * 10) / 10}%`
                                    )}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                      {attributionFactors.length === 0 ? (
                        <p className={`text-xs ${MUTED}`}>
                          No loss factors reported for this target.
                        </p>
                      ) : (
                        <ul className="flex flex-wrap gap-1 text-[11px]">
                          {attributionFactors.map((factor) => (
                            <li
                              key={`${factor.id}:${factor.factor}`}
                              className="rounded bg-muted px-1.5 py-0.5 font-mono"
                            >
                              {titleCase(factor.factor)}
                              {factor.value === undefined
                                ? ''
                                : ` ${formatValue(factor.factor, factor.value)}${
                                    factor.unit === undefined
                                      ? ''
                                      : ` ${factor.unit}`
                                  }`}
                              <span className={MUTED}> · {factor.id}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </>
                  )}
                </section>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="space-y-2">
          <h2 className="font-medium">Crop pest profiles</h2>
          {(context.desks?.pest?.fieldPests ?? []).length === 0 ? (
            <p className={`text-sm ${MUTED}`}>
              No pest profiles apply to the standing crops.
            </p>
          ) : (
            <ul className="space-y-2 text-xs">
              {(context.desks?.pest?.fieldPests ?? []).map((row) => (
                <li key={row.fieldId} className="rounded border p-2">
                  <div className="flex flex-wrap items-baseline gap-2">
                    <span className="font-mono">{row.fieldId}</span>
                    {row.cropId === undefined ? null : (
                      <Badge variant="secondary">{titleCase(row.cropId)}</Badge>
                    )}
                  </div>
                  <ul className="mt-1 flex flex-wrap gap-1">
                    {row.profiles.map((profile) => (
                      <li
                        key={profile.profileId}
                        className="rounded bg-muted px-1.5 py-0.5"
                        title={`${profile.kind} · action threshold ${Math.round(
                          profile.actionThreshold * 100,
                        )}% · up to ${Math.round(
                          profile.maxYieldLossPct * 100,
                        )}% yield loss`}
                      >
                        {profile.name}
                        {profile.provisional ? (
                          <span className={`ml-1 ${MUTED}`}>provisional</span>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardContent className="space-y-2">
            <h2 className="font-medium">Beneficial releases</h2>
            {releases.length === 0 ? (
              <p className={`text-sm ${MUTED}`}>
                No beneficial release records reported.
              </p>
            ) : (
              releases.map((card) => (
                <div
                  key={card.id}
                  className="rounded border px-2 py-1.5 text-xs"
                >
                  <div className="flex flex-wrap items-baseline gap-2">
                    <span className="font-mono">{card.id}</span>
                    {card.status === undefined ? null : (
                      <Badge variant="outline">{card.status}</Badge>
                    )}
                    {card.provisionalBand === undefined ? null : (
                      <Badge variant="secondary">{card.provisionalBand}</Badge>
                    )}
                    {card.durationDays === undefined ? null : (
                      <span className={MUTED}>{card.durationDays} days</span>
                    )}
                    {card.expiresDay === undefined ? null : (
                      <span className={MUTED}>
                        expires day {card.expiresDay}
                      </span>
                    )}
                  </div>
                  {card.targets.length === 0 ? null : (
                    <p className={MUTED}>Targets: {card.targets.join(', ')}</p>
                  )}
                  {card.totalCents === undefined ? null : (
                    <p className="tabular-nums">
                      {card.centsPerAcre === undefined
                        ? ''
                        : `${money(card.centsPerAcre)}/ac`}
                      {card.acres === undefined ? '' : ` x ${card.acres} ac`}
                      {card.centsPerAcre === undefined &&
                      card.acres === undefined
                        ? `Total ${money(card.totalCents)}`
                        : ` = ${money(card.totalCents)}`}
                    </p>
                  )}
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-2">
            <div className="flex flex-wrap items-baseline gap-2">
              <h2 className="font-medium">Wildlife controls</h2>
              <Badge variant="secondary">{wildlife.text}</Badge>
            </div>
            {wildlife.rows.length === 0 ? (
              <p className={`text-sm ${MUTED}`}>
                No wildlife control records reported.
              </p>
            ) : (
              <ul className="space-y-0.5 text-xs">
                {wildlife.rows.map((row) => (
                  <li
                    key={row.id}
                    className="flex flex-wrap items-baseline gap-2"
                  >
                    <span className="font-mono">{row.id}</span>
                    <span>{titleCase(row.control)}</span>
                    {row.efficacy === undefined ? null : (
                      <span className={MUTED}>
                        efficacy {formatValue('efficacy', row.efficacy)}
                      </span>
                    )}
                    {row.daysLeft === undefined ? null : (
                      <span className={MUTED}>{row.daysLeft} days left</span>
                    )}
                    {row.habituated === true ? (
                      <Badge variant="destructive">habituated</Badge>
                    ) : null}
                    {row.damageCents === undefined ? null : (
                      <span className="ml-auto tabular-nums">
                        {money(row.damageCents)} damage
                      </span>
                    )}
                    {row.damageShare === undefined ? null : (
                      <span className="tabular-nums">
                        {formatValue('damageShare', row.damageShare)}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="space-y-2">
          <h2 className="font-medium">Pest groups</h2>
          <div className="grid gap-2 sm:grid-cols-2">
            {PEST_GROUP_KINDS.map((kind) => {
              const group = groups.find((entry) => entry.kind === kind);
              return (
                <section
                  key={kind}
                  aria-label={titleCase(kind)}
                  className="rounded border px-2 py-1.5"
                >
                  <h3 className={LABEL}>{titleCase(kind)}</h3>
                  {group === undefined ? (
                    <p className={`text-xs ${MUTED}`}>
                      No {kind} records reported.
                    </p>
                  ) : (
                    <ul className="space-y-0.5 text-xs">
                      {group.records.slice(0, 8).map((entry) => (
                        <li
                          key={`${kind}:${entry.id}`}
                          className="flex flex-wrap items-baseline gap-2"
                        >
                          <span className="font-mono">{entry.id}</span>
                          {entry.label === undefined ? null : (
                            <span className={MUTED}>{entry.label}</span>
                          )}
                        </li>
                      ))}
                      {group.records.length > 8 ? (
                        <li className={MUTED}>
                          +{group.records.length - 8} more
                        </li>
                      ) : null}
                    </ul>
                  )}
                </section>
              );
            })}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="space-y-2">
          <div className="flex flex-wrap items-baseline gap-2">
            <h2 className="font-medium">Resistance history</h2>
            {history.length === 0 ? null : (
              <Badge variant="secondary">
                {history.length} target{history.length === 1 ? '' : 's'}
              </Badge>
            )}
          </div>
          <ResistanceHistory entries={history} />
        </CardContent>
      </Card>

      <Card>
        <CardContent className="flex flex-wrap gap-1.5">
          <h2 className="w-full font-medium">Quick actions</h2>
          {quickActions.map((action) => (
            <Button
              key={action.id}
              size="sm"
              variant="outline"
              disabled={!action.available}
              title={action.reason ?? action.description}
              onClick={() =>
                onOpenAction(action.id, prefillFor(action, selected))
              }
            >
              {action.label}
            </Button>
          ))}
          {quickActions.length === 0 ? (
            <p className={`text-sm ${MUTED}`}>
              No pest or scouting actions are available right now.
            </p>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}

function ThresholdMeter({ status }: { status: ThresholdStatus }) {
  if (status.pressure === undefined && status.threshold === undefined) {
    return (
      <p className={`text-xs ${MUTED}`}>No pressure or threshold reported.</p>
    );
  }
  const max = Math.max(status.pressure ?? 0, status.threshold ?? 0, 1);
  const fill =
    status.pressure === undefined
      ? 0
      : Math.min(100, (status.pressure / max) * 100);
  const notch =
    status.threshold === undefined
      ? undefined
      : Math.min(100, (status.threshold / max) * 100);
  const tone =
    status.status === 'above'
      ? 'bg-destructive'
      : status.status === 'near'
        ? 'bg-warning'
        : status.status === 'below'
          ? 'bg-success'
          : 'bg-muted-foreground';
  const text = `${status.pressure ?? '–'} / ${status.threshold ?? '–'}`;
  return (
    <div>
      <div className="flex items-baseline justify-between text-[11px]">
        <span className={MUTED}>Pressure / threshold</span>
        <span className="tabular-nums">{text}</span>
      </div>
      <div
        role="progressbar"
        aria-label="Pest pressure against threshold"
        aria-valuemin={0}
        aria-valuemax={max}
        {...(status.pressure === undefined
          ? {}
          : { 'aria-valuenow': status.pressure })}
        aria-valuetext={`${text} - ${status.status}`}
        className="relative mt-0.5 h-1.5 overflow-hidden rounded bg-muted"
      >
        <div className={`h-full ${tone}`} style={{ width: `${fill}%` }} />
        {notch === undefined ? null : (
          <span
            aria-hidden="true"
            className="absolute top-0 h-full w-0.5 bg-foreground"
            style={{ left: `${notch}%` }}
          />
        )}
      </div>
      <p className={`mt-0.5 text-[11px] ${MUTED}`}>{status.text}</p>
    </div>
  );
}

const RISK_BADGE: Record<ResistanceBand, 'low' | 'medium' | 'high'> = {
  low: 'low',
  watch: 'medium',
  high: 'high',
};

const RISK_FILL: Record<ResistanceBand, string> = {
  low: 'bg-success',
  watch: 'bg-warning',
  high: 'bg-destructive',
};

function ModeMeter({ entry }: { entry: ResistanceHistoryEntry }) {
  const filled = Math.min(entry.distinctModes, 4);
  return (
    <div>
      <div className="flex items-baseline justify-between text-[11px]">
        <span className={MUTED}>Distinct modes</span>
        <span className="tabular-nums">
          {entry.distinctModes}
          {entry.distinctModes > 4 ? ' (meter caps at 4)' : ''}
        </span>
      </div>
      <meter
        className="sr-only"
        aria-label={`Distinct treatment modes for ${entry.target}`}
        aria-valuetext={`${entry.distinctModes} distinct modes`}
        min={0}
        max={4}
        value={filled}
      />
      <div aria-hidden="true" className="mt-0.5 flex gap-0.5">
        {[0, 1, 2, 3].map((index) => (
          <span
            key={index}
            className={`h-1.5 flex-1 rounded-sm ${
              index < filled ? RISK_FILL[entry.risk] : 'bg-muted'
            }`}
          />
        ))}
      </div>
    </div>
  );
}

function ResistanceHistory({
  entries,
}: {
  entries: readonly ResistanceHistoryEntry[];
}) {
  if (entries.length === 0) {
    return (
      <p className={`text-sm ${MUTED}`}>
        No spray or treatment records reported, so there is no resistance
        history yet.
      </p>
    );
  }
  return (
    <div className="space-y-2">
      {entries.map((entry) => (
        <section
          key={entry.target}
          aria-label={`Resistance history for ${entry.target}`}
          className="rounded border px-2 py-1.5"
        >
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-xs font-medium">{entry.target}</h3>
            <RiskBadge level={RISK_BADGE[entry.risk]} />
            <span className={`ml-auto text-[11px] ${MUTED}`}>{entry.note}</span>
          </div>
          <div className="mt-1 overflow-auto">
            <table className="w-full text-xs tabular-nums">
              <caption className="sr-only">
                Treatment modes used against {entry.target}
              </caption>
              <thead>
                <tr className="border-b text-left text-muted-foreground">
                  <th scope="col" className="py-0.5 font-medium">
                    Mode
                  </th>
                  <th scope="col" className="py-0.5 text-right font-medium">
                    Uses
                  </th>
                  <th scope="col" className="py-0.5 text-right font-medium">
                    Last day
                  </th>
                </tr>
              </thead>
              <tbody>
                {entry.modes.map((mode) => (
                  <tr key={mode.mode} className="border-b border-border/50">
                    <th scope="row" className="py-0.5 text-left font-normal">
                      {mode.mode}
                    </th>
                    <td className="py-0.5 text-right">{mode.count}</td>
                    <td className="py-0.5 text-right">
                      {mode.lastDay === undefined ? (
                        <span className={MUTED}>not reported</span>
                      ) : (
                        mode.lastDay
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-1.5 space-y-1">
            <ModeMeter entry={entry} />
            <p className={`text-[11px] ${MUTED}`}>{resistanceAdvice(entry)}</p>
          </div>
        </section>
      ))}
    </div>
  );
}

function ResistanceSegments({ risk }: { risk: ResistanceRisk | undefined }) {
  if (risk === undefined) {
    return <p className={`text-xs ${MUTED}`}>No treatment modes reported.</p>;
  }
  return (
    <div>
      <div className="flex items-baseline justify-between text-[11px]">
        <span className={MUTED}>Resistance modes</span>
        <span className="tabular-nums">{risk.count}</span>
      </div>
      <div className="mt-0.5 flex gap-0.5" aria-hidden="true">
        {risk.modes.map((mode) => (
          <span
            key={mode}
            title={mode}
            className={`h-1.5 flex-1 rounded-sm ${
              risk.warn ? 'bg-destructive' : 'bg-success'
            }`}
          />
        ))}
      </div>
      <p className={`mt-0.5 text-[11px] ${MUTED}`}>{risk.text}</p>
    </div>
  );
}

function StageWindowStrip({
  entries,
  plantBack,
}: {
  entries: readonly Fact[];
  plantBack: PlantBackWindow | undefined;
}) {
  if (entries.length === 0 && plantBack === undefined) {
    return (
      <p className={`text-xs ${MUTED}`}>No stage window or PHI reported.</p>
    );
  }
  return (
    <div className="flex flex-wrap gap-1 text-[11px]">
      {entries.map((entry) => (
        <span
          key={entry.label}
          className="rounded bg-muted px-1.5 py-0.5 font-mono"
        >
          {titleCase(entry.label)} {formatValue(entry.label, entry.value)}
        </span>
      ))}
      {plantBack === undefined ? null : (
        <span className="rounded bg-muted px-1.5 py-0.5 font-mono">
          Plant-back {plantBack.fieldId} day {plantBack.safeDay}
        </span>
      )}
    </div>
  );
}
