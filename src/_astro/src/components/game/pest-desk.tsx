import { useState } from 'react';
import type { EntityRecordView } from '@/api/types.ts';
import { Clock, ModeBadge, RiskBadge } from '@/components/common/game-ui';
import { WorkspaceTabs } from '@/components/common/workspace-tabs';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { asRecord } from '@/game/format.ts';
import { fieldEntityLabel } from '@/game/entity-label';
import { GLOSSARY } from '@/game/glossary';
import {
  fieldIdOf,
  harvestLots,
  lossFactors,
} from '@/game/harvest-attribution';
import {
  beneficialCatalogue,
  beneficialComparison,
  beneficialPlanner,
  beneficialRelease,
  efficacyHonesty,
  PEST_GROUP_KINDS,
  type PlantBackGate,
  pestIdLabel,
  type ProtectionOption,
  pestGroups,
  plantBackGate,
  protectionCompare,
  protectionLabelCatalog,
  protectionReadouts,
  type ResistanceBand,
  type ResistanceHistoryEntry,
  type ResistanceProgram,
  type ResistanceRisk,
  resistanceAdvice,
  resistanceHistory,
  resistancePrograms,
  resistanceRisk,
  type ThresholdStatus,
  thresholdStatus,
  weedScreens,
  weedStageStep,
  wildlifeBreakEvenCentsPerAcre,
  wildlifeCatalogue,
  wildlifeControls,
  wildlifeFieldChips,
  wildlifeSpeciesCards,
} from '@/game/pest-plan';
import { liveMetricsFor, type RecordMetric } from '@/game/record-context';
import { explainCode } from '@/game/language.ts';
import { money, titleCase } from '@/lib/format';
import type { DeskProps } from './desk-types';
import { FieldConditionCard } from './field-stand-card';
import { PestTriageWizard } from './pest-triage-wizard';

