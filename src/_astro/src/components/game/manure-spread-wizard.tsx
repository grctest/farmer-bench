import { useReducer, useState } from 'react';
import type { TurnContext } from '@/api/types.ts';
import { PreviewPanel } from '@/components/common/game-flows';
import { Button } from '@/components/ui/button';
import { fieldChoices, herdChoices } from '@/game/entity-choices';
import { asRecord } from '@/game/format';
import {
  carryPreviewedArgs,
  manurePlan,
  mmpStatus,
  nutrientPreview,
  setbackChecks,
  spreadWindow,
  storageGauges,
} from '@/game/manure-plan';
import type { GameActionView } from '@/game/types';
import { initialWizard, wizardReducer } from '@/game/wizard';
import { ChoreWizard } from '@/components/common/chore-wizard';

// @lat: [[operator-dashboard#Web client#Components#Manure spread wizard]]
function numericField(
  fields: Readonly<Record<string, unknown>>,
  pattern: RegExp,
): number | undefined {
  for (const [key, value] of Object.entries(fields)) {
    if (!pattern.test(key)) continue;
    const number = typeof value === 'number' ? value : Number(value);
    if (Number.isFinite(number)) return number;
  }
  return undefined;
}

export function ManureSpreadWizard({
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
  const [state, dispatch] = useReducer(wizardReducer, initialWizard(2));
  const fields = fieldChoices(context);
  const herds = herdChoices(context);
  const storages = storageGauges(context.records);
  const [fieldId, setFieldId] = useState<string | undefined>(fields[0]?.id);
  const [herdId, setHerdId] = useState<string | undefined>(herds[0]?.id);
  const [storageId, setStorageId] = useState<string | undefined>(
    storages[0]?.id,
  );
  const [tonnes, setTonnes] = useState(10);
  const [applyAnyway, setApplyAnyway] = useState(false);
  const [waterSetbackM, setWaterSetbackM] = useState('');
  const [houseSetbackM, setHouseSetbackM] = useState('');
  const field = fields.find((entry) => entry.id === fieldId);
  const herd = herds.find((entry) => entry.id === herdId);
  const storage = storages.find((entry) => entry.id === storageId);
  const mmp = mmpStatus(context.records);
  const action = actions.find((entry) => entry.toolName === 'apply_manure');
  const fieldRecord = asRecord(
    context.fields.find(
      (raw) =>
        asRecord(raw)['id'] === fieldId || asRecord(raw)['fieldId'] === fieldId,
    ),
  );
  const storageRecord = context.records.find((entry) => entry.id === storageId);
  const nutrients = nutrientPreview({
    tonnes,
    ...(storageRecord === undefined
      ? {}
      : {
          n: numericField(storageRecord.fields ?? {}, /^n$|nitrogen/i),
          p: numericField(storageRecord.fields ?? {}, /^p|phosph/i),
          k: numericField(storageRecord.fields ?? {}, /^k|potassium/i),
        }),
  });
  // Setback distances are not published on the field record: take them from
  // the player's map read, in metres, and keep them labelled as entered.
  const waterM = Number(waterSetbackM);
  const houseM = Number(houseSetbackM);
  const setbackFields = {
    ...fieldRecord,
    ...(waterSetbackM.trim() !== '' && Number.isFinite(waterM)
      ? { waterSetbackM: waterM }
      : {}),
    ...(houseSetbackM.trim() !== '' && Number.isFinite(houseM)
      ? { houseSetbackM: houseM }
      : {}),
  };
  const setbacks = setbackChecks(setbackFields);
  const winter = spreadWindow(fieldRecord);
  const agronomicCap = numericField(
    fieldRecord,
    /agronomic|rate.?cap|nitrogen.?limit/i,
  );
  const plan = manurePlan({
    ...(fieldId === undefined ? {} : { fieldId }),
    ...(field === undefined ? {} : { acres: field.acres }),
    tonnes,
    ...(storage === undefined ? {} : { storage }),
    ...(mmp === undefined ? {} : { mmp }),
    currentDay: context.session.day,
    ...(action === undefined ? {} : { action }),
    setbacks,
    nutrients,
    windowWarnings: winter,
  });
  const blocked = plan.blockedReason !== undefined && !applyAnyway;
  const canNext =
    state.step === 0
      ? field !== undefined
      : tonnes > 0 && action !== undefined && herd !== undefined && !blocked;

  const confirm = (): void => {
    if (
      action === undefined ||
      field === undefined ||
      herd === undefined ||
      (plan.blockedReason !== undefined && !applyAnyway)
    ) {
      return;
    }
    const prefill: Record<string, unknown> = {};
    const pick = (pattern: RegExp, value: unknown): void => {
      const key = action.propertyKeys.find((entry) => pattern.test(entry));
      if (key !== undefined) prefill[key] = value;
    };
    pick(/^(field_id|fieldId)$/, field.id);
    pick(/^(herd_id|herdId)$/, herd.id);
    pick(/^(manure_kg|manureKg|kg)$/, Math.round(tonnes * 1000));
    pick(
      /^(application_method|applicationMethod|method)$/,
      'incorporated_within_1_to_4_days',
    );
    // Keep the checks the preview read: snow cover and frozen ground carry
    // into the form under the tool's own names.
    Object.assign(
      prefill,
      carryPreviewedArgs(action.propertyKeys, setbackFields),
    );
    onOpenAction(action.id, prefill, field.id);
    onClose();
  };

  return (
    <ChoreWizard
      roundsLeft={context.session.roundsLeft}
      title="Spread manure"
      steps={[
        { id: 'field', label: 'Field' },
        { id: 'amount', label: 'Amount' },
      ]}
      activeStep={state.step}
      stage={state.stage}
      onNext={() => dispatch('next')}
      onBack={() => dispatch('back')}
      onConfirm={confirm}
      onClose={onClose}
      canNext={canNext}
      confirmLabel="Open application form"
      closeLabel="Close"
      preview={
        <PreviewPanel
          state="estimate"
          lines={plan.lines.map((line) => ({
            label: line.label,
            value: line.value,
            ...(line.tone === undefined ? {} : { tone: line.tone }),
          }))}
          note="The form opens with this field and herd selected, and carries the snow cover and frozen-ground values the preview read. Nutrient totals are estimates; the engine records the application."
          footer={
            plan.warnings.length === 0 ? null : (
              <ul className="space-y-0.5 text-[11px] text-destructive">
                {plan.warnings.map((warning) => (
                  <li key={warning}>{warning}</li>
                ))}
              </ul>
            )
          }
        />
      }
    >
      {state.step === 0 ? (
        <div className="space-y-1">
          <p className="text-xs text-muted-foreground">
            Pick the receiving field.
          </p>
          <ul className="space-y-0.5">
            {fields.map((entry) => (
              <li key={entry.id}>
                <button
                  type="button"
                  aria-pressed={entry.id === fieldId}
                  onClick={() => setFieldId(entry.id)}
                  className="flex w-full flex-wrap items-baseline gap-2 rounded px-2 py-1 text-left text-xs hover:bg-muted aria-pressed:bg-muted"
                >
                  <span className="font-mono">{entry.id}</span>
                  <span>{entry.crop ?? 'fallow'}</span>
                  <span className="ml-auto tabular-nums">{entry.acres} ac</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : state.step === 1 ? (
        <div className="space-y-2">
          <p className="text-xs text-muted-foreground">
            Choose the herd producing the manure, an optional storage source,
            and the amount.
          </p>
          <label className="block text-sm">
            <span className="mb-1 block text-muted-foreground">
              Source herd
            </span>
            <select
              aria-label="Source herd"
              className="w-full rounded border bg-background px-2 py-1"
              value={herdId ?? ''}
              onChange={(event) => setHerdId(event.target.value)}
            >
              {herds.length === 0 ? <option value="">(no herds)</option> : null}
              {herds.map((entry) => (
                <option key={entry.id} value={entry.id}>
                  {entry.id}
                  {entry.species === undefined ? '' : ` · ${entry.species}`}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm">
            <span className="mb-1 block text-muted-foreground">
              Storage source
            </span>
            <select
              aria-label="Storage source"
              className="w-full rounded border bg-background px-2 py-1"
              value={storageId ?? ''}
              onChange={(event) =>
                setStorageId(event.target.value || undefined)
              }
            >
              <option value="">(none)</option>
              {storages.map((entry) => (
                <option key={entry.id} value={entry.id}>
                  {entry.id}
                  {entry.fillPct === undefined ? '' : ` · ${entry.fillPct}%`}
                </option>
              ))}
            </select>
          </label>
          <label className="flex items-center gap-2 text-sm">
            Amount (tonnes)
            <input
              type="number"
              aria-label="Amount in tonnes"
              min={1}
              max={500}
              value={tonnes}
              onChange={(event) =>
                setTonnes(Math.max(1, Number(event.target.value) || 1))
              }
              className="w-24 rounded border bg-background px-2 py-1"
            />
          </label>
          <div className="flex flex-wrap gap-1">
            {[10, 25, 50, 100].map((value) => (
              <Button
                key={value}
                size="sm"
                variant={tonnes === value ? 'default' : 'outline'}
                onClick={() => setTonnes(value)}
              >
                {value} t
              </Button>
            ))}
          </div>
          <p className="text-[11px] text-muted-foreground">
            The form submits kilograms: 1 t = 1,000 kg.
          </p>
          <div className="space-y-1 rounded border p-2 text-[11px]">
            <p className="font-medium uppercase tracking-wide text-muted-foreground">
              Pre-commit gates
            </p>
            <p className="font-medium">Setbacks</p>
            <div className="flex flex-wrap items-center gap-2">
              <label className="flex items-center gap-1">
                Water / well (m)
                <input
                  type="number"
                  min={0}
                  aria-label="Distance to water or well in metres"
                  className="w-20 rounded border bg-background px-1 py-0.5"
                  value={waterSetbackM}
                  onChange={(event) => setWaterSetbackM(event.target.value)}
                />
              </label>
              <label className="flex items-center gap-1">
                House (m)
                <input
                  type="number"
                  min={0}
                  aria-label="Distance to the nearest house in metres"
                  className="w-20 rounded border bg-background px-1 py-0.5"
                  value={houseSetbackM}
                  onChange={(event) => setHouseSetbackM(event.target.value)}
                />
              </label>
            </div>
            {setbacks.length === 0 ? (
              <p className="text-muted-foreground">
                Enter a distance to check it; the field record does not publish
                setbacks. The engine still checks them when the application
                runs.
              </p>
            ) : (
              <ul className="space-y-0.5">
                {setbacks.map((row, index) => (
                  <li
                    key={`${row.label}-${index}`}
                    className={
                      row.status === 'warn'
                        ? 'text-destructive'
                        : row.status === 'unknown'
                          ? 'text-muted-foreground'
                          : ''
                    }
                  >
                    {row.label} - {row.distanceM ?? '?'} m -{' '}
                    {row.status === 'ok'
                      ? 'pass'
                      : row.status === 'warn'
                        ? `fail, needs ${row.minM ?? '?'} m`
                        : 'unknown rule'}
                  </li>
                ))}
              </ul>
            )}
            <p>
              <span className="font-medium">Winter status:</span>{' '}
              {winter.length === 0
                ? 'no winter restriction reported for this field.'
                : winter.join(' ')}
            </p>
            <p>
              <span className="font-medium">Agronomic rate cap:</span>{' '}
              {agronomicCap === undefined
                ? 'not published for this field.'
                : `${agronomicCap}`}
            </p>
          </div>
          {plan.blockedReason === undefined ? null : (
            <div className="space-y-1 text-[11px]">
              <p role="alert" className="text-destructive">
                Cannot apply: {plan.blockedReason} Pick another field or widen
                the buffer.
              </p>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={applyAnyway}
                  onChange={(event) => setApplyAnyway(event.target.checked)}
                />
                Apply anyway - the engine reduces efficacy and records a
                violation.
              </label>
            </div>
          )}
        </div>
      ) : null}
    </ChoreWizard>
  );
}
