import { useReducer, useState } from 'react';
import type { EntityRecordView, TurnContext } from '@/api/types.ts';
import {
  type PreviewLine,
  PreviewPanel,
} from '@/components/common/game-flows';
import { Input } from '@/components/ui/input';
import { fieldChoices } from '@/game/entity-choices';
import { asRecord } from '@/game/format';
import {
  beneficialRelease,
  pestGroups,
  resistanceRisk,
  thresholdStatus,
} from '@/game/pest-plan';
import type { GameActionView } from '@/game/types';
import { initialWizard, wizardReducer } from '@/game/wizard';
import { money, titleCase } from '@/lib/format';
import { ChoreWizard } from '@/components/common/chore-wizard';

// @lat: [[operator-dashboard#Web client#Components#Pest triage wizard]]
type Scalar = string | number | boolean;
type FieldEntry = readonly [string, Scalar];

const TRIAGE_ACTION = /spray|release|beneficial|scout|trap|wildlife|control/i;
const WINDOW = /window|phi|rei|re.?entry|interval|harvest|withhold/i;
const WIND = /wind/i;
const BLOOM = /bloom|flower|pollinat/i;
const HIVE_KIND = /apiary|hive|bee|pollinat/i;

function shown(key: string, value: Scalar): string {
  if (typeof value === 'boolean') return value ? 'yes' : 'no';
  if (typeof value !== 'string' && Number.isFinite(value)) {
    if (/cents/i.test(key)) return money(value);
    if (
      /pct|percent|efficacy|share|ratio|pressure|severity|threshold/i.test(
        key,
      ) &&
      value >= 0 &&
      value <= 1
    ) {
      return `${Math.round(value * 100)}%`;
    }
    return String(Math.round(value * 100) / 100);
  }
  return String(value);
}

function entriesOf(record: EntityRecordView | undefined): FieldEntry[] {
  return Object.entries(asRecord(record?.fields)) as FieldEntry[];
}

function findEntry(
  entries: readonly FieldEntry[],
  pattern: RegExp,
): FieldEntry | undefined {
  return entries.find(([key]) => pattern.test(key));
}

function bestAction(
  actions: readonly GameActionView[],
): GameActionView | undefined {
  return actions
    .filter((action) => TRIAGE_ACTION.test(action.toolName))
    .find((action) => action.available);
}