// @lat: [[web-client#Web client#Components#Pest desk]]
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
  const [wildlifeFieldChoice, setWildlifeFieldChoice] = useState('');
  const [releaseFieldChoice, setReleaseFieldChoice] = useState('');

  const pestRecords = context.records.filter((record) =>
    PEST_KIND.test(record.kind),
  );
  const groups = pestGroups(context.records);
  const releases = beneficialRelease(context.records);
  const pestNames = new Map(
    (context.desks?.pest?.fieldPests ?? []).flatMap((row) =>
      row.profiles.map((profile) => [profile.profileId, profile.name] as const),
    ),
  );
  const releaseCatalogue = beneficialCatalogue(context.desks?.beneficials);
  const releasePlanner = beneficialPlanner(releaseCatalogue, releases);
  const releaseComparison = beneficialComparison(releasePlanner);
  // Pest ids the player has actually scouted. The release catalogue is
  // withheld to one species until two pests have been seen, so the framing
  // never shows every species at once.
  const seenPestIds = new Set<string>(
    pestRecords.flatMap((record) =>
      Object.entries(record.fields ?? {}).flatMap(([key, value]) =>
        typeof value === 'string' && /pest|profile|target|species/i.test(key)
          ? [value]
          : [],
      ),
    ),
  );
  const releaseReady = seenPestIds.size >= 2;
  const matchedReleaseRows = releasePlanner.filter((row) =>
    row.targetPestIds.some((target) => seenPestIds.has(target)),
  );
  const shownReleaseRows = releaseReady
    ? releasePlanner
    : matchedReleaseRows.length === 0
      ? releasePlanner.slice(0, 1)
      : matchedReleaseRows;
  const lowestReleaseEfficacy =
    shownReleaseRows.length === 0
      ? undefined
      : Math.min(...shownReleaseRows.map((row) => row.efficacy));
  const releaseProgress = new Map(
    (context.desks?.beneficials?.releases ?? []).map(
      (release) => [release.id, release] as const,
    ),
  );
  const releaseCap =
    releaseCatalogue.maxActivePerField ??
    releases.reduce<number | undefined>(
      (found, card) =>
        card.cap === undefined ? found : Math.max(found ?? 0, card.cap),
      undefined,
    );
  const releaseAction = actions.find((action) =>
    /release_beneficial/i.test(action.toolName),
  );
  const releaseFieldKey = releaseAction?.propertyKeys.find((key) =>
    /^field(_id|Id)?$/i.test(key),
  );
  const releaseBeneficialKey = releaseAction?.propertyKeys.find((key) =>
    /beneficial/i.test(key),
  );
  const releaseFieldIds = [
    ...new Set(
      context.fields.flatMap((field) => {
        const id = fieldIdOf(field);
        return id === undefined ? [] : [id];
      }),
    ),
  ];
  const releaseField =
    releaseFieldChoice !== '' && releaseFieldIds.includes(releaseFieldChoice)
      ? releaseFieldChoice
      : releaseFieldIds[0];
  const releaseFieldEligibility = (() => {
    const map = new Map<string, { eligible: boolean; reason?: string }>();
    if (releaseField === undefined) return map;
    const raw = context.fields.find(
      (field) => fieldIdOf(field) === releaseField,
    );
    const observation = asRecord(raw);
    const rows = Array.isArray(observation['beneficialEligibility'])
      ? observation['beneficialEligibility']
      : [];
    for (const entry of rows) {
      const record = asRecord(entry);
      const id = record['beneficialId'];
      if (typeof id !== 'string') continue;
      map.set(id, {
        eligible: record['eligible'] === true,
        ...(typeof record['reason'] === 'string'
          ? { reason: record['reason'] }
          : {}),
      });
    }
    return map;
  })();
  const wildlife = wildlifeControls(context.records, context.fields);
  const wildlifeCat = wildlifeCatalogue(context.desks?.ecology?.wildlife);
  const wildlifeCards = wildlifeSpeciesCards(
    wildlifeCat,
    context.records,
    context.session.day,
    context.fields,
  );
  const wildlifeChips = wildlifeFieldChips(context.fields);
  const scoutedFieldId =
    wildlifeFieldChoice !== '' &&
    wildlifeChips.some((chip) => chip.fieldId === wildlifeFieldChoice)
      ? wildlifeFieldChoice
      : wildlifeChips[0]?.fieldId;
  // Every field owns a scouting row: an unscouted field is labelled, never
  // silently absent.
  const unscoutedFieldIds = releaseFieldIds.filter(
    (fieldId) => !wildlifeChips.some((chip) => chip.fieldId === fieldId),
  );
  // With no scouted field there is nothing to target, so install is stale too.
  const allWildlifeStale =
    wildlifeChips.length === 0 ||
    wildlifeChips.every((chip) => chip.stale);
  const installAction = actions.find(
    (action) => action.toolName === 'install_wildlife_control',
  );
  const installArgs = (controlId: string): Record<string, unknown> => {
    if (installAction === undefined) return {};
    const args: Record<string, unknown> = {};
    for (const key of ['control_id', 'controlId']) {
      if (installAction.propertyKeys.includes(key)) args[key] = controlId;
    }
    for (const key of ['field_id', 'fieldId']) {
      if (
        scoutedFieldId !== undefined &&
        installAction.propertyKeys.includes(key)
      ) {
        args[key] = scoutedFieldId;
      }
    }
    return args;
  };
  const history = resistanceHistory(context.records);
  const programs = resistancePrograms(context.fields);
  const labelCatalog = protectionLabelCatalog(context.desks?.pest);
  const plantBack = plantBackGate(
    asRecord(asRecord(context.observation)['v6'])['labelGateInputs'],
  );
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

  const certifiedApplicators = (context.workers ?? []).filter(
    (worker) =>
      worker.injured !== true &&
      worker.ill !== true &&
      ((worker.certifications ?? []).includes('sprayer_applicator') ||
        worker.certificationExempt === true),
  ).map((worker) => worker.name ?? worker.workerId ?? 'worker');
  const pestTerms = [
    'economic-threshold',
    'beneficial',
    'habituation',
    'phi',
    'rei',
    'mode-of-action',
    'drift',
  ]
    .map((id) => GLOSSARY.find((term) => term.id === id))
    .filter((term): term is (typeof GLOSSARY)[number] => term !== undefined);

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
        {certifiedApplicators.length === 0 ? (
          <Badge variant="destructive">No certified spray applicator</Badge>
        ) : (
          <Badge variant="outline">
            Spray applicator: {certifiedApplicators.join(', ')}
          </Badge>
        )}
        <Button
          size="sm"
          variant={triageOpen ? 'default' : 'outline'}
          aria-pressed={triageOpen}
          onClick={() => setTriageOpen((open) => !open)}
        >
          {triageOpen ? 'Hide triage' : 'Guided triage'}
        </Button>
      </div>

      {pestTerms.length === 0 ? null : (
        <p className="flex flex-wrap items-baseline gap-1.5 text-[10px] text-muted-foreground">
          <span className="uppercase tracking-wide">Glossary</span>
          {pestTerms.map((term) => (
            <span
              key={term.id}
              className="rounded bg-muted px-1.5 py-0.5"
              title={term.definition}
            >
              {term.term}
            </span>
          ))}
        </p>
      )}

      {triageOpen ? (
        <PestTriageWizard
          context={context}
          actions={actions}
          onOpenAction={onOpenAction}
          onClose={() => setTriageOpen(false)}
        />
      ) : null}

      <CropProtectionDrawer
        context={context}
        actions={actions}
        onOpenAction={onOpenAction}
        plantBack={plantBack}
      />

      <ProtectionLabelCatalogPanel
        catalog={labelCatalog}
        products={context.products}
      />

      <WeedScreen context={context} />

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
                            {record.label === undefined ? null : (
                              <span className="font-medium">
                                {record.label}
                              </span>
                            )}
                            <span
                              className={`text-[10px] ${MUTED}`}
                              title={record.id}
                            >
                              {titleCase(record.kind)}
                            </span>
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
                  {selected.label === undefined ? null : (
                    <span className="text-sm font-medium">
                      {selected.label}
                    </span>
                  )}
                  <span
                    className="font-mono text-[11px] text-muted-foreground"
                    title={selected.id}
                  >
                    {selected.id}
                  </span>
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
                  <ThresholdMeter
                    status={threshold}
                    identity={selected.label ?? titleCase(selected.kind)}
                  />
                  <ResistanceSegments risk={resistance} />
                  <StageWindowStrip entries={windowFacts} />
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
                                  <td className="py-0.5">
                                    {lot.fieldId === undefined ? (
                                      <span className={MUTED}>
                                        not reported
                                      </span>
                                    ) : (
                                      fieldEntityLabel({
                                        fieldId: lot.fieldId,
                                      })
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
                              <span className={MUTED} title={factor.id}>
                                {' '}
                                · {pestIdLabel(factor.id)}
                              </span>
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
                    <span>{fieldEntityLabel({ fieldId: row.fieldId })}</span>
                    {row.cropId === undefined ? null : (
                      <Badge variant="secondary">{titleCase(row.cropId)}</Badge>
                    )}
                    <span className={`text-[10px] ${MUTED}`}>
                      {row.lastScoutedDay === undefined
                        ? 'not scouted'
                        : `scouted day ${row.lastScoutedDay}${
                            row.lastScoutedYearIndex === undefined
                              ? ''
                              : ` of year ${row.lastScoutedYearIndex + 1}`
                          }`}
                    </span>
                    {row.predictedFloweringDay === undefined ? null : (
                      <span className={`text-[10px] ${MUTED}`}>
                        predicted flowering day {row.predictedFloweringDay}
                      </span>
                    )}
                  </div>
                  <ul className="mt-1 flex flex-wrap gap-1">
                    {row.profiles.map((profile) => (
                      <li
                        key={profile.profileId}
                        className="rounded bg-muted px-1.5 py-0.5"
                        title={`${profile.kind} · action threshold ${Math.round(
                          profile.actionThreshold * 100,
                        )}% (advisory) · up to ${Math.round(
                          profile.maxYieldLossPct * 100,
                        )}% yield loss (estimate band)`}
                      >
                        <span>{profile.name}</span>
                        {profile.present === true ? (
                          <Badge variant="secondary" className="ml-1">
                            present
                          </Badge>
                        ) : null}
                        {profile.provisional ? (
                          <span className={`ml-1 ${MUTED}`}>provisional</span>
                        ) : null}
                        <span className={`ml-1 text-[10px] ${MUTED}`}>
                          threshold {Math.round(profile.actionThreshold * 100)}%
                          · up to{' '}
                          {Math.round(profile.maxYieldLossPct * 100)}% loss
                          {profile.treatmentCostCentsPerAcre === undefined
                            ? ''
                            : ` · treatment ${money(profile.treatmentCostCentsPerAcre)}/ac`}
                          {profile.treatmentEfficacy === undefined
                            ? ''
                            : ` · ${Math.round(profile.treatmentEfficacy * 100)}% efficacy`}
                          {profile.susceptibleStages === undefined ||
                          profile.susceptibleStages.length === 0
                            ? ''
                            : ` · stages ${profile.susceptibleStages.join(', ')}`}
                          {profile.degreeDayThreshold === undefined
                            ? ''
                            : ` · ${profile.degreeDayThreshold} °C·d`}
                          {profile.leafWetnessThresholdHours === undefined
                            ? ''
                            : ` · ${profile.leafWetnessThresholdHours} h leaf wetness`}
                        </span>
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
            <div className="flex flex-wrap items-baseline gap-2">
              <h2 className="font-medium">Beneficial releases</h2>
              {releaseCap === undefined ? null : (
                <Badge
                  variant={
                    releases.length >= releaseCap ? 'destructive' : 'outline'
                  }
                >
                  {releases.length} of {releaseCap} releases
                </Badge>
              )}
            </div>
            {releases.length === 0 ? (
              <p className={`text-sm ${MUTED}`}>
                No beneficial release records reported.
              </p>
            ) : (
              releases.map((card) => {
                const cardProfile = releaseCatalogue.profiles.find(
                  (profile) =>
                    profile.id === card.beneficialId ||
                    card.targets.some(
                      (target) =>
                        target.toLowerCase() === profile.id.toLowerCase() ||
                        target.toLowerCase() === profile.name.toLowerCase(),
                    ),
                );
                return (
                  <div
                    key={card.id}
                    className="rounded border px-2 py-1.5 text-xs"
                  >
                    <div className="flex flex-wrap items-baseline gap-2">
                      {cardProfile === undefined ? null : (
                        <span className="font-medium">{cardProfile.name}</span>
                      )}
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
                      {(() => {
                        const progress = releaseProgress.get(card.id);
                        if (progress === undefined) {
                          return (
                            <span className={`text-[10px] ${MUTED}`}>
                              persistence not published
                            </span>
                          );
                        }
                        const suppression = Math.max(
                          0,
                          Math.min(
                            100,
                            Math.round((1 - progress.suppression) * 100),
                          ),
                        );
                        return (
                          <span className={`text-[10px] ${MUTED}`}>
                            {progress.daysRemaining} d remaining · suppression{' '}
                            {suppression}%
                            {progress.consumedLotId === undefined
                              ? ''
                              : ` · consumed lot ${progress.consumedLotId}`}
                          </span>
                        );
                      })()}
                      <span
                        className={`ml-auto font-mono text-[10px] ${MUTED}`}
                        title={card.id}
                      >
                        release
                      </span>
                    </div>
                    {card.targets.length === 0 ? null : (
                      <p className={MUTED}>
                        Targets:{' '}
                        {card.targets
                          .map((target) => pestNames.get(target) ?? titleCase(target))
                          .join(', ')}
                      </p>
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
                );
              })
            )}
            {(() => {
              const expiring = releases.filter(
                (card) =>
                  card.expiresDay !== undefined &&
                  card.expiresDay >= context.session.day &&
                  card.expiresDay - context.session.day <= 7,
              );
              if (expiring.length === 0) return null;
              return (
                <p className="text-xs text-warning">
                  Expiring within 7 days:{' '}
                  {expiring
                    .map(
                      (card) =>
                        `${pestIdLabel(card.id)} day ${card.expiresDay}`,
                    )
                    .join(', ')}
                  . Re-release only while the pest is still present.
                </p>
              );
            })()}
            {releasePlanner.length === 0 ? null : (
              <div className="space-y-1 border-t pt-2">
                <div className="flex flex-wrap items-baseline gap-2">
                  <h3 className={LABEL}>Plan a release</h3>
                  {releaseCatalogue.maxActivePerField === undefined ? null : (
                    <Badge
                      variant={
                        releases.length >= releaseCatalogue.maxActivePerField
                          ? 'destructive'
                          : 'outline'
                      }
                    >
                      {releases.length} of {releaseCatalogue.maxActivePerField}{' '}
                      active
                    </Badge>
                  )}
                  {releaseAction === undefined ||
                  releaseFieldIds.length === 0 ? null : (
                    <label className="ml-auto flex items-center gap-1 text-xs">
                      Field
                      <select
                        className="rounded border bg-background px-2 py-1"
                        value={releaseField ?? ''}
                        onChange={(event) =>
                          setReleaseFieldChoice(event.target.value)
                        }
                      >
                        {releaseFieldIds.map((fieldId) => (
                          <option key={fieldId} value={fieldId}>
                            {fieldEntityLabel({ fieldId })}
                          </option>
                        ))}
                      </select>
                    </label>
                  )}
                </div>
                {releasePlanner.length === 0 ? null : (
                  <p className={`text-[10px] ${MUTED}`}>
                    {releaseReady
                      ? 'Both pest targets have been seen; every beneficial is listed.'
                      : seenPestIds.size === 0
                        ? 'Showing one starter species. More appear once you scout a pest.'
                        : `Showing species for the ${seenPestIds.size} pest target${seenPestIds.size === 1 ? '' : 's'} scouted so far. More appear once a second pest is seen.`}
                  </p>
                )}
                {shownReleaseRows.map((row) => (
                  <div
                    key={row.id}
                    className="space-y-1 rounded border px-2 py-1.5 text-xs"
                  >
                    <div className="flex flex-wrap items-baseline gap-1.5">
                      <span className="font-medium">{row.name}</span>
                      {shownReleaseRows.length > 1 &&
                      lowestReleaseEfficacy !== undefined &&
                      row.efficacy === lowestReleaseEfficacy ? (
                        <Badge variant="outline">lowest band</Badge>
                      ) : null}
                      <span className={MUTED}>
                        {Math.round(row.efficacy * 100)}% efficacy ·{' '}
                        {money(row.costCentsPerAcre)}/ac · {row.persistenceDays}{' '}
                        d
                      </span>
                      {row.cap === undefined ? null : (
                        <Badge
                          variant={row.capReached ? 'destructive' : 'outline'}
                        >
                          {row.activeReleases} of {row.cap}
                        </Badge>
                      )}
                    </div>
                    <ul className="flex flex-wrap gap-1">
                      {row.targetPestIds.map((target) => {
                        const covered = row.coveredTargets.includes(target);
                        return (
                          <li
                            key={target}
                            className={`rounded px-1.5 py-0.5 ${
                              covered
                                ? 'bg-success/15'
                                : 'bg-muted text-muted-foreground'
                            }`}
                          >
                            {pestNames.get(target) ?? titleCase(target)}
                            {covered ? ' · released' : ''}
                          </li>
                        );
                      })}
                    </ul>
                    {row.capReached ? (
                      <p className="text-destructive">
                        Cap reached for this species on the farm: settle an
                        expired release before adding another.
                      </p>
                    ) : null}
                    {(() => {
                      const eligibility = releaseFieldEligibility.get(row.id);
                      if (
                        eligibility === undefined ||
                        eligibility.eligible
                      ) {
                        return null;
                      }
                      return (
                        <p className="text-destructive">
                          Not eligible on {releaseField}:{' '}
                          {explainCode(eligibility.reason)}
                        </p>
                      );
                    })()}
                    {releaseAction === undefined || releaseField === undefined ? null : (
                      <Button
                        size="sm"
                        variant="outline"
                        className="min-h-11"
                        disabled={
                          !releaseAction.available ||
                          row.capReached ||
                          releaseFieldEligibility.get(row.id)?.eligible ===
                            false
                        }
                        title={
                          row.capReached
                            ? 'Cap reached for this species.'
                            : releaseFieldEligibility.get(row.id)?.eligible ===
                                false
                              ? explainCode(
                                  releaseFieldEligibility.get(row.id)?.reason,
                                )
                              : (releaseAction.reason ??
                                releaseAction.description)
                        }
                        onClick={() =>
                          onOpenAction(releaseAction.id, {
                            ...(releaseFieldKey === undefined
                              ? {}
                              : { [releaseFieldKey]: releaseField }),
                            ...(releaseBeneficialKey === undefined
                              ? {}
                              : { [releaseBeneficialKey]: row.id }),
                          })
                        }
                      >
                        Release {row.name}
                      </Button>
                    )}
                  </div>
                ))}
                {releaseComparison === undefined ? null : (
                  <div className="space-y-1 border-t pt-2">
                    <h3 className={LABEL}>Compare two beneficials</h3>
                    <table className="w-full text-left text-[11px]">
                      <caption className="sr-only">
                        Efficacy, cost, persistence and targets for two
                        beneficials
                      </caption>
                      <thead>
                        <tr className={`border-b ${MUTED}`}>
                          <th scope="col" className="py-0.5 font-medium">
                            Species
                          </th>
                          <th scope="col" className="py-0.5 text-right font-medium">
                            Efficacy
                          </th>
                          <th scope="col" className="py-0.5 text-right font-medium">
                            Cost/ac
                          </th>
                          <th scope="col" className="py-0.5 text-right font-medium">
                            Lasts
                          </th>
                          <th scope="col" className="py-0.5 font-medium">
                            Targets
                          </th>
                        </tr>
                      </thead>
                      <tbody className="tabular-nums">
                        {[releaseComparison.left, releaseComparison.right].map(
                          (row) => (
                            <tr
                              key={row.id}
                              className="border-b border-border/50"
                            >
                              <th
                                scope="row"
                                className="py-0.5 text-left font-normal"
                              >
                                {row.name}
                              </th>
                              <td className="py-0.5 text-right">
                                {Math.round(row.efficacy * 100)}%
                              </td>
                              <td className="py-0.5 text-right">
                                {money(row.costCentsPerAcre)}
                              </td>
                              <td className="py-0.5 text-right">
                                {row.persistenceDays} d
                              </td>
                              <td className="py-0.5">
                                {row.targetPestIds.length === 0
                                  ? 'none published'
                                  : row.targetPestIds
                                      .map(
                                        (target) =>
                                          pestNames.get(target) ??
                                          titleCase(target),
                                      )
                                      .join(', ')}
                              </td>
                            </tr>
                          ),
                        )}
                      </tbody>
                    </table>
                    <p className={`text-[10px] ${MUTED}`}>
                      {releaseComparison.sharedTargets.length === 0
                        ? 'They share no target. '
                        : `Both suppress ${releaseComparison.sharedTargets.map((target) => pestNames.get(target) ?? titleCase(target)).join(', ')}. `}
                      {releaseComparison.note}
                    </p>
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-2">
            <div className="flex flex-wrap items-baseline gap-2">
              <h2 className="font-medium">Wildlife controls</h2>
              {wildlife.byField.length === 0 ? (
                <Badge variant="secondary">{wildlife.text}</Badge>
              ) : (
                wildlife.byField.map((entry) => (
                  <Badge key={entry.fieldId} variant="secondary">
                    {fieldEntityLabel({ fieldId: entry.fieldId })}:{' '}
                    {entry.text}
                  </Badge>
                ))
              )}
              {wildlifeCat.maxDamageShare === undefined ? null : (
                <Badge variant="outline">
                  Damage capped at{' '}
                  {Math.round(wildlifeCat.maxDamageShare * 100)}% of crop value
                </Badge>
              )}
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
            {wildlifeCards.length === 0 ? null : (
              <div className="space-y-2 border-t pt-2">
                <h3 className={LABEL}>Species cards</h3>
                {wildlifeChips.length === 0 ? null : (
                  <label className="flex flex-wrap items-center gap-2 text-xs">
                    Apply controls to
                    <select
                      className="rounded border bg-background px-2 py-1"
                      value={scoutedFieldId ?? ''}
                      onChange={(event) =>
                        setWildlifeFieldChoice(event.target.value)
                      }
                    >
                      {wildlifeChips.map((chip) => (
                        <option key={chip.fieldId} value={chip.fieldId}>
                          {fieldEntityLabel({ fieldId: chip.fieldId })}
                          {chip.stale ? ' · stale' : ''}
                          {chip.species === undefined
                            ? ''
                            : ` · ${chip.species.map((entry) => entry.name).join(', ')}`}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
                {(() => {
                  const chip = wildlifeChips.find(
                    (entry) => entry.fieldId === scoutedFieldId,
                  );
                  if (chip?.species === undefined || chip.species.length === 0) {
                    return null;
                  }
                  return (
                    <ul className="flex flex-wrap gap-1">
                      {chip.species.map((entry) => (
                        <li
                          key={`${chip.fieldId}:${entry.id}`}
                          className="rounded border px-1.5 py-0.5 text-[11px] tabular-nums"
                        >
                          <span className="font-medium">{entry.name}</span>
                          {entry.pressure === null
                            ? ' · not scouted'
                            : ` · ${Math.round(entry.pressure * 1000) / 10}% pressure`}
                          {entry.vulnerableToday ? '' : ' · off season'}
                        </li>
                      ))}
                    </ul>
                  );
                })()}
                {wildlifeCards.map((card) => (
                  <div
                    key={card.id}
                    className="space-y-1 rounded border px-2 py-1.5 text-xs"
                  >
                    <div className="flex flex-wrap items-baseline gap-1.5">
                      <span className="font-medium">{card.name}</span>
                      <Badge variant={card.inSeason ? 'secondary' : 'outline'}>
                        {card.inSeason ? 'In season' : 'Off season'}
                      </Badge>
                      {card.flockPhase === undefined ? null : (
                        <Badge variant="outline">
                          {titleCase(card.flockPhase)} flock
                        </Badge>
                      )}
                      <Badge
                        variant={card.capReached ? 'destructive' : 'outline'}
                      >
                        {card.installed.length}
                        {card.cap === undefined ? '' : ` of ${card.cap}`}{' '}
                        controls
                      </Badge>
                      {card.maxDamageShare === undefined ? null : (
                        <span className={MUTED}>
                          cap {Math.round(card.maxDamageShare * 100)}%
                        </span>
                      )}
                    </div>
                    <p className={MUTED}>{card.seasonSummary}</p>
                    <div
                      role="img"
                      aria-label={`Season wheel for ${card.name}: vulnerable day ${card.vulnerableFromDay}-${card.vulnerableToDay}, peak day ${card.peakDay}, today day ${context.session.day}`}
                      title={`Vulnerable day ${card.vulnerableFromDay}-${card.vulnerableToDay} · peak day ${card.peakDay} · today day ${context.session.day}`}
                      className="relative h-2 w-full overflow-hidden rounded bg-muted"
                    >
                      <span
                        className="absolute inset-y-0 bg-primary/25"
                        style={{
                          left: `${(card.vulnerableFromDay / 365) * 100}%`,
                          width: `${((card.vulnerableToDay - card.vulnerableFromDay) / 365) * 100}%`,
                        }}
                      />
                      <span
                        className="absolute inset-y-0 w-px bg-primary"
                        style={{
                          left: `${(context.session.day / 365) * 100}%`,
                        }}
                      />
                    </div>
                    <p>
                      Break-even pressure{' '}
                      <span className="tabular-nums">
                        {card.economicThreshold.toFixed(3)}
                      </span>{' '}
                      - below it, controls cost more than the damage they
                      prevent. Crops: {card.crops.join(', ')}.
                    </p>
                    <p className="tabular-nums">
                      {(() => {
                        const breakEven = wildlifeBreakEvenCentsPerAcre(
                          card.controls,
                        );
                        if (breakEven === undefined) {
                          return 'Treatment price not published for this species.';
                        }
                        const crop =
                          card.cropValueCentsPerAcre === undefined
                            ? ''
                            : ` on a ${money(card.cropValueCentsPerAcre)}/acre crop`;
                        return `At the line the damage avoided is about ${money(breakEven)}/acre - the price of the cheapest control${crop}.`;
                      })()}
                    </p>
                    <table className="w-full text-left">
                      <caption className="sr-only">
                        {card.name} control catalogue
                      </caption>
                      <thead>
                        <tr className="border-b text-muted-foreground">
                          <th scope="col" className="py-0.5 font-medium">
                            Control
                          </th>
                          <th scope="col" className="py-0.5 font-medium">
                            Cost
                          </th>
                          <th scope="col" className="py-0.5 font-medium">
                            Efficacy
                          </th>
                          <th scope="col" className="py-0.5 font-medium">
                            Lasts
                          </th>
                          <th scope="col" className="py-0.5 font-medium">
                            Action
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {card.controls.map((control) => {
                          const args = installArgs(control.id);
                          return (
                            <tr
                              key={control.id}
                              className="border-b border-border/50"
                            >
                              <th
                                scope="row"
                                className="py-0.5 text-left font-normal"
                              >
                                {control.name}
                              </th>
                              <td className="py-0.5 tabular-nums">
                                {money(control.costCentsPerAcre)}/ac
                              </td>
                              <td className="py-0.5 tabular-nums">
                                {Math.round(control.efficacy * 100)}%
                              </td>
                              <td className="py-0.5 tabular-nums">
                                {control.persistenceDays} d
                              </td>
                              <td className="py-0.5">
                                {installAction === undefined ? (
                                  <span className={MUTED}>
                                    No install action
                                  </span>
                                ) : (
                                  <>
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      className="min-h-11"
                                      disabled={
                                        !installAction.available ||
                                        allWildlifeStale ||
                                        card.capReached
                                      }
                                      title={
                                        allWildlifeStale
                                          ? 'Scout again: the last wildlife observation is stale.'
                                          : card.capReached
                                            ? 'Control cap reached on this field.'
                                            : (installAction.reason ??
                                              installAction.description)
                                      }
                                      onClick={() =>
                                        onOpenAction(installAction.id, args)
                                      }
                                    >
                                      Install
                                    </Button>
                                    {!installAction.available ||
                                    allWildlifeStale ||
                                    card.capReached ? (
                                      <p className={`mt-1 text-[10px] ${MUTED}`}>
                                        {allWildlifeStale
                                          ? wildlifeChips.length === 0
                                            ? 'Scout a field first.'
                                            : 'Scout again: the last observation is stale.'
                                          : card.capReached
                                            ? 'Control cap reached on this field.'
                                            : (installAction.reason ??
                                              'Not available right now.')}
                                      </p>
                                    ) : null}
                                  </>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                    {card.installed.length === 0 ? (
                      <p className={MUTED}>
                        No {card.name.toLowerCase()} control installed.
                      </p>
                    ) : (
                      <ul className="space-y-0.5">
                        {card.installed.map((row) => (
                          <li
                            key={row.id}
                            className="flex flex-wrap items-baseline gap-2"
                          >
                            <span className="font-mono">{row.id}</span>
                            <span>{titleCase(row.control)}</span>
                            <span className={MUTED}>
                              habituation:{' '}
                              {row.habituated === undefined
                                ? 'not reported'
                                : row.habituated
                                  ? 'ignored'
                                  : 'fresh'}
                            </span>
                            <Button
                              size="sm"
                              variant="outline"
                              className="min-h-11"
                              disabled
                              title="removal is not available yet"
                            >
                              Remove
                            </Button>
                            <span className={`text-[10px] ${MUTED}`}>
                              Removal is not available yet.
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                    <p className={`text-[10px] ${MUTED}`}>
                      Installed controls persist only their id and install day;
                      efficacy, days left and habituation stay "not reported"
                      until the projection carries them.
                    </p>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="space-y-2">
          <div className="flex flex-wrap items-baseline gap-2">
            <h2 className="font-medium">Wildlife scouting</h2>
            <Badge variant="secondary">{wildlifeChips.length} field(s)</Badge>
          </div>
          {wildlifeChips.length === 0 ? (
            <p className={`text-sm ${MUTED}`}>
              No wildlife observation on any field. Scout to start a season log.
            </p>
          ) : (
            <ul className="space-y-1 text-xs">
              {wildlifeChips.map((chip) => (
                <li
                  key={chip.fieldId}
                  className="flex flex-wrap items-baseline gap-2"
                >
                  <span>{fieldEntityLabel({ fieldId: chip.fieldId })}</span>
                  <span>
                    Pressure{' '}
                    <span className="tabular-nums">
                      {chip.pressure === null ? 'not published' : chip.pressure}
                    </span>
                  </span>
                  <Badge
                    variant={
                      chip.stale
                        ? 'destructive'
                        : chip.ageDays === null || chip.ageDays > 14
                          ? 'outline'
                          : 'secondary'
                    }
                    title="Confidence is derived from observation age; the age is the whole story."
                  >
                    {chip.stale
                      ? 'stale'
                      : chip.ageDays === null
                        ? 'age not published'
                        : chip.ageDays > 14
                          ? 'aging'
                          : 'fresh'}
                    {chip.ageDays === null ? '' : ` · ${chip.ageDays} d`}
                  </Badge>
                  {chip.confidencePct === null ? null : (
                    <span className={MUTED}>
                      confidence {chip.confidencePct}%
                    </span>
                  )}
                  {chip.birdDamagePct === undefined ? null : (
                    <span className={MUTED}>
                      bird damage {chip.birdDamagePct}%
                    </span>
                  )}
                </li>
              ))}
            </ul>
          )}
          {unscoutedFieldIds.length === 0 ? null : (
            <ul className="space-y-0.5 text-xs">
              {unscoutedFieldIds.map((fieldId) => (
                <li
                  key={fieldId}
                  className="flex flex-wrap items-baseline gap-2"
                >
                  <span>{fieldEntityLabel({ fieldId })}</span>
                  <Badge variant="outline">Not scouted</Badge>
                  <span className={MUTED}>
                    No wildlife observation yet - scout to start a season log.
                  </span>
                </li>
              ))}
            </ul>
          )}
          <p className={`text-[10px] ${MUTED}`}>
            Runs cluster along field margins and near root storage - scout both
            before installing controls.
          </p>
          {allWildlifeStale ? (
            <p className="text-xs text-destructive">
              Every scouted field is stale: install is disabled until you scout
              again.
            </p>
          ) : null}
        </CardContent>
      </Card>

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
                          <span>
                            {entry.label ?? titleCase(kind)}
                          </span>
                          <span className="font-mono text-[10px] text-muted-foreground">
                            {entry.id}
                          </span>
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
          <ResistancePrograms programs={programs} />
          <ResistanceHistory entries={history} />
        </CardContent>
      </Card>

      <Card>
        <CardContent className="space-y-1">
          <h2 className="font-medium">What is not simulated</h2>
          <ul className={`list-disc space-y-0.5 pl-4 text-xs ${MUTED}`}>
            <li>
              Pest yield-loss bands are advisory: they never settle a loss by
              themselves.
            </li>
            <li>
              Beneficial suppression applies only while a release is active; it
              is not a permanent fix.
            </li>
            <li>
              Pesticide drift is published as a buffer distance, not as a drawn
              plume.
            </li>
            <li>
              Wildlife damage is capped by the catalogue share of crop value,
              not simulated bird by bird.
            </li>
          </ul>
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

function WeedScreen({ context }: Pick<DeskProps, 'context'>) {
  const rows = weedScreens(context.fields, context.alerts, context.records);
  const stages = ['small', 'medium', 'large'] as const;
  return (
    <Card>
      <CardContent className="space-y-2">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-medium">Weed screen</h2>
          <p className={`text-xs ${MUTED}`}>
            Stage band, seedbank projection, carryover and resistance per field.
          </p>
        </div>
        {rows.length === 0 ? (
          <p className={`text-sm ${MUTED}`}>
            No weed pressure or carryover reported. Scout a field to start the
            record.
          </p>
        ) : (
          <div className="overflow-auto">
            <table className="w-full text-xs tabular-nums">
              <caption className="sr-only">
                Weed stage, seedbank, carryover and resistance by field
              </caption>
              <thead>
                <tr className="border-b text-left text-muted-foreground">
                  <th scope="col" className="py-0.5 font-medium">
                    Field
                  </th>
                  <th scope="col" className="py-0.5 font-medium">
                    Stage band
                  </th>
                  <th scope="col" className="py-0.5 text-right font-medium">
                    Pressure
                  </th>
                  <th scope="col" className="py-0.5 font-medium">
                    Seedbank (0-1)
                  </th>
                  <th scope="col" className="py-0.5 text-right font-medium">
                    Carryover (0-1)
                  </th>
                  <th scope="col" className="py-0.5 text-right font-medium">
                    Resistance
                  </th>
                  <th scope="col" className="py-0.5 text-right font-medium">
                    Passes
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => {
                  const step = weedStageStep(row.stage);
                  return (
                    <tr
                      key={row.fieldId}
                      className="border-b border-border/50 align-top"
                    >
                      <th
                        scope="row"
                        className="py-0.5 text-left font-normal"
                      >
                        {fieldEntityLabel({ fieldId: row.fieldId })}
                      </th>
                      <td className="py-0.5">
                        <span className="flex gap-0.5" aria-hidden="true">
                          {stages.map((stage, index) => (
                            <span
                              key={stage}
                              title={stage}
                              className={`h-1.5 w-4 rounded-sm ${
                                step !== undefined && index <= step
                                  ? index >= 2
                                    ? 'bg-destructive'
                                    : index === 1
                                      ? 'bg-warning'
                                      : 'bg-success'
                                  : 'bg-muted'
                              }`}
                            />
                          ))}
                        </span>
                        <span className="sr-only">
                          {row.stage ?? 'stage not reported'}
                        </span>
                        <span className={MUTED}>
                          {' '}
                          {row.stage ?? 'not reported'}
                        </span>
                      </td>
                      <td className="py-0.5 text-right">
                        {row.pressure === undefined
                          ? 'not reported'
                          : `${Math.round(row.pressure * 100)}%`}
                      </td>
                      <td className="py-0.5">
                        {row.persistedSeedbank === undefined ? (
                          <span className={MUTED}>
                            not published (only inside a weed alert)
                          </span>
                        ) : (
                          <span>
                            {row.persistedSeedbank.toFixed(2)} now
                            {row.projectedSeedbank === undefined
                              ? ''
                              : ` → ${row.projectedSeedbank.toFixed(2)} ${row.forecastLabel ?? 'projection'}`}
                          </span>
                        )}
                      </td>
                      <td className="py-0.5 text-right">
                        {row.carryover === undefined
                          ? 'not reported'
                          : row.carryover.toFixed(2)}
                      </td>
                      <td className="py-0.5 text-right">
                        {row.resistance === undefined
                          ? 'not reported'
                          : `${Math.round(row.resistance * 100)}%`}
                      </td>
                      <td className="py-0.5 text-right">{row.passes}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <p className={`mt-1 text-[10px] ${MUTED}`}>
              The seedbank projection is a one-season advisory forecast with its
              assumptions named; it is excluded from settlement. A raw seedbank
              is never reconstructed in the UI - it appears only when the engine
              publishes it inside a weed alert.
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

type ProtectionView = 'decide' | 'compare' | 'review';

const PROTECTION_VIEWS: readonly { id: ProtectionView; label: string }[] = [
  { id: 'decide', label: 'Decide' },
  { id: 'compare', label: 'Compare' },
  { id: 'review', label: 'Review' },
];

function resistanceBand(value: number): string {
  // 0.9 is the engine's spray gate (SPRAY_RESISTANCE_GATE), so it gets its own
  // band instead of hiding inside a UI-invented "Resistant" cut-off.
  if (value >= 0.9) return 'At the limit';
  if (value >= 0.75) return 'Resistant';
  if (value >= 0.5) return 'Reduced';
  if (value >= 0.2) return 'Watch';
  return 'Fresh';
}

function OptionCard({
  option,
  action,
  fieldId,
  onOpenAction,
  disabledReason,
  provisional = false,
}: {
  option: ProtectionOption;
  action: DeskProps['actions'][number] | undefined;
  fieldId: string;
  onOpenAction: DeskProps['onOpenAction'];
  disabledReason?: string;
  provisional?: boolean;
}) {
  const border =
    option.tone === 'danger'
      ? 'border-destructive/40'
      : option.tone === 'success'
        ? 'border-success/40'
        : 'border-border';
  const costUnsettled = provisional && option.id === 'spray';
  return (
    <div className={`space-y-1 rounded border p-2 text-xs ${border}`}>
      <div className="flex flex-wrap items-baseline gap-1.5">
        <span className="font-medium">{option.label}</span>
        {option.provisionalReason === undefined ? null : (
          <span className="text-[10px] text-destructive">
            {option.provisionalReason}
          </span>
        )}
        {costUnsettled ? (
          <span className={MUTED}>cost not settled · provisional</span>
        ) : option.costCents === undefined ? (
          <span className={MUTED}>no cost</span>
        ) : (
          <span className="tabular-nums">{money(option.costCents)}</span>
        )}
        {costUnsettled || option.costPerAcreCents === undefined ? null : (
          <span className={MUTED}>{money(option.costPerAcreCents)}/ac</span>
        )}
        {option.costCents === undefined ? null : (
          <span className={MUTED}>reference only - not charged</span>
        )}
        {option.efficacyPct === undefined ? null : (
          <Badge variant="outline">
            {Math.round(option.efficacyPct)}% efficacy · catalog
          </Badge>
        )}
      </div>
      <p className={`text-[10px] ${MUTED}`}>
        Authority: catalog profile
        {option.id === 'spray' ? ' · loss band is advisory' : ''}
      </p>
      <p className={MUTED}>{option.resistance}</p>
      <p>{option.note}</p>
      {action === undefined ? null : (
        <Button
          size="sm"
          variant="outline"
          disabled={!action.available || disabledReason !== undefined}
          title={disabledReason ?? action.reason ?? action.description}
          onClick={() =>
            onOpenAction(
              action.id,
              action.propertyKeys.includes('field_id')
                ? { field_id: fieldId }
                : {},
            )
          }
        >
          {option.id === 'wait' ? 'Re-scout' : option.label}
        </Button>
      )}
    </div>
  );
}

function CropProtectionDrawer({
  context,
  actions,
  onOpenAction,
  plantBack,
}: Pick<DeskProps, 'context' | 'actions' | 'onOpenAction'> & {
  plantBack: PlantBackGate;
}) {
  const [view, setView] = useState<ProtectionView>('decide');
  const [selectedKey, setSelectedKey] = useState<string | undefined>();
  const readouts = protectionReadouts(
    context.fields,
    context.desks?.pest?.fieldPests ?? [],
  );
  if (readouts.length === 0) {
    return (
      <Card>
        <CardContent className="space-y-2">
          <h2 className="font-medium">Crop protection</h2>
          <p className={`text-sm ${MUTED}`}>
            No standing crop has a pest profile yet. Plant a crop, then scout to
            start the pressure record.
          </p>
        </CardContent>
      </Card>
    );
  }
  const selected =
    readouts.find((row) => `${row.fieldId}:${row.profileId}` === selectedKey) ??
    readouts[0];
  if (selected === undefined) return null;
  const fieldPest = (context.desks?.pest?.fieldPests ?? []).find(
    (row) => row.fieldId === selected.fieldId,
  );
  const canopyConditions = {
    wetnessHours: fieldPest?.leafWetnessHours,
    thresholdHours: selected.leafWetnessThresholdHours,
    canopySusceptibility: fieldPest?.canopySusceptibility,
    infectionPressure: fieldPest?.infectionPressure,
  };
  const hasCanopyConditions =
    canopyConditions.wetnessHours !== undefined ||
    canopyConditions.canopySusceptibility !== undefined ||
    canopyConditions.infectionPressure !== undefined;
  const threshold = thresholdStatus({
    pressure: selected.pressure,
    actionThreshold: selected.actionThreshold,
  });
  const catalogue = beneficialCatalogue(context.desks?.beneficials);
  const releaseProfile = catalogue.profiles
    .filter((profile) => profile.targetPestIds.includes(selected.profileId))
    .sort((left, right) => right.efficacy - left.efficacy)[0];
  const options = protectionCompare({
    ...(selected.acres === undefined ? {} : { acres: selected.acres }),
    ...(selected.cropValueCentsPerAcre === undefined
      ? {}
      : { cropValueCentsPerAcre: selected.cropValueCentsPerAcre }),
    ...(selected.treatmentCostCentsPerAcre === undefined
      ? {}
      : { treatmentCostCentsPerAcre: selected.treatmentCostCentsPerAcre }),
    ...(selected.treatmentEfficacy === undefined
      ? {}
      : { treatmentEfficacy: selected.treatmentEfficacy }),
    maxYieldLossPct: selected.maxYieldLossPct,
    ...(selected.pressure === undefined ? {} : { pressure: selected.pressure }),
    ...(selected.resistance === undefined
      ? {}
      : { resistance: selected.resistance }),
    provisional: selected.provisional,
    ...(releaseProfile === undefined
      ? {}
      : {
          release: {
            name: releaseProfile.name ?? releaseProfile.id,
            efficacy: releaseProfile.efficacy,
            costCentsPerAcre: releaseProfile.costCentsPerAcre,
            persistenceDays: releaseProfile.persistenceDays,
          },
        }),
  });
  const sprayAction = actions.find(
    (action) =>
      /spray/i.test(`${action.toolName} ${action.label}`) &&
      action.propertyKeys.includes('field_id'),
  );
  const releaseAction = actions.find((action) =>
    /release_beneficial/i.test(action.toolName),
  );
  const reScoutAction = actions.find((action) =>
    /scout/i.test(`${action.toolName} ${action.label}`),
  );
  const actionFor = (option: ProtectionOption) =>
    option.id === 'spray'
      ? sprayAction
      : option.id === 'release'
        ? releaseAction
        : reScoutAction;
  const disabledReason = (option: ProtectionOption): string | undefined => {
    if (option.id !== 'spray') return undefined;
    if (selected.provisional) {
      return 'Provisional profile: the loss band is estimate/low and never settles. Treat only on a scout reading.';
    }
    if (selected.stageSusceptible === false) {
      return "The stand is outside this pest's susceptible stages.";
    }
    return undefined;
  };
  return (
    <Card>
      <CardContent className="space-y-2">
        <FieldConditionCard context={context} />
        <div className="flex flex-wrap items-center gap-1.5">
          <h2 className="font-medium">Crop protection</h2>
          <ModeBadge mode="guided" />
          <WorkspaceTabs
            className="ml-auto"
            label="Crop protection views"
            tabs={PROTECTION_VIEWS}
            active={view}
            onSelect={(id) => setView(id as ProtectionView)}
          />
        </div>

        <div className="flex flex-wrap gap-1">
          {readouts.slice(0, 10).map((row) => {
            const key = `${row.fieldId}:${row.profileId}`;
            return (
              <Button
                key={key}
                size="sm"
                variant={
                  key === `${selected.fieldId}:${selected.profileId}`
                    ? 'secondary'
                    : 'outline'
                }
                aria-pressed={
                  key === `${selected.fieldId}:${selected.profileId}`
                }
                onClick={() => setSelectedKey(key)}
              >
                {fieldEntityLabel({ fieldId: row.fieldId })} · {row.name}
              </Button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-baseline gap-2 text-xs">
          <span className="font-semibold">
            {fieldEntityLabel({ fieldId: selected.fieldId })}
          </span>
          {selected.cropId === undefined ? null : (
            <Badge variant="secondary">{titleCase(selected.cropId)}</Badge>
          )}
          {selected.acres === undefined ? null : (
            <span className={MUTED}>{selected.acres} ac</span>
          )}
          <span className="font-medium">{selected.name}</span>
          <Badge variant="outline">{selected.kind}</Badge>
          {selected.provisional ? (
            <Badge variant="destructive">provisional · no settlement</Badge>
          ) : null}
        </div>

        {selected.bloomSprayHiveRisk ? (
          <p
            role="alert"
            className="rounded border border-destructive/40 px-2 py-1 text-xs text-destructive"
          >
            Pre-spray warning: foraging hives are beside this field at bloom. Do
            not spray at bloom; release or wait instead.
          </p>
        ) : null}

        {!hasCanopyConditions ? null : (
          <div className="space-y-1 rounded border p-2 text-xs">
            <span className={MUTED}>Canopy conditions</span>
            {canopyConditions.wetnessHours === undefined ? null : (
              <div className="space-y-0.5">
                <div className="flex items-baseline justify-between text-[11px]">
                  <span className={MUTED}>Leaf wetness</span>
                  <span className="tabular-nums">
                    {Math.round(canopyConditions.wetnessHours * 10) / 10} h
                    {canopyConditions.thresholdHours === undefined
                      ? ''
                      : ` / ${canopyConditions.thresholdHours} h threshold`}
                  </span>
                </div>
                {canopyConditions.thresholdHours === undefined ? null : (
                  <progress
                    className="h-2 w-full"
                    max={Math.max(1, canopyConditions.thresholdHours)}
                    value={Math.min(
                      canopyConditions.wetnessHours,
                      canopyConditions.thresholdHours,
                    )}
                    aria-label="Leaf wetness hours against the profile threshold"
                  />
                )}
              </div>
            )}
            {canopyConditions.canopySusceptibility === undefined ? null : (
              <div className="space-y-0.5">
                <div className="flex items-baseline justify-between text-[11px]">
                  <span className={MUTED}>Canopy susceptibility</span>
                  <span className="tabular-nums">
                    {Math.round(canopyConditions.canopySusceptibility * 100)}%
                  </span>
                </div>
                <progress
                  className="h-2 w-full"
                  max={1}
                  value={canopyConditions.canopySusceptibility}
                  aria-label="Stage canopy susceptibility share"
                />
              </div>
            )}
            {canopyConditions.infectionPressure === undefined ? null : (
              <div className="space-y-0.5">
                <div className="flex items-baseline justify-between text-[11px]">
                  <span className={MUTED}>Infection pressure</span>
                  <span className="tabular-nums">
                    {Math.round(canopyConditions.infectionPressure * 100)}%
                  </span>
                </div>
                <progress
                  className="h-2 w-full"
                  max={1}
                  value={canopyConditions.infectionPressure}
                  aria-label="Disease infection pressure"
                />
              </div>
            )}
          </div>
        )}

        {view === 'decide' ? (
          <div className="space-y-2 rounded border p-2 text-xs">
            <ThresholdMeter status={threshold} identity={selected.name} />
            {selected.economicThreshold === undefined ? null : (
              <div className="flex items-baseline justify-between text-[11px]">
                <span className={MUTED}>
                  Economic threshold (break-even)
                </span>
                <span className="tabular-nums">
                  {Math.round(selected.economicThreshold * 1000) / 10}%
                </span>
              </div>
            )}
            <p className={MUTED}>
              Published action threshold {selected.actionThreshold} - an
              advisory trigger.
              {selected.economicThreshold === undefined
                ? " The scout's economic threshold is today's break-even from crop value, efficacy and cost, and is only in the scout result."
                : " The economic threshold is today's break-even from crop value, efficacy and cost."}
            </p>
            {selected.scoutingAgeDays === undefined ? null : (
              <p className={MUTED}>
                Scouting read{' '}
                {selected.scoutingAgeDays === 0
                  ? 'today'
                  : `${selected.scoutingAgeDays} day(s) ago`}
                .
              </p>
            )}
            {selected.protectantWindow === undefined ? (
              <p className={MUTED}>
                Protectant window: not published for this crop yet.
              </p>
            ) : (
              <div className="flex items-baseline justify-between text-[11px]">
                <span className={MUTED}>
                  Protectant window · day {selected.protectantWindow.windowStartDay}
                  –{selected.protectantWindow.deadlineDay}
                </span>
                <Badge
                  variant={
                    selected.protectantWindow.verdict === 'green'
                      ? 'secondary'
                      : selected.protectantWindow.verdict === 'amber'
                        ? 'outline'
                        : 'destructive'
                  }
                  className="text-[10px]"
                >
                  {selected.protectantWindow.status}
                  {selected.protectantWindow.status === 'upcoming'
                    ? ` in ${selected.protectantWindow.daysToOpen}d`
                    : selected.protectantWindow.status === 'open'
                      ? ` · ${selected.protectantWindow.daysRemaining}d left`
                      : ''}
                </Badge>
              </div>
            )}
            {selected.susceptibleStages === undefined ? (
              <p className={MUTED}>Susceptible stages not published.</p>
            ) : (
              <p>
                Vulnerable stages: {selected.susceptibleStages.join(', ')}
                {selected.stageSusceptible === undefined
                  ? ' · current stage not published'
                  : selected.stageSusceptible
                    ? ' · vulnerable now'
                    : ' · outside the vulnerable stage'}
                .
              </p>
            )}
            {selected.degreeDayThreshold === undefined ? (
              <p className={MUTED}>Degree-day threshold not published.</p>
            ) : (
              <DegreeDayBand
                threshold={selected.degreeDayThreshold}
                {...(selected.degreeDayShare === undefined
                  ? {}
                  : { share: selected.degreeDayShare })}
              />
            )}
            <p className={MUTED}>
              {selected.degreeDayThreshold === undefined
                ? ''
                : 'Degree days are an advisory forecast, not a loss estimate. '}
              {selected.leafWetnessThresholdHours === undefined
                ? ''
                : `Leaf-wetness threshold ${selected.leafWetnessThresholdHours} h/day`}
              {selected.leafWetnessThresholdHours === undefined
                ? ''
                : selected.leafWetnessHours === undefined
                  ? '; accumulated wetness hours are not published here.'
                  : `; accumulated wetness ${selected.leafWetnessHours} h.`}
            </p>
            {selected.pressure === undefined ? (
              <p className={MUTED}>
                No live pressure reading for this profile yet - scout the field
                to publish one.
              </p>
            ) : null}
          </div>
        ) : null}

        {view === 'compare' ? (
          <div className="space-y-2">
            <div className="grid gap-2 md:grid-cols-3">
              {options.map((option) => (
                <OptionCard
                  key={option.id}
                  option={option}
                  action={actionFor(option)}
                  fieldId={selected.fieldId}
                  onOpenAction={onOpenAction}
                  disabledReason={disabledReason(option)}
                  provisional={selected.provisional}
                />
              ))}
            </div>
            <p className="text-xs text-warning">
              {efficacyHonesty(selected.treatmentEfficacy)}
            </p>
            {selected.bloomSprayHiveRisk ? (
              <p className="text-xs text-destructive">
                Bloom spray hazard: foraging hives are beside this field. Do not
                spray at bloom; release or wait instead.
              </p>
            ) : null}
            {selected.provisional ? (
              <p className="text-xs text-destructive">
                Provisional profile: this loss band is estimate/low. No
                treatment here can imply a loss that will settle.
              </p>
            ) : null}
          </div>
        ) : null}

        {view === 'review' ? (
          <div className="space-y-2 rounded border p-2 text-xs">
            <div>
              <div className="flex items-baseline justify-between">
                <span className={MUTED}>Resistance · persisted factor</span>
                <span className="tabular-nums">
                  {selected.resistance === undefined
                    ? 'not reported'
                    : `${Math.round(selected.resistance * 100)}% · ${resistanceBand(selected.resistance)}`}
                </span>
              </div>
              <div aria-hidden="true" className="mt-0.5 flex gap-0.5">
                {[0, 1, 2, 3].map((index) => (
                  <span
                    key={index}
                    className={`h-1.5 flex-1 rounded-sm ${
                      selected.resistance !== undefined &&
                      index < Math.ceil(selected.resistance * 4)
                        ? selected.resistance >= 0.5
                          ? 'bg-destructive'
                          : 'bg-warning'
                        : 'bg-muted'
                    }`}
                  />
                ))}
              </div>
              <p className={MUTED}>
                {selected.lastSprayMode === undefined
                  ? 'No spray recorded on this field.'
                  : `Last spray mode ${selected.lastSprayMode}${selected.lastSprayDay === undefined ? '' : ` on day ${selected.lastSprayDay}`}.`}
              </p>
              {selected.nextSameModeFactor === undefined ? null : (
                <p className={MUTED}>
                  Next same-mode pass
                  {selected.nextSameModeBasis === undefined
                    ? ''
                    : ` (${selected.nextSameModeBasis})`}
                  :{' '}
                  {selected.lastModeResistance === undefined
                    ? ''
                    : `${Math.round(selected.lastModeResistance * 100)}% → `}
                  {Math.round(selected.nextSameModeFactor * 100)}% ·{' '}
                  {selected.sameModeStreak === undefined
                    ? ''
                    : `${selected.sameModeStreak} same-mode pass${selected.sameModeStreak === 1 ? '' : 'es'} so far`}
                </p>
              )}
              {selected.resistanceGate === undefined ? null : (
                <p
                  className={
                    selected.resistanceBlocked === true ||
                    selected.nextSameModeBlocked === true
                      ? 'text-destructive'
                      : MUTED
                  }
                >
                  Spray gate {Math.round(selected.resistanceGate * 100)}%:{' '}
                  {selected.resistanceBlocked === true
                    ? 'this field is already blocked from another same-mode pass.'
                    : selected.nextSameModeBlocked === true
                      ? 'the next same-mode pass would hit the gate.'
                      : 'the next same-mode pass stays under the gate.'}
                </p>
              )}
              {selected.distinctModes === undefined ? null : (
                <p className={MUTED}>
                  Distinct modes applied: {selected.distinctModes} (the
                  mode-rotation meter caps at 4).
                </p>
              )}
            </div>
            <div className={plantBack.open === false ? 'text-warning' : MUTED}>
              <Clock
                kind="plant-back"
                remaining={
                  plantBack.elapsedDays === undefined ||
                  plantBack.requiredDays === undefined
                    ? undefined
                    : Math.max(0, plantBack.requiredDays - plantBack.elapsedDays)
                }
                {...(plantBack.requiredDays === undefined
                  ? {}
                  : { interval: plantBack.requiredDays })}
                {...(plantBack.elapsedDays === undefined
                  ? { detail: plantBack.text }
                  : {})}
              />
            </div>
            <p className={MUTED}>
              Treated does not mean safe: the efficacy gap stays in the field,
              and the harvest attribution names causes rather than a final loss.
            </p>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}

function DegreeDayBand({
  threshold,
  share,
}: {
  threshold: number;
  share?: number;
}) {
  const pct =
    share === undefined ? undefined : Math.max(0, Math.round(share * 100));
  const over = pct !== undefined && pct >= 100;
  const scaleMax = pct === undefined ? 100 : Math.max(100, pct);
  const width = pct === undefined ? 0 : (Math.min(pct, scaleMax) / scaleMax) * 100;
  const marker = (100 / scaleMax) * 100;
  return (
    <div>
      <div className="flex items-baseline justify-between text-[11px]">
        <span className={MUTED}>Degree days · {threshold} to threshold</span>
        <span className="tabular-nums">
          {pct === undefined ? 'accrued not published' : `${pct}% accrued`}
        </span>
      </div>
      <div
        role="progressbar"
        aria-label="Degree days accrued against the threshold"
        aria-valuemin={0}
        aria-valuemax={scaleMax}
        {...(pct === undefined
          ? {}
          : { 'aria-valuenow': Math.min(pct, scaleMax) })}
        aria-valuetext={
          pct === undefined
            ? 'Accrued share not published'
            : `${pct}% of ${threshold} degree days${over ? ' - past threshold' : ''}`
        }
        className="relative mt-0.5 h-1.5 overflow-hidden rounded bg-muted"
      >
        <div
          className={`h-full ${over ? 'bg-destructive' : 'bg-warning'}`}
          style={{ width: `${width}%` }}
        />
        <span
          aria-hidden="true"
          className="absolute top-0 h-full w-0.5 bg-foreground"
          style={{ left: `${marker}%` }}
        />
      </div>
      <p className={`mt-0.5 text-[10px] ${MUTED}`}>
        Advisory forecast, not a loss estimate. Maturity day is not published.
      </p>
    </div>
  );
}

export function ThresholdMeter({
  status,
  identity,
}: {
  status: ThresholdStatus;
  /** What the reading is about, e.g. the pest profile name. */
  identity?: string;
}) {
  if (status.pressure === undefined && status.threshold === undefined) {
    return (
      <p className={`text-xs ${MUTED}`}>
        {identity === undefined ? '' : `${identity}: `}no pressure or threshold
        reported.
      </p>
    );
  }
  const reported = [status.pressure, status.threshold].filter(
    (value): value is number => value !== undefined,
  );
  // Crop-protection pressure and action thresholds are shares (0-1). Record
  // fields can carry absolute counts, so only scale when every value fits.
  const shareScale = reported.every((value) => value >= 0 && value <= 1);
  const shown = (value: number): string =>
    shareScale
      ? `${Math.round(value * 100)}%`
      : String(Math.round(value * 100) / 100);
  const max = shareScale ? 1 : Math.max(...reported, 1);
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
  const band =
    status.status === 'above'
      ? 'Over threshold'
      : status.status === 'near'
        ? 'Near threshold'
        : status.status === 'below'
          ? 'Below threshold'
          : 'Threshold unknown';
  // The pressure ratio is the only published scale: Low < 80%, Watch 80-99%,
  // High >= 100%. A missing ratio is unknown, never Low.
  const level =
    status.ratioPct === undefined
      ? undefined
      : status.ratioPct >= 100
        ? 'High'
        : status.ratioPct >= 80
          ? 'Watch'
          : 'Low';
  const text = `${status.pressure === undefined ? '–' : shown(status.pressure)} / ${status.threshold === undefined ? '–' : shown(status.threshold)}`;
  return (
    <div>
      <div className="flex items-baseline justify-between text-[11px]">
        <span className={MUTED}>
          {identity === undefined ? 'Pressure / threshold' : `${identity} · pressure / threshold`}
        </span>
        <span className="tabular-nums">{text}</span>
      </div>
      <div
        role="progressbar"
        aria-label={`Pest pressure against threshold · ${band}`}
        aria-valuemin={0}
        aria-valuemax={shareScale ? 100 : max}
        {...(status.pressure === undefined
          ? {}
          : {
              'aria-valuenow': shareScale
                ? Math.round(status.pressure * 100)
                : status.pressure,
            })}
        aria-valuetext={`${text} - ${band}`}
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
      <p className={`mt-0.5 flex flex-wrap items-baseline gap-1 text-[11px] ${MUTED}`}>
        <span>{status.text}</span>
        <Badge
          variant={
            status.status === 'above'
              ? 'destructive'
              : status.status === 'near'
                ? 'secondary'
                : 'outline'
          }
        >
          {band}
        </Badge>
      </p>
      <p className={`mt-0.5 text-[10px] ${MUTED}`}>
        {level === undefined
          ? 'Band unavailable: pressure or threshold not published, so this is not Low.'
          : `${level} band · ${status.ratioPct}% of threshold.`}{' '}
        Confidence: not published - the reading carries no confidence score.
      </p>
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

function StageWindowStrip({ entries }: { entries: readonly Fact[] }) {
  if (entries.length === 0) {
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
    </div>
  );
}

function ResistancePrograms({
  programs,
}: {
  programs: readonly ResistanceProgram[];
}) {
  if (programs.length === 0) {
    return (
      <p className={`text-xs ${MUTED}`}>
        No field publishes a persisted resistance factor yet.
      </p>
    );
  }
  return (
    <div className="overflow-auto">
      <h3 className={LABEL}>Persisted field resistance</h3>
      <table className="w-full text-xs tabular-nums">
        <caption className="sr-only">
          Same-mode resistance persisted on each field
        </caption>
        <thead>
          <tr className="border-b text-left text-muted-foreground">
            <th scope="col" className="py-0.5 font-medium">
              Field
            </th>
            <th scope="col" className="py-0.5 text-right font-medium">
              Same-mode
            </th>
            <th scope="col" className="py-0.5 text-right font-medium">
              Last spray
            </th>
          </tr>
        </thead>
        <tbody>
          {programs.map((program) => (
            <tr key={program.fieldId} className="border-b border-border/50">
              <th
                scope="row"
                className="py-0.5 text-left font-mono font-normal"
              >
                {program.fieldId}
              </th>
              <td className="py-0.5 text-right">
                <span
                  className={
                    program.resistance >= 0.75
                      ? 'text-destructive'
                      : program.resistance >= 0.5
                        ? 'text-warning'
                        : ''
                  }
                >
                  {Math.round(program.resistance * 100)}%
                </span>
              </td>
              <td className="py-0.5 text-right">
                {program.lastSprayMode === undefined ? (
                  <span className={MUTED}>not reported</span>
                ) : (
                  <span>
                    {program.lastSprayMode}
                    {program.lastSprayDay === undefined
                      ? ''
                      : ` · day ${program.lastSprayDay}`}
                  </span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className={`mt-1 text-[11px] ${MUTED}`}>
        Same-mode factor from the field record. The engine&apos;s spray gate is
        not published here, so alternate modes before a pass is refused; the
        mode history below is a record-based proxy, not the persisted factor.
      </p>
    </div>
  );
}

function labelMetric(value: number, unit: string): string {
  return `${Math.round(value * 100) / 100} ${unit}`;
}

function ProtectionLabelCatalogPanel({
  catalog,
  products,
}: {
  catalog: ReturnType<typeof protectionLabelCatalog>;
  products?: readonly { readonly productId: string; readonly name: string }[];
}) {
  const [productId, setProductId] = useState<string | undefined>();
  if (catalog.labels.length === 0) return null;
  const productName = (id: string): string =>
    products?.find((product) => product.productId === id)?.name ??
    titleCase(id.replace(/-/g, ' '));
  const selected =
    catalog.labels.find((label) => label.productId === productId) ??
    catalog.labels[0];
  if (selected === undefined) return null;
  const rows: readonly { label: string; value: string }[] = [
    {
      label: 'Max rate',
      value: labelMetric(selected.maxRateLPerAcre, 'L/ac'),
    },
    ...(selected.annualMaxRateLPerAcre === undefined
      ? []
      : [
          {
            label: 'Season max',
            value: labelMetric(selected.annualMaxRateLPerAcre, 'L/ac'),
          },
        ]),
    {
      label: 'Wind cap',
      value: `${labelMetric(selected.maxWindMph, 'mph')} (${labelMetric(selected.maxWindMs, 'm/s')})`,
    },
    { label: 'PHI', value: `${selected.phiDays} d` },
    { label: 'REI', value: `${selected.reiHours} h` },
    { label: 'Rainfast', value: `${selected.rainfastHours} h` },
    { label: 'Buffer', value: `${selected.bufferM} m (${Math.round(selected.bufferM * 3.28084)} ft)` },
    ...(selected.plantBackDays === undefined
      ? []
      : [{ label: 'Plant-back', value: `${selected.plantBackDays} d` }]),
    ...(selected.stageCutoffStage === undefined
      ? []
      : [
          {
            label: 'Stage cut-off',
            value: titleCase(selected.stageCutoffStage),
          },
        ]),
    ...(selected.stageWindow === undefined
      ? []
      : [
          {
            label: 'Stage window',
            value: selected.stageWindow.map(titleCase).join(' - '),
          },
        ]),
    ...(selected.minTemperatureF === undefined &&
    selected.maxTemperatureF === undefined
      ? []
      : [
          {
            label: 'Temperature',
            value: `${selected.minTemperatureF ?? '?'}-${selected.maxTemperatureF ?? '?'} °F`,
          },
        ]),
  ];
  const flags = [
    ...(selected.restrictedUse === true ? ['restricted use'] : []),
    ...(selected.bloomRestricted ? ['no bloom spray'] : []),
    ...(selected.crops === undefined
      ? []
      : [`labelled crops: ${selected.crops.map(titleCase).join(', ')}`]),
  ];
  return (
    <Card>
      <CardContent className="space-y-2">
        <div className="flex flex-wrap items-baseline gap-2">
          <h2 className="font-medium">Crop protection labels</h2>
          <Badge variant="secondary">provisional magnitudes</Badge>
        </div>
        <div className="flex flex-wrap gap-1">
          {catalog.labels.map((label) => (
            <Button
              key={label.productId}
              size="sm"
              variant={
                label.productId === selected.productId ? 'secondary' : 'outline'
              }
              aria-pressed={label.productId === selected.productId}
              onClick={() => setProductId(label.productId)}
            >
              {productName(label.productId)}
            </Button>
          ))}
        </div>
        <div className="flex flex-wrap items-baseline gap-2 text-xs">
          <span className="font-semibold" title={selected.productId}>
            {productName(selected.productId)}
          </span>
          {flags.map((flag) => (
            <Badge key={flag} variant="outline">
              {flag}
            </Badge>
          ))}
        </div>
        <dl className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-xs sm:grid-cols-3">
          {rows.map((row) => (
            <div key={row.label} className="contents">
              <dt className={MUTED}>{row.label}</dt>
              <dd className="text-right tabular-nums">{row.value}</dd>
            </div>
          ))}
        </dl>
        {catalog.stageLadder.length === 0 ? null : (
          <p className={`text-[11px] ${MUTED}`}>
            Stage ladder: {catalog.stageLadder.map(titleCase).join(' → ')}
          </p>
        )}
        {catalog.reiModes.length === 0 ? null : (
          <p className={`text-[11px] ${MUTED}`}>
            REI entry modes: {catalog.reiModes.join(', ')}
          </p>
        )}
        <p className={`text-[11px] ${MUTED}`}>
          {catalog.basis === undefined
            ? 'Engine label magnitudes, not a settlement input.'
            : `Basis: ${catalog.basis}. These magnitudes drive advisories and dockage, never a block.`}
        </p>
      </CardContent>
    </Card>
  );
}
