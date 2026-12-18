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
  const [mm, setMm] = useState(12);
  const [source, setSource] = useState<SourceKind | undefined>();

  const field = fields.find((entry) => entry.id === fieldId);
  const fieldRow = fieldRecord(context.fields, fieldId);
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
  const hasWell = sourceRows.some((row) => row.kind === 'well');
  const hasRiver = sourceRows.some((row) => row.kind === 'river');
  const activeSource =
    source ?? (hasWell ? 'well' : hasRiver ? 'river' : undefined);
  const sourceRowsFor = sourceRows.filter((row) => row.kind === activeSource);
  const lpm =
    activeSource === undefined
      ? undefined
      : (budgetFlowLpm(budget, activeSource) ??
        sumPresent(sourceRowsFor.map((row) => row.lpm)) ??
        (activeSource === 'well' ? wellLpm : undefined));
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

  const estimate = irrigationEstimate({
    mm,
    ...(field === undefined ? {} : { acres: field.acres }),
    ...(lpm === undefined ? {} : { lpm }),
    ...(kwhPerMl === undefined ? {} : { kwhPerMl }),
    ...(centsPerKwh === undefined ? {} : { centsPerKwh }),
  });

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
        ? `unknown · ${field.id} is not trafficable`
        : `ok · ${field.id}`;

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
    if (mmKey !== undefined) prefill[mmKey] = mm;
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
      </div>
    );

  const preview = (
    <PreviewPanel
      state="estimate"
      lines={[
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
                  service.sourceId,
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
                value: `${service.nextRejectionCode} - ${service.nextRejectionReason ?? 'no reason published'}`,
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
        { label: 'Depth', value: `${mm} mm` },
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
                {zoneRows.map((zone) => (
                  <li key={zone.id} className="tabular-nums">
                    <span className="font-mono">{zone.id}</span>: soil water{' '}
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
              label={`Drought · ${drought.source ?? 'reported'}`}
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
              <p className="font-medium">
                The engine refuses this pass: {service?.nextRejectionCode}
              </p>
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
            ? mm > 0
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
                      <span className="font-mono">{entry.id}</span>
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
          <div className="space-y-1">
            <label className={LABEL} htmlFor="irrigation-pass-mm">
              Depth (mm)
            </label>
            <input
              id="irrigation-pass-mm"
              type="range"
              min={0}
              max={100}
              step={1}
              value={mm}
              onChange={(event) => setMm(Number(event.target.value))}
              className="w-full"
            />
            <Input
              type="number"
              min={0}
              max={100}
              value={mm}
              aria-label="Irrigation depth in millimetres"
              onChange={(event) => {
                const next = Number(event.target.value);
                setMm(
                  Number.isFinite(next) ? Math.max(0, Math.min(100, next)) : 0,
                );
              }}
            />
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
                        At {mm} mm
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {zoneRows.map((zone) => {
                      const litres = irrigationEstimate({
                        mm,
                        acres: zone.acres,
                      }).litres;
                      return (
                        <tr key={zone.id} className="border-b border-border/50">
                          <th
                            scope="row"
                            className="py-0.5 text-left font-normal"
                          >
                            <span className="font-mono">{zone.id}</span>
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
                No well or river source is reported in records.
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
                        <span className="font-mono">{option.id}</span>
                        <span className="ml-1 text-muted-foreground">
                          {option.sourceType}
                        </span>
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
          {pivotPct === undefined ? null : (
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
                <span className="font-mono">{service.sourceId}</span>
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
                {service.nextRejectionCode}:{' '}
                {service.nextRejectionReason ?? 'no reason published'}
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
