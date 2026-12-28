import { useReducer, useState } from 'react';
import { isDefined } from 'remeda';
import type { TurnContext } from '@/api/types.ts';
import { ChoreWizard } from '@/components/common/chore-wizard';
import { PreviewPanel } from '@/components/common/game-flows';
import { MetricGauge, PublishedValue } from '@/components/common/game-ui';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { fieldChoices } from '@/game/entity-choices';
import { asRecord } from '@/game/format';
import type { GameActionView } from '@/game/types';
import {
  capacityStatus,
  droughtBand,
  irrigationEstimate,
  irrigationSettlement,
  stageWindow,
  waterServiceView,
  waterSourceOptions,
  waterSources,
  winterisation,
} from '@/game/water-plan';
import { initialWizard, wizardReducer } from '@/game/wizard';
import { money } from '@/lib/format';

// @lat: [[web-client#Web client#Components#Irrigation pass wizard]]
const LABEL =
  'text-[11px] font-medium uppercase tracking-wide text-muted-foreground';

type SourceKind = 'well' | 'river';

function numberIn(record: Record<string, unknown>, pattern: RegExp) {
  for (const [key, value] of Object.entries(record)) {
    if (
      typeof value === 'number' &&
      Number.isFinite(value) &&
      pattern.test(key)
    ) {
      return value;
    }
  }
  return undefined;
}

function fieldRecord(
  fields: readonly unknown[],
  id: string | undefined,
): Record<string, unknown> {
  if (id === undefined) return {};
  for (const raw of fields) {
    const record = asRecord(raw);
    const candidate = record['fieldId'] ?? record['field_id'] ?? record['id'];
    if (candidate === id) return record;
  }
  return {};
}

/** A field's published name, falling back to its position, never its raw id. */
function fieldName(
  fields: readonly unknown[],
  id: string | undefined,
): string {
  if (id === undefined) return 'no field selected';
  const record = fieldRecord(fields, id);
  const name = record['name'] ?? record['label'];
  if (typeof name === 'string' && name.length > 0) return name;
  const index = fields.findIndex((raw) => {
    const entry = asRecord(raw);
    return (entry['fieldId'] ?? entry['field_id'] ?? entry['id']) === id;
  });
  return index < 0 ? 'field not in view' : `Field ${index + 1}`;
}

function sumPresent(values: readonly (number | undefined)[]) {
  let total = 0;
  let found = false;
  for (const value of values) {
    if (value === undefined) continue;
    total += value;
    found = true;
  }
  return found ? total : undefined;
}

function budgetFlowLpm(
  budget: Record<string, unknown>,
  kind: SourceKind,
): number | undefined {
  const sources = Array.isArray(budget['sources']) ? budget['sources'] : [];
  const flows: (number | undefined)[] = [];
  for (const raw of sources) {
    const entry = asRecord(raw);
    const type =
      typeof entry['sourceType'] === 'string'
        ? entry['sourceType'].toLowerCase()
        : '';
    const matches =
      kind === 'well' ? /well/.test(type) : /surface|river/.test(type);
    if (!matches) continue;
    if (typeof entry['reliableFlowLpm'] === 'number') {
      flows.push(entry['reliableFlowLpm']);
    }
  }
  return sumPresent(flows);
}

function energyRate(records: TurnContext['records']) {
  for (const record of records) {
    const fields = asRecord(record.fields);
    const found = numberIn(fields, /kwh.*per.*ml|energy.*per.*ml/i);
    if (found !== undefined) return found;
  }
  return undefined;
}

function gaugeTone(tone: 'success' | 'warning' | 'danger' | 'muted') {
  return tone === 'muted' ? 'default' : tone;
}

