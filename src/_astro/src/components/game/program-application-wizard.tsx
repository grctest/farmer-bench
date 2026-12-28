import { useReducer, useState } from 'react';
import type { TurnContext } from '@/api/types.ts';
import { ChoreWizard } from '@/components/common/chore-wizard';
import { PreviewPanel } from '@/components/common/game-flows';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { asRecord } from '@/game/format';
import { programChoices, programPlan } from '@/game/program-plan';
import type { GameActionView } from '@/game/types';
import { initialWizard, wizardReducer } from '@/game/wizard';

// @lat: [[web-client#Web client#Components#Program application wizard]]
const ACTION = /program|certif|applic|enroll|verify|audit/i;
const PREFILL = /program|application|certif|policy|contract/;

interface FieldOption {
  readonly id: string;
  readonly acres?: number;
}

function fieldOptions(context: TurnContext): FieldOption[] {
  return context.fields.map((raw, index) => {
    const record = asRecord(raw);
    const id =
      typeof record['fieldId'] === 'string'
        ? record['fieldId']
        : typeof record['id'] === 'string'
          ? record['id']
          : `field-${index + 1}`;
    const acres =
      typeof record['acres'] === 'number' && Number.isFinite(record['acres'])
        ? record['acres']
        : undefined;
    return { id, ...(acres === undefined ? {} : { acres }) };
  });
}

export function ProgramApplicationWizard({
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
  const programs = programChoices(context.records);
  const fields = fieldOptions(context);
  const [programId, setProgramId] = useState<string | undefined>(
    programs[0]?.id,
  );
  const [fieldId, setFieldId] = useState<string | undefined>();
  const [acres, setAcres] = useState<number | undefined>();
  const program = programs.find((entry) => entry.id === programId);

  const candidates = actions.filter((entry) =>
    ACTION.test(`${entry.toolName} ${entry.label}`),
  );
  const action = candidates.find((entry) => entry.available) ?? candidates[0];
  const plan = programPlan({
    program,
    ...(acres === undefined ? {} : { acres }),
    ...(action === undefined ? {} : { action }),
    records: context.records,
    ...(fieldId === undefined ? {} : { fieldId }),
    currentDay: context.session.day,
  });
  const canNext =
    state.step === 0
      ? program !== undefined
      : state.step === 1
        ? acres !== undefined && acres > 0
        : action !== undefined;

  const confirm = (): void => {
    if (action === undefined || program === undefined) return;
    const key = action.propertyKeys.find((entry) => PREFILL.test(entry));
    onOpenAction(action.id, key === undefined ? {} : { [key]: program.id });
    onClose();
  };

  return (
    <ChoreWizard
      roundsLeft={context.session.roundsLeft}
      title="Program application"
      steps={[
        { id: 'program', label: 'Program' },
        { id: 'acres', label: 'Acres' },
        { id: 'review', label: 'Review' },
      ]}
      activeStep={state.step}
      stage={state.stage}
      onNext={() => dispatch('next')}
      onBack={() => dispatch('back')}
      {...(action === undefined ? {} : { onConfirm: confirm })}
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
          note={
            action === undefined
              ? 'No matching program action is available right now, so the application cannot be opened.'
              : `${action.label} opens with the program prefilled. The engine settles the real terms.`
          }
          footer={
            <div className="space-y-1 text-[11px]">
              {plan.warnings.map((warning) => (
                <p key={warning} className="text-destructive">
                  {warning}
                </p>
              ))}
              <div>
                <p className="font-medium">Checklist</p>
                <ul className="list-disc pl-4 text-muted-foreground">
                  {(plan.checklistStatus ?? []).map((item) => (
                    <li key={item.label}>
                      {item.label} —{' '}
                      <span
                        className={
                          item.status === 'missing'
                            ? 'text-destructive'
                            : 'text-muted-foreground'
                        }
                      >
                        {item.status}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          }
        />
      }
    >
      {state.step === 0 ? (
        <div className="space-y-1">
          <p className="text-xs text-muted-foreground">
            Pick the program, certification or contract to apply for.
          </p>
          {programs.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No program records yet.
            </p>
          ) : (
            <ul className="space-y-0.5">
              {programs.map((entry) => (
                <li key={`${entry.kind}:${entry.id}`}>
                  <button
                    type="button"
                    aria-pressed={entry.id === programId}
                    onClick={() => setProgramId(entry.id)}
                    className="flex w-full flex-wrap items-baseline gap-2 rounded px-2 py-1 text-left text-xs hover:bg-muted aria-pressed:bg-muted"
                  >
                    <span className="font-mono">{entry.id}</span>
                    {entry.label === entry.id ? null : (
                      <span className="text-muted-foreground">
                        {entry.label}
                      </span>
                    )}
                    <span className="text-muted-foreground">{entry.kind}</span>
                    {entry.status === undefined ? null : (
                      <Badge variant="outline" className="ml-auto">
                        {entry.status}
                      </Badge>
                    )}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : state.step === 1 ? (
        <div className="space-y-1">
          <p className="text-xs text-muted-foreground">
            Pick the field the application covers, or type the acreage.
          </p>
          {fields.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No fields yet; type the acreage below.
            </p>
          ) : (
            <ul className="space-y-0.5">
              {fields.map((entry) => (
                <li key={entry.id}>
                  <button
                    type="button"
                    aria-pressed={entry.id === fieldId}
                    onClick={() => {
                      setFieldId(entry.id);
                      setAcres(entry.acres);
                    }}
                    className="flex w-full flex-wrap items-baseline gap-2 rounded px-2 py-1 text-left text-xs hover:bg-muted aria-pressed:bg-muted"
                  >
                    <span className="font-mono">{entry.id}</span>
                    <span className="ml-auto tabular-nums">
                      {entry.acres === undefined
                        ? 'acres not published'
                        : `${entry.acres} ac`}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          <div className="flex items-center gap-2 pt-1 text-xs">
            Acres
            <Input
              type="number"
              min={0}
              aria-label="Application acres"
              className="w-28"
              value={acres ?? ''}
              onChange={(event) => {
                const value = event.target.valueAsNumber;
                setAcres(Number.isFinite(value) ? value : undefined);
              }}
            />
          </div>
        </div>
      ) : (
        <div className="space-y-1">
          <p className="text-xs text-muted-foreground">
            Review the application preview, then open the form.
          </p>
          {action === undefined ? (
            <p className="text-sm text-muted-foreground">
              No program action matches this application.
            </p>
          ) : null}
        </div>
      )}
    </ChoreWizard>
  );
}