export function PestTriageWizard({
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
  const groups = pestGroups(context.records);
  const [fieldId, setFieldId] = useState<string | undefined>(fields[0]?.id);
  const [recordKey, setRecordKey] = useState<string | undefined>();
  const [query, setQuery] = useState('');

  const field = fields.find((entry) => entry.id === fieldId);
  const flat = groups.flatMap((group) =>
    group.records.map((entry) => ({ ...entry, group: group.kind })),
  );
  const needle = query.trim().toLowerCase();
  const visible = flat.filter(
    (entry) =>
      needle === '' ||
      `${entry.group} ${entry.id} ${entry.label ?? ''} ${Object.keys(entry.fields).join(' ')}`
        .toLowerCase()
        .includes(needle),
  );
  const selected = flat.find(
    (entry) => `${entry.group}:${entry.id}` === recordKey,
  );
  const selectedRecord = context.records.find(
    (record) => selected !== undefined && record.id === selected.id,
  );
  const entries = entriesOf(selectedRecord);
  const threshold = thresholdStatus({
    ...(selected?.fields ?? {}),
    ...Object.fromEntries(entries),
  });

  const targetIds =
    selected === undefined
      ? []
      : [
          selected.id,
          ...Object.entries(selected.fields)
            .filter(([key]) => /target|pest|species|problem/i.test(key))
            .map(([, value]) => String(value)),
        ];
  const resistance = resistanceRisk(context.records).filter(
    (risk) => risk.warn && targetIds.includes(risk.target),
  );
  const resistanceTop = resistance[0];
  const windowEntry = findEntry(entries, WINDOW);
  const today = asRecord(context.weather.today);
  const wind = Object.entries(today).find(
    ([key, value]) =>
      WIND.test(key) && typeof value === 'number' && Number.isFinite(value),
  );
  const windLine =
    wind === undefined
      ? undefined
      : `Wind ${wind[1]}${/ms|m\/s/i.test(wind[0]) ? ' m/s' : ''}`;

  const releases = beneficialRelease(context.records);
  const sprayValues: string[] = [];
  const costEntry = entries.find(
    ([key, value]) =>
      typeof value === 'number' && /cost.*acre|cents.*acre/i.test(key),
  );
  if (costEntry !== undefined) {
    sprayValues.push(`Cost ${money(Number(costEntry[1]))}/ac`);
  }
  const efficacyEntry = findEntry(entries, /efficacy/i);
  if (efficacyEntry !== undefined) {
    sprayValues.push(`Efficacy ${shown(efficacyEntry[0], efficacyEntry[1])}`);
  }
  const lossEntry = entries.find(
    ([key, value]) =>
      typeof value === 'number' && /max.*loss|loss.*pct|yield.*loss/i.test(key),
  );
  if (lossEntry !== undefined) {
    sprayValues.push(`Max loss ${shown(lossEntry[0], lossEntry[1])}`);
  }
  if (resistanceTop !== undefined) {
    sprayValues.push(`Resistance risk ${resistanceTop.count} modes`);
  }

  const beneficialValues: string[] = [];
  for (const card of releases.filter(
    (release) =>
      release.targets.includes(selected?.id ?? '') ||
      release.targets.some((target) => targetIds.includes(target)),
  )) {
    if (card.centsPerAcre !== undefined && card.acres !== undefined) {
      beneficialValues.push(
        `${money(card.centsPerAcre)}/ac x ${card.acres} ac = ${money(card.totalCents)}`,
      );
    } else if (card.totalCents !== undefined) {
      beneficialValues.push(money(card.totalCents));
    }
  }

  const waitValues: string[] = [];
  const damageEntry = entries.find(
    ([key, value]) =>
      typeof value === 'number' && /damage.*cents|loss.*cents/i.test(key),
  );
  if (damageEntry !== undefined) {
    waitValues.push(`Damage ${money(Number(damageEntry[1]))}`);
  }

  const bloom =
    (field !== undefined &&
      BLOOM.test(`${field.crop ?? ''} ${field.stage ?? ''}`)) ||
    entries.some(
      ([key, value]) =>
        BLOOM.test(key) || (typeof value === 'string' && BLOOM.test(value)),
    );
  const notes: string[] = [];
  if (bloom) {
    const hives =
      context.desks?.apiary !== undefined ||
      context.records.some((record) => HIVE_KIND.test(record.kind));
    notes.push(
      hives
        ? 'Spraying during bloom can harm pollinators; hives are on or near this farm.'
        : 'Spraying during bloom can harm pollinators.',
    );
  }
  if (resistanceTop !== undefined) {
    notes.push(
      `Repeated modes (${resistanceTop.modes.join(', ')}) select for resistance; rotate chemistry.`,
    );
  }

  const action = bestAction(actions);
  const confirm =
    action === undefined
      ? undefined
      : (): void => {
          const prefill: Record<string, unknown> = {};
          const fieldKey = action.propertyKeys.find((key) =>
            /field/i.test(key),
          );
          if (fieldKey !== undefined && field !== undefined) {
            prefill[fieldKey] = field.id;
          }
          const pestKey = action.propertyKeys.find((key) =>
            /pest|target|problem|species/i.test(key),
          );
          if (pestKey !== undefined && selected !== undefined) {
            prefill[pestKey] = selected.id;
          }
          onOpenAction(
            action.id,
            prefill,
            action.targetEntity === 'field' ? field?.id : undefined,
          );
          onClose();
        };

  const canNext =
    state.step === 0 ? field !== undefined : selected !== undefined;

  const lines: PreviewLine[] = [];
  if (field !== undefined) {
    lines.push({
      label: 'Field',
      value: `${field.id} · ${field.crop ?? 'fallow'} · ${field.acres} ac`,
    });
  }
  if (selected !== undefined) {
    lines.push({ label: 'Problem', value: `${selected.group} ${selected.id}` });
  }
  lines.push({
    label: 'Threshold',
    value: threshold.text,
    tone:
      threshold.status === 'above'
        ? 'danger'
        : threshold.status === 'near'
          ? 'warning'
          : threshold.status === 'below'
            ? 'success'
            : 'muted',
  });
  if (resistanceTop !== undefined) {
    lines.push({
      label: 'Resistance',
      value: resistanceTop.text,
      tone: 'warning',
    });
  }
  if (windowEntry !== undefined) {
    lines.push({
      label: titleCase(windowEntry[0]),
      value: shown(windowEntry[0], windowEntry[1]),
      tone: 'info',
    });
  }
  if (windLine !== undefined) {
    lines.push({ label: 'Weather', value: windLine, tone: 'info' });
  }

  const treatment = [
    { label: 'Spray', values: sprayValues },
    { label: 'Beneficial', values: beneficialValues },
    { label: 'Wait', values: waitValues },
  ];

  return (
    <ChoreWizard
      roundsLeft={context.session.roundsLeft}
      title="Pest triage"
      steps={[
        { id: 'field', label: 'Field' },
        { id: 'problem', label: 'Problem' },
        { id: 'review', label: 'Review' },
      ]}
      activeStep={state.step}
      stage={state.stage}
      onNext={() => dispatch('next')}
      onBack={() => dispatch('back')}
      {...(confirm === undefined ? {} : { onConfirm: confirm })}
      onClose={onClose}
      canNext={canNext}
      confirmLabel="Open treatment form"
      closeLabel="Close"
      preview={
        <PreviewPanel
          title="Triage review"
          state="estimate"
          lines={lines}
          note="Values come from reported records only; nothing is projected."
          footer={
            <div className="space-y-2">
              <div>
                <h4 className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                  Treatment comparison
                </h4>
                <ul className="space-y-0.5 text-xs">
                  {treatment.map((row) => (
                    <li
                      key={row.label}
                      className="flex flex-wrap items-baseline gap-2"
                    >
                      <span className="font-medium">{row.label}</span>
                      {row.values.length === 0 ? (
                        <span className="text-muted-foreground">
                          No values reported.
                        </span>
                      ) : (
                        row.values.map((value) => (
                          <span
                            key={value}
                            className="rounded bg-muted px-1.5 py-0.5 tabular-nums"
                          >
                            {value}
                          </span>
                        ))
                      )}
                    </li>
                  ))}
                </ul>
              </div>
              {notes.length === 0 ? null : (
                <ul className="space-y-0.5 text-[11px] text-muted-foreground">
                  {notes.map((note) => (
                    <li key={note}>{note}</li>
                  ))}
                </ul>
              )}
              <p className="text-[11px] text-muted-foreground">
                {action === undefined
                  ? 'No matching action is available; review only.'
                  : `Opens: ${action.label}`}
              </p>
            </div>
          }
        />
      }
    >
      {state.step === 0 ? (
        <div className="space-y-1">
          <p className="text-xs text-muted-foreground">
            Pick the field to triage.
          </p>
          {fields.length === 0 ? (
            <p className="text-sm text-muted-foreground">No fields reported.</p>
          ) : (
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
                    {entry.stage === undefined ? null : (
                      <span className="text-muted-foreground">
                        {entry.stage}
                      </span>
                    )}
                    <span className="ml-auto tabular-nums">
                      {entry.acres} ac
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : state.step === 1 ? (
        <div className="space-y-2">
          <p className="text-xs text-muted-foreground">
            Pick the pest, weed, wildlife, or beneficial problem.
          </p>
          <Input
            aria-label="Search pest problems"
            placeholder="Search problems…"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          {visible.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No pest records match.
            </p>
          ) : (
            <div className="max-h-72 space-y-2 overflow-auto">
              {groups.map((group) => {
                const grouped = visible.filter(
                  (entry) => entry.group === group.kind,
                );
                if (grouped.length === 0) return null;
                return (
                  <section key={group.kind} aria-label={titleCase(group.kind)}>
                    <h4 className="mb-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                      {titleCase(group.kind)} ({grouped.length})
                    </h4>
                    <ul className="space-y-0.5">
                      {grouped.map((entry) => {
                        const key = `${entry.group}:${entry.id}`;
                        const pressure = Object.entries(entry.fields).find(
                          ([name]) => /pressure|level|infestation/i.test(name),
                        );
                        return (
                          <li key={key}>
                            <button
                              type="button"
                              aria-pressed={key === recordKey}
                              onClick={() => setRecordKey(key)}
                              className="flex w-full flex-wrap items-baseline gap-2 rounded px-2 py-1 text-left text-xs hover:bg-muted aria-pressed:bg-muted"
                            >
                              <span className="font-mono">{entry.id}</span>
                              {entry.label === undefined ? null : (
                                <span className="text-muted-foreground">
                                  {entry.label}
                                </span>
                              )}
                              {pressure === undefined ? null : (
                                <span className="ml-auto tabular-nums">
                                  {titleCase(pressure[0])}{' '}
                                  {shown(pressure[0], pressure[1])}
                                </span>
                              )}
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </section>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <p className="text-xs text-muted-foreground">
          Review the reported threshold, resistance, and treatment values before
          opening a form.
        </p>
      )}
    </ChoreWizard>
  );
}