export function IrrigationPassWizard({
  context,
  actions,
  onOpenAction,
  onClose,
}: {
  context: TurnContext;
  actions: readonly GameActionView[];
  onOpenAction: (
    id: string,
    prefill?: Record<string, unknown>,
    targetId?: string,
  ) => void;
  onClose: () => void;
}) {
  const [state, dispatch] = useReducer(wizardReducer, initialWizard(3));
  const fields = fieldChoices(context);
  const [fieldId, setFieldId] = useState<string | undefined>(fields[0]?.id);
  // Depth is unpinned until the operator edits it, so the default can follow
  // the selected field's published soil-water deficit.
  const [mmOverride, setMm] = useState<number | undefined>(undefined);
  const [source, setSource] = useState<SourceKind | undefined>();

  const field = fields.find((entry) => entry.id === fieldId);
  const fieldRow = fieldRecord(context.fields, fieldId);
  const installedPivotField = (() => {
    for (const machine of context.machines) {
      const row = asRecord(machine);
      if (
        typeof row['installedFieldId'] !== 'string' ||
        row['installedFieldId'].length === 0
      ) {
        continue;
      }
      if (
        /pivot|irrigation/i.test(
          `${String(row['equipmentId'] ?? '')} ${String(row['label'] ?? '')} ${String(row['machineId'] ?? '')}`,
        )
      ) {
        return row['installedFieldId'];
      }
    }
    return undefined;
  })();
  const soilWaterMm =
    typeof fieldRow['soilWaterMm'] === 'number'
      ? fieldRow['soilWaterMm']
      : undefined;
  const fieldCapacityMm =
    typeof fieldRow['fieldCapacityMm'] === 'number'
      ? fieldRow['fieldCapacityMm']
      : undefined;
  const deficitMm =
    soilWaterMm === undefined || fieldCapacityMm === undefined
      ? undefined
      : Math.max(
          0,
          Math.round((fieldCapacityMm - soilWaterMm) * 10) / 10,
        );
  const adviceRaw = asRecord(fieldRow['irrigationAdvice']);
  const advisedMm =
    typeof adviceRaw['advisedMm'] === 'number' &&
    Number.isFinite(adviceRaw['advisedMm'])
      ? adviceRaw['advisedMm']
      : undefined;
  const adviceSensorDerived = adviceRaw['sensorDerived'] === true;
  const adviceSensorCount =
    typeof adviceRaw['sensorCount'] === 'number'
      ? adviceRaw['sensorCount']
      : undefined;
  const adviceConfidencePct =
    typeof adviceRaw['confidencePct'] === 'number'
      ? adviceRaw['confidencePct']
      : undefined;
  const defaultMm =
    advisedMm !== undefined && advisedMm > 0
      ? advisedMm
      : deficitMm === undefined || deficitMm <= 0
        ? 12
        : Math.min(100, Math.round(deficitMm * 10) / 10);
  const mm = mmOverride ?? defaultMm;
  const budget = asRecord(fieldRow['waterBudget']);
  const stage = stageWindow(fieldRow);
  const service = waterServiceView(context.fields).find(
    (row) => row.fieldId === fieldId,
  );
  const sourceOptions = waterSourceOptions(context.fields);
  // The engine already probed its own gate with a 1 mm pass; a published
  // rejection is a hard blocker, so the wizard must not submit into it.
  const waterBlocked = service?.nextRejectionCode !== undefined;
  const pivotPct = numberIn(fieldRow, /pivot.*uniform/i);
  const wellLpm =
    typeof budget['wellCapacityLpm'] === 'number'
      ? budget['wellCapacityLpm']
      : undefined;
  const lastPassDay =
    typeof budget['lastIrrigationDay'] === 'number'
      ? budget['lastIrrigationDay']
      : undefined;

  const sourceRows = waterSources(context.records);
  const wellOption = sourceOptions.find((option) =>
    /well|ground/i.test(option.sourceType),
  );
  const riverOption = sourceOptions.find((option) =>
    /river|surface|ditch|canal/i.test(option.sourceType),
  );
  const hasWell =
    wellOption !== undefined || sourceRows.some((row) => row.kind === 'well');
  const hasRiver =
    riverOption !== undefined || sourceRows.some((row) => row.kind === 'river');
  const activeSource =
    source ?? (hasWell ? 'well' : hasRiver ? 'river' : undefined);
  const sourceRowsFor = sourceRows.filter((row) => row.kind === activeSource);
  const chosenSourceOption =
    activeSource === 'well'
      ? wellOption
      : activeSource === 'river'
        ? riverOption
        : undefined;
  const lpm =
    chosenSourceOption?.reliableFlowLpm ??
    (activeSource === undefined
      ? undefined
      : (budgetFlowLpm(budget, activeSource) ??
        sumPresent(sourceRowsFor.map((row) => row.lpm)) ??
        (activeSource === 'well' ? wellLpm : undefined)));
  const centsPerKwh = sourceRowsFor.find(
    (row) => row.centsPerKwh !== undefined,
  )?.centsPerKwh;
  const kwhPerMl = energyRate(context.records);

  const season = capacityStatus(context.records);
  const drought = droughtBand(context.fields);
  const winter = winterisation(context.records);
  // Settled irrigation and per-zone soil water are engine values: the receipt
  // repeats them, it never re-derives a pass outcome.
  const settlement =
    fieldId === undefined
      ? undefined
      : irrigationSettlement(context.fields).find(
          (row) => row.fieldId === fieldId,
        );
  const zoneRows = (Array.isArray(fieldRow['zones']) ? fieldRow['zones'] : [])
    .map(asRecord)
    .flatMap((zone) => {
      const id = typeof zone['id'] === 'string' ? zone['id'] : undefined;
      const acres =
        typeof zone['acres'] === 'number' && Number.isFinite(zone['acres'])
          ? zone['acres']
          : undefined;
      if (id === undefined || acres === undefined) return [];
      return [
        {
          id,
          acres,
          ...(typeof zone['soilWaterMm'] === 'number'
            ? { soilWaterMm: zone['soilWaterMm'] }
            : {}),
        },
      ];
    });
  const winterView = asRecord(
    asRecord(context.desks?.infrastructure)['winterisation'],
  );
  const freezeRisk = winterView['freezeRiskTonight'] === true;
  const forecastMinC =
    typeof winterView['forecastMinC'] === 'number'
      ? winterView['forecastMinC']
      : undefined;
  const dueCount =
    typeof winterView['dueCount'] === 'number'
      ? winterView['dueCount']
      : undefined;

  const litresPerMm =
    field === undefined
      ? undefined
      : irrigationEstimate({ mm: 1, acres: field.acres }).litres;
  const mmFromRight =
    season.leftMl === undefined || litresPerMm === undefined
      ? undefined
      : Math.floor((season.leftMl * 1_000_000) / litresPerMm);
  const mmFromFlow =
    lpm === undefined ||
    stage.windowDays === undefined ||
    litresPerMm === undefined
      ? undefined
      : Math.floor((lpm * 60 * 24 * stage.windowDays) / litresPerMm);
  const maxMm = Math.min(100, ...[mmFromRight, mmFromFlow].filter(isDefined));
  const appliedMm = Math.max(0, Math.min(mm, maxMm));
  const suggestedMm =
    deficitMm === undefined ? undefined : Math.min(deficitMm, maxMm);

  const estimate = irrigationEstimate({
    mm: appliedMm,
    ...(field === undefined ? {} : { acres: field.acres }),
    ...(lpm === undefined ? {} : { lpm }),
    ...(kwhPerMl === undefined ? {} : { kwhPerMl }),
    ...(centsPerKwh === undefined ? {} : { centsPerKwh }),
  });
  const waterChargeCents =
    chosenSourceOption?.costCentsPerMl === undefined ||
    estimate.litres === undefined
      ? undefined
      : Math.round(
          (estimate.litres / 1_000_000) * chosenSourceOption.costCentsPerMl,
        );

  const irrigationActions = actions.filter((entry) =>
    /irrigat|water/i.test(`${entry.toolName} ${entry.label}`),
  );
  const bestAction =
    irrigationActions.find((entry) => entry.available) ?? irrigationActions[0];
  const enablingAction =
    service?.enablingTool === undefined
      ? undefined
      : actions.find(
          (entry) => entry.toolName === service.enablingTool && entry.available,
        );
  const machineOk = bestAction?.available === true;
  const rightOk =
    season.limitMl !== undefined &&
    season.leftMl !== undefined &&
    season.leftMl > 0;
  const trafficable = fieldRow['trafficable'];
  const fieldOk = field !== undefined && trafficable !== false;

  const machineText = machineOk
    ? `ok · ${bestAction?.label ?? 'irrigation action'}`
    : bestAction === undefined
      ? 'unknown · no irrigation action offered'
      : `unknown · ${bestAction.label}${
          bestAction.reason === undefined
            ? ' unavailable'
            : ` (${bestAction.reason})`
        }`;
  const rightText = rightOk ? (
    `ok · ${season.leftMl} ML left`
  ) : season.limitMl === undefined ? (
    'unknown · no water-right limit reported'
  ) : (
    <>
      unknown · <PublishedValue value={season.leftMl} unit="ML" /> left of{' '}
      {season.limitMl} ML
    </>
  );
  const fieldText =
    field === undefined
      ? 'unknown · no field selected'
      : trafficable === false
        ? `unknown · ${fieldName(context.fields, field.id)} is not trafficable`
        : `ok · ${fieldName(context.fields, field.id)}`;
  const serviceSourceLabel =
    service === undefined
      ? undefined
      : (sourceRows.find((row) => row.id === service.sourceId)?.kind ??
        sourceOptions.find((option) => option.id === service.sourceId)
          ?.sourceType ??
        'source not named');

  const warnings: { text: string; tone: 'danger' | 'warning' }[] = [];
  if (winter.warning !== undefined) {
    warnings.push({ text: winter.warning, tone: 'danger' });
  }
  if (freezeRisk) {
    warnings.push({
      text: `Freeze risk tonight${forecastMinC === undefined ? '' : ` (${forecastMinC} °C)`}`,
      tone: 'warning',
    });
  }
  if (dueCount !== undefined && dueCount > 0) {
    warnings.push({
      text: `${dueCount} irrigation system${dueCount === 1 ? '' : 's'} still need winterising`,
      tone: 'warning',
    });
  }

  const confirm = (): void => {
    if (bestAction === undefined || field === undefined) return;
    const prefill: Record<string, unknown> = {};
    const mmKey = bestAction.propertyKeys.find((key) =>
      /mm|amount|depth/i.test(key),
    );
    if (mmKey !== undefined) prefill[mmKey] = appliedMm;
    if (activeSource !== undefined) {
      const sourceKey = bestAction.propertyKeys.find((key) =>
        /source/i.test(key),
      );
      if (sourceKey !== undefined) prefill[sourceKey] = activeSource;
    }
    onOpenAction(bestAction.id, prefill, field.id);
    onClose();
  };

  const budgetParts = [
    season.limitMl === undefined ? undefined : `Limit ${season.limitMl} ML`,
    season.usedMl === undefined ? undefined : `Used ${season.usedMl} ML`,
    season.leftMl === undefined ? undefined : `Left ${season.leftMl} ML`,
    lastPassDay === undefined ? undefined : `Last pass day ${lastPassDay}`,
  ].filter(isDefined);
  const budgetStrip =
    budgetParts.length === 0 && season.usedPct === undefined ? null : (
      <div className="space-y-1">
        <p className="text-[10px] uppercase tracking-wide text-muted-foreground">
          Water budget
        </p>
        {season.usedPct === undefined ? null : (
          <MetricGauge
            label="Season water used"
            value={season.usedPct}
            tone={
              season.usedPct >= 90
                ? 'danger'
                : season.usedPct >= 75
                  ? 'warning'
                  : 'default'
            }
          />
        )}
        {budgetParts.length === 0 ? null : (
          <p className="text-[11px] text-muted-foreground">
            {budgetParts.join(' · ')}
          </p>
        )}
        <p className="text-[10px] text-muted-foreground">
          Read-only here - the water budget is renewed at the water-right desk.
        </p>
      </div>
    );

  const weatherToday = context.weather?.today ?? undefined;
  const preview = (
    <PreviewPanel
      state="estimate"
      lines={[
        ...(weatherToday === undefined
          ? []
          : [
              {
                label: 'Weather',
                value: `Rain ${weatherToday.precipMm} mm · ET0 ${weatherToday.et0Mm} mm · wind ${weatherToday.windMs} m/s`,
                tone: 'muted' as const,
              },
            ]),
        {
          label: 'Machine',
          value: machineText,
          tone: machineOk ? 'success' : 'muted',
        },
        {
          label: 'Water right',
          value: rightText,
          tone: rightOk ? 'success' : 'muted',
        },
        {
          label: 'Field',
          value: fieldText,
          tone: fieldOk ? 'success' : 'warning',
        },
        {
          label: 'Water service',
          value:
            service === undefined
              ? 'Not published - no service block for this field'
              : [
                  service.kind,
                  serviceSourceLabel,
                  service.flowPerHour === undefined
                    ? undefined
                    : `${service.flowPerHour.toLocaleString()} L/h`,
                  service.tariffCentsPerUnit === undefined
                    ? undefined
                    : `${service.tariffCentsPerUnit}¢/${service.tariffUnit ?? 'unit'}`,
                  service.reliabilityPct === undefined
                    ? undefined
                    : `${service.reliabilityPct}% reliable`,
                  service.status,
                ]
                  .filter(isDefined)
                  .join(' · '),
          tone:
            service === undefined
              ? 'muted'
              : service.status === 'blocked'
                ? 'danger'
                : service.status === 'curtailed'
                  ? 'warning'
                  : 'success',
        },
        ...(service?.nextRejectionCode === undefined
          ? []
          : [
              {
                label: 'Engine gate',
                value:
                  service.nextRejectionReason ??
                  'Refused by the water service; the Water desk carries the registered reason.',
                tone: 'danger' as const,
              },
            ]),
        ...(service?.curtailmentRightPct === undefined ||
        service.curtailmentRightPct <= 0
          ? []
          : [
              {
                label: 'Curtailment',
                value: `${service.curtailmentRightPct}% of the right${service.curtailmentAdvisoryRisk === undefined ? '' : ` · risk ${service.curtailmentAdvisoryRisk}`}`,
                tone: 'warning' as const,
              },
            ]),
        { label: 'Depth', value: `${appliedMm} mm` },
        ...(advisedMm === undefined
          ? []
          : [
              {
                label: 'Advice',
                value: [
                  `${advisedMm} mm`,
                  adviceSensorDerived
                    ? `sensor-derived (${adviceSensorCount ?? 1} live sensor${adviceSensorCount === 1 ? '' : 's'})`
                    : 'farm estimate band - no live soil sensor',
                  adviceConfidencePct === undefined
                    ? undefined
                    : `${adviceConfidencePct}% confidence`,
                ]
                  .filter(isDefined)
                  .join(' · '),
                tone: (adviceSensorDerived ? 'success' : 'muted') as
                  | 'success'
                  | 'muted',
              },
            ]),
        {
          label: 'Max depth',
          value: [
            `${maxMm} mm`,
            mmFromRight === undefined ? undefined : `right allows ${mmFromRight} mm`,
            mmFromFlow === undefined ? undefined : `flow allows ${mmFromFlow} mm`,
          ]
            .filter(isDefined)
            .join(' · '),
        },
        {
          label: 'Acres',
          value:
            field === undefined ? 'no field selected' : `${field.acres} ac`,
        },
        {
          label: 'Estimate volume',
          value:
            estimate.litres === undefined
              ? 'needs depth and acres'
              : `${Math.round(estimate.litres).toLocaleString()} L`,
          state: 'estimate',
        },
        ...(estimate.hours === undefined
          ? []
          : [
              {
                label: 'Estimate duration',
                value: `~${estimate.hours.toFixed(1)} h${
                  lpm === undefined ? '' : ` at ${lpm.toLocaleString()} L/min`
                }`,
                state: 'estimate' as const,
              },
            ]),
        {
          label: 'Estimate energy',
          value:
            estimate.kwh === undefined
              ? 'needs energy rate'
              : `${estimate.kwh.toFixed(2)} kWh`,
          state: 'estimate',
        },
        {
          label: 'Estimate cost',
          value:
            estimate.costCents === undefined
              ? 'needs tariff'
              : money(estimate.costCents),
          state: 'estimate',
        },
        ...(waterChargeCents === undefined
          ? []
          : [
              {
                label: 'Estimate water charge',
                value: money(waterChargeCents),
                state: 'estimate' as const,
              },
            ]),
      ]}
      note="Every figure is an estimate from the values on hand; the engine settles the real pass."
      footer={
        <div className="space-y-1.5">
          {budgetStrip}
          <div className="space-y-0.5 rounded border px-2 py-1">
            <p className="text-[10px] uppercase tracking-wide text-muted-foreground">
              Settled receipt
            </p>
            {settlement === undefined || settlement.events === 0 ? (
              <p className="text-[11px] text-muted-foreground">
                No settled pass for this field this crop year.
              </p>
            ) : (
              <>
                <p className="tabular-nums">
                  Settled this year: {settlement.volumeMl} ML ·{' '}
                  {settlement.energyKwh} kWh · {money(settlement.costCents)}{' '}
                  across {settlement.events} pass
                  {settlement.events === 1 ? '' : 'es'}
                </p>
                {settlement.lastDay === undefined ? null : (
                  <p className="text-[11px] text-muted-foreground">
                    Last pass on day {settlement.lastDay}
                    {settlement.lastWastedMm === undefined
                      ? ''
                      : ` · ${settlement.lastWastedMm} mm could not be retained`}
                  </p>
                )}
              </>
            )}
            {zoneRows.length === 0 ? null : (
              <ul className="text-[11px] text-muted-foreground">
                {zoneRows.map((zone, index) => (
                  <li key={zone.id} className="tabular-nums" title={zone.id}>
                    <span className="font-medium">Zone {index + 1}</span>: soil
                    water{' '}
                    {zone.soilWaterMm === undefined
                      ? 'Not published'
                      : `${zone.soilWaterMm} mm`}
                  </li>
                ))}
              </ul>
            )}
          </div>
          {drought.pctOfNormal === undefined ? null : (
            <MetricGauge
              label={`Drought · ${
                drought.tone === 'danger'
                  ? 'severe'
                  : drought.tone === 'warning'
                    ? 'moderate'
                    : drought.tone === 'success'
                      ? 'normal'
                      : 'not published'
              }`}
              value={drought.pctOfNormal}
              tone={gaugeTone(drought.tone)}
            />
          )}
          {warnings.map((warning) => (
            <p
              key={warning.text}
              className={
                warning.tone === 'danger' ? 'text-destructive' : 'text-warning'
              }
            >
              {warning.text}
            </p>
          ))}
          {waterBlocked ? (
            <div
              role="alert"
              className="rounded border border-destructive/40 bg-destructive/10 p-1.5 text-destructive"
            >
              <p className="font-medium">The engine refuses this pass.</p>
              <p>
                {service?.nextRejectionReason ??
                  'The water gate refused this order; check the water desk.'}
              </p>
              {enablingAction === undefined ? (
                service?.enablingTool === undefined ? null : (
                  <p className="mt-0.5">
                    Next step: {service.enablingTool} (not offered in this
                    phase).
                  </p>
                )
              ) : (
                <Button
                  size="sm"
                  variant="outline"
                  className="mt-1"
                  onClick={() =>
                    onOpenAction(enablingAction.id, undefined, fieldId)
                  }
                >
                  {enablingAction.label}
                </Button>
              )}
            </div>
          ) : null}
        </div>
      }
    />
  );

  return (
    <ChoreWizard
      roundsLeft={context.session.roundsLeft}
      title="Irrigation pass"
      steps={[
        { id: 'field', label: 'Field' },
        { id: 'amount', label: 'Amount' },
        { id: 'review', label: 'Review' },
      ]}
      activeStep={state.stage === 'preview' ? 2 : state.step}
      stage={state.stage}
      onNext={() => dispatch('next')}
      onBack={() => dispatch('back')}
      {...(bestAction === undefined || waterBlocked
        ? {}
        : { onConfirm: confirm })}
      onClose={onClose}
      canNext={
        state.step === 0
          ? field !== undefined
          : state.step === 1
            ? appliedMm > 0
            : true
      }
      confirmLabel="Open irrigation form"
      closeLabel="Close"
      preview={preview}
    >
      {state.step === 0 ? (
        <div className="space-y-1">
          <p className="text-xs text-muted-foreground">
            Pick the field to water.
          </p>
          {fields.length === 0 ? (
            <p className="text-sm text-muted-foreground">No fields yet.</p>
          ) : (
            <ul className="space-y-0.5">
              {fields.map((entry) => {
                const row = fieldRecord(context.fields, entry.id);
                const pivot = numberIn(row, /pivot.*uniform/i);
                return (
                  <li key={entry.id}>
                    <button
                      type="button"
                      aria-pressed={entry.id === fieldId}
                      onClick={() => setFieldId(entry.id)}
                      className="flex w-full flex-wrap items-baseline gap-2 rounded px-2 py-1 text-left text-xs hover:bg-muted aria-pressed:bg-muted"
                    >
                      <span className="font-medium">
                        {fieldName(context.fields, entry.id)}
                      </span>
                      <span>{entry.crop ?? 'fallow'}</span>
                      {entry.stage === undefined ? null : (
                        <span className="text-muted-foreground">
                          {entry.stage}
                        </span>
                      )}
                      {entry.soilWaterMm === undefined ? null : (
                        <span className="text-muted-foreground">
                          soil {entry.soilWaterMm}
                          {numberIn(row, /field.?capacity/i) === undefined
                            ? ''
                            : ` / ${numberIn(row, /field.?capacity/i)}`}{' '}
                          mm
                        </span>
                      )}
                      {pivot === undefined ? null : (
                        <span className="text-muted-foreground">
                          pivot {pivot}%
                        </span>
                      )}
                      <span className="ml-auto tabular-nums">
                        {entry.acres} ac
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      ) : state.step === 1 ? (
        <div className="space-y-3">
          <p className="text-xs text-muted-foreground">
            Set the depth, source and check the stage window.
          </p>
          {installedPivotField !== undefined &&
          field !== undefined &&
          installedPivotField !== field.id ? (
            <p className="text-xs text-warning">
              A pivot is installed on field{' '}
              {fieldName(context.fields, installedPivotField)}. Reinstall it
              with configure_machine before irrigating{' '}
              {fieldName(context.fields, field.id)}, or the engine will refuse
              the pass.
            </p>
          ) : null}
          <div className="space-y-1">
            <label className={LABEL} htmlFor="irrigation-pass-mm">
              Depth (mm)
            </label>
            <input
              id="irrigation-pass-mm"
              type="range"
              min={0}
              max={maxMm}
              step={1}
              value={appliedMm}
              onChange={(event) => setMm(Number(event.target.value))}
              className="w-full"
            />
            <Input
              type="number"
              min={0}
              max={maxMm}
              value={appliedMm}
              aria-label="Irrigation depth in millimetres"
              onChange={(event) => {
                const next = Number(event.target.value);
                setMm(
                  Number.isFinite(next)
                    ? Math.max(0, Math.min(maxMm, next))
                    : 0,
                );
              }}
            />
            <p className="text-[10px] text-muted-foreground">
              Bounded by the water right and the source flow: 0–{maxMm} mm
              {mmFromRight === undefined ? '' : ` · right allows ${mmFromRight} mm`}
              {mmFromFlow === undefined ? '' : ` · flow allows ${mmFromFlow} mm`}
              .
            </p>
            {suggestedMm === undefined ? null : (
              <Button
                size="sm"
                variant="outline"
                onClick={() => setMm(suggestedMm)}
              >
                Use suggested {suggestedMm} mm
              </Button>
            )}
          </div>
          <div className="space-y-1">
            <p className={LABEL}>Per-zone depth</p>
            {zoneRows.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                No zone rows published for this field; the pass covers the whole
                field.
              </p>
            ) : (
              <>
                <table className="w-full text-xs tabular-nums">
                  <thead>
                    <tr className="border-b text-left text-muted-foreground">
                      <th scope="col" className="py-0.5 font-medium">
                        Zone
                      </th>
                      <th scope="col" className="py-0.5 text-right font-medium">
                        Acres
                      </th>
                      <th scope="col" className="py-0.5 text-right font-medium">
                        Share
                      </th>
                      <th scope="col" className="py-0.5 text-right font-medium">
                        At {appliedMm} mm
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {zoneRows.map((zone, index) => {
                      const litres = irrigationEstimate({
                        mm: appliedMm,
                        acres: zone.acres,
                      }).litres;
                      return (
                        <tr key={zone.id} className="border-b border-border/50">
                          <th
                            scope="row"
                            className="py-0.5 text-left font-normal"
                            title={zone.id}
                          >
                            Zone {index + 1}
                          </th>
                          <td className="py-0.5 text-right">{zone.acres}</td>
                          <td className="py-0.5 text-right">
                            {field === undefined || field.acres <= 0
                              ? 'Not published'
                              : `${Math.round((zone.acres / field.acres) * 100)}%`}
                          </td>
                          <td className="py-0.5 text-right">
                            {litres === undefined
                              ? 'Not published'
                              : `${Math.round(litres).toLocaleString()} L`}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                <p className="text-[11px] text-muted-foreground">
                  Depth is uniform across zones; the engine may settle less
                  where a zone cannot retain it. Zone acres need not sum to the
                  field - the remainder is headland.
                </p>
              </>
            )}
          </div>
          <div className="space-y-1">
            <p className={LABEL}>Source</p>
            {hasWell || hasRiver ? (
              <div className="flex flex-wrap gap-1">
                {hasWell ? (
                  <Button
                    size="sm"
                    variant={activeSource === 'well' ? 'default' : 'outline'}
                    aria-pressed={activeSource === 'well'}
                    onClick={() => setSource('well')}
                  >
                    Well
                  </Button>
                ) : null}
                {hasRiver ? (
                  <Button
                    size="sm"
                    variant={activeSource === 'river' ? 'default' : 'outline'}
                    aria-pressed={activeSource === 'river'}
                    onClick={() => setSource('river')}
                  >
                    River
                  </Button>
                ) : null}
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">
                No well or river source is reported for this field.
              </p>
            )}
            {chosenSourceOption === undefined ? null : (
              <p className="text-[11px] text-muted-foreground tabular-nums">
                {chosenSourceOption.sourceType}: flow{' '}
                {chosenSourceOption.reliableFlowLpm === undefined
                  ? 'Not published'
                  : `${chosenSourceOption.reliableFlowLpm.toLocaleString()} L/min`}
                {' · tariff '}
                {chosenSourceOption.costCentsPerMl === undefined
                  ? 'Not published'
                  : `${chosenSourceOption.costCentsPerMl}¢/ML`}
                {' · reliability '}
                {chosenSourceOption.reliabilityPct === undefined
                  ? 'Not published'
                  : `${chosenSourceOption.reliabilityPct}%`}
              </p>
            )}
            {bestAction?.propertyKeys.some((key) => /source/i.test(key)) ===
            true ? null : (
              <p className="text-[11px] text-muted-foreground">
                The irrigation tool takes no source argument: this choice
                changes the estimate only.
              </p>
            )}
          </div>
          <div className="space-y-1">
            <p className={LABEL}>Stage window</p>
            {stage.stage === undefined &&
            stage.windowDays === undefined &&
            stage.note === undefined ? (
              <p className="text-xs text-muted-foreground">
                No stage or water window reported for this field.
              </p>
            ) : (
              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                {stage.stage === undefined ? null : (
                  <Badge variant="outline">{stage.stage}</Badge>
                )}
                {stage.windowDays === undefined ? null : (
                  <span className="tabular-nums text-muted-foreground">
                    {stage.windowDays} day window
                  </span>
                )}
                {stage.note === undefined ? null : (
                  <span className="text-muted-foreground">{stage.note}</span>
                )}
              </div>
            )}
            {stage.windowDays === undefined ? null : (
              <p className="text-[11px] text-muted-foreground">
                Days left in window: Not published - the engine reports the
                window length, not its closing day.
              </p>
            )}
            {stage.weight === undefined && stage.inPeakWindow === undefined ? null : (
              <p className="text-[11px] text-muted-foreground">
                {stage.inPeakWindow === undefined
                  ? ''
                  : stage.inPeakWindow
                    ? 'In the peak water window'
                    : 'Outside the peak water window'}
                {stage.weight === undefined
                  ? ''
                  : `${stage.inPeakWindow === undefined ? '' : ' · '}stage weight ${stage.weight}`}
                .
              </p>
            )}
          </div>
          <div className="space-y-1">
            <p className={LABEL}>Source comparison</p>
            {sourceOptions.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                Not published - no catalog source is reported for this field.
              </p>
            ) : (
              <table className="w-full text-xs tabular-nums">
                <thead>
                  <tr className="border-b text-left text-muted-foreground">
                    <th scope="col" className="py-0.5 font-medium">
                      Source
                    </th>
                    <th scope="col" className="py-0.5 text-right font-medium">
                      Flow
                    </th>
                    <th scope="col" className="py-0.5 text-right font-medium">
                      Tariff
                    </th>
                    <th scope="col" className="py-0.5 text-right font-medium">
                      Reliability
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {sourceOptions.map((option) => (
                    <tr key={option.id} className="border-b border-border/50">
                      <th scope="row" className="py-0.5 text-left font-normal">
                        <span className="font-medium">{option.sourceType}</span>
                        {option.recommended === true ? (
                          <Badge variant="secondary" className="ml-1">
                            Recommended
                          </Badge>
                        ) : null}
                      </th>
                      <td className="py-0.5 text-right">
                        {option.reliableFlowLpm === undefined
                          ? 'Not published'
                          : `${option.reliableFlowLpm.toLocaleString()} LPM`}
                      </td>
                      <td className="py-0.5 text-right">
                        {option.costCentsPerMl === undefined
                          ? 'Not published'
                          : `${option.costCentsPerMl}¢/ML`}
                      </td>
                      <td className="py-0.5 text-right">
                        {option.reliabilityPct === undefined
                          ? 'Not published'
                          : `${option.reliabilityPct}%`}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            <p className="text-[11px] text-muted-foreground">
              Flow and tariff are drought-adjusted by the engine; a lower flow
              is the same source under a deeper drought cut.
            </p>
          </div>
          {pivotPct === undefined ? (
            <p className="text-[11px] text-muted-foreground">
              Pivot uniformity: Not published for this field - no pivot
              uniformity reading is bound to it.
            </p>
          ) : (
            <MetricGauge
              label="Pivot uniformity"
              value={pivotPct}
              tone={
                pivotPct < 70 ? 'danger' : pivotPct < 85 ? 'warning' : 'success'
              }
            />
          )}
          <div className="space-y-1">
            <p className={LABEL}>Engine water service</p>
            {service === undefined ? (
              <p className="text-xs text-muted-foreground">
                Not published - no service block for this field.
              </p>
            ) : (
              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                <Badge variant="outline">{service.kind}</Badge>
                <span title={service.sourceId}>{serviceSourceLabel}</span>
                {service.flowPerHour === undefined ? null : (
                  <span className="tabular-nums text-muted-foreground">
                    {service.flowPerHour.toLocaleString()} L/h
                  </span>
                )}
                {service.tariffCentsPerUnit === undefined ? null : (
                  <span className="tabular-nums text-muted-foreground">
                    {service.tariffCentsPerUnit}¢/{service.tariffUnit ?? 'unit'}
                  </span>
                )}
                {service.reliabilityPct === undefined ? null : (
                  <span className="tabular-nums text-muted-foreground">
                    {service.reliabilityPct}% reliable
                  </span>
                )}
                <Badge
                  variant={
                    service.status === 'blocked'
                      ? 'destructive'
                      : service.status === 'curtailed'
                        ? 'secondary'
                        : 'outline'
                  }
                  className="ml-auto"
                >
                  {service.status ?? 'status not published'}
                </Badge>
              </div>
            )}
            {service?.nextRejectionCode === undefined ? null : (
              <p className="text-xs text-destructive">
                {service.nextRejectionReason ?? 'No reason published'}
              </p>
            )}
            {service?.basis === undefined ? null : (
              <p className="text-[11px] text-muted-foreground">
                {service.basis}
                {service.settlementInput === false
                  ? ' · advisory only, the pass still settles in the engine'
                  : ''}
              </p>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-1">
          <p className="text-xs text-muted-foreground">
            Review the pass, then open the irrigation form.
          </p>
          {bestAction === undefined ? (
            <p className="text-sm text-muted-foreground">
              No irrigation action matches right now.
            </p>
          ) : null}
        </div>
      )}
    </ChoreWizard>
  );
}
