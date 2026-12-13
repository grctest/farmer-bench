import { useReducer, useState } from 'react';
import type { TurnContext } from '@/api/types.ts';
import { ActionWizard, PreviewPanel } from '@/components/common/game-flows';
import { MetricGauge } from '@/components/common/game-ui';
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
  stageWindow,
  waterSources,
  winterisation,
} from '@/game/water-plan';
import { initialWizard, wizardReducer } from '@/game/wizard';
import { money } from '@/lib/format';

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
  const rightText = rightOk
    ? `ok · ${season.leftMl} ML left`
    : season.limitMl === undefined
      ? 'unknown · no water-right limit reported'
      : `unknown · ${season.leftMl ?? 0} ML left of ${season.limitMl} ML`;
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
  ].filter((part): part is string => part !== undefined);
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
        </div>
      }
    />
  );

  return (
    <ActionWizard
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
      {...(bestAction === undefined ? {} : { onConfirm: confirm })}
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
                          soil {entry.soilWaterMm} mm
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
    </ActionWizard>
  );
}
