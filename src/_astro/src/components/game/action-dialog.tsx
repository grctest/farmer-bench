import { useEffect, useState } from 'react';
import type { PreviewResult } from '@/api/types.ts';
import { ErrorState } from '@/components/common/states';
import { PreviewResults } from '@/components/play/preview-results';
import { Button } from '@/components/ui/button';
import { planGameAction } from '@/game/action-catalog';
import type { GameActionView, GameChoice, GameInput } from '@/game/types';
import { useFocusTrap } from '@/hooks/use-focus-trap';

export function ActionDialog({
  action,
  choice,
  suggestions,
  preview,
  busy,
  devMode,
  onChange,
  onTarget,
  onPreview,
  onConfirm,
  onAddToPlan,
  planBlockedReason,
  error,
  hint,
  onCancel,
  onManual,
}: {
  action: GameActionView;
  choice: GameChoice;
  suggestions: Record<string, number>;
  preview: readonly PreviewResult[];
  busy: boolean;
  devMode: boolean;
  onChange: (key: string, value: unknown) => void;
  onTarget: (targetId: string) => void;
  onPreview: () => void;
  onConfirm: () => void;
  onAddToPlan?: () => void;
  planBlockedReason?: string;
  error?: unknown;
  hint?: string;
  onCancel: () => void;
  onManual?: () => void;
}) {
  const dialogRef = useFocusTrap<HTMLDivElement>(true);
  const plan = planGameAction(action, choice);
  const requiredInputs = action.inputs.filter(
    (input) => input.optional !== true,
  );
  const optionalInputs = action.inputs.filter(
    (input) => input.optional === true,
  );
  const ready =
    (action.targetEntity === undefined || choice.targetId !== undefined) &&
    requiredInputs.every((input) => {
      if (input.allowEmpty === true) return true;
      const value = choice.values[input.key];
      return value !== undefined && value !== '';
    });
  const renderInput = (input: GameInput) => (
    <GameInputControl
      key={input.key}
      input={input}
      value={choice.values[input.key]}
      suggested={suggestions[input.key]}
      onChange={(value) => onChange(input.key, value)}
    />
  );
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-auto bg-black/30 p-4">
      <div
        ref={dialogRef}
        className="mt-10 w-full max-w-xl rounded-xl border bg-background p-4 shadow-xl"
        role="dialog"
        aria-modal="true"
        aria-label={action.label}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">{action.label}</h2>
            <p className="text-sm text-muted-foreground">
              {action.description}
            </p>
            {hint === undefined ? null : (
              <p className="mt-1 rounded border border-primary/30 bg-primary/5 px-2 py-1 text-xs">
                {hint}
              </p>
            )}
          </div>
          <Button size="sm" variant="outline" onClick={onCancel}>
            Close
          </Button>
        </div>

        <div className="mt-4 space-y-3">
          {action.targets.length === 0 ? null : (
            <div className="text-sm">
              <span className="mb-1 block text-muted-foreground">
                {action.targetEntity === 'herd' ? 'Herd' : 'Field'}
              </span>
              <select
                aria-label="Target"
                className="w-full rounded border bg-background px-2 py-1"
                value={choice.targetId ?? ''}
                onChange={(event) => onTarget(event.target.value)}
              >
                {action.targets.map((target) => (
                  <option key={target.id} value={target.id}>
                    {target.label}
                    {target.detail === undefined ? '' : ` · ${target.detail}`}
                  </option>
                ))}
              </select>
              {action.targets.find((target) => target.id === choice.targetId)
                ?.detail === undefined ? null : (
                <p className="mt-1 text-xs text-muted-foreground">
                  {
                    action.targets.find(
                      (target) => target.id === choice.targetId,
                    )?.detail
                  }
                </p>
              )}
            </div>
          )}

          {requiredInputs.map(renderInput)}

          {optionalInputs.length === 0 ? null : (
            <details className="rounded border p-2">
              <summary className="cursor-pointer text-sm text-muted-foreground">
                More options ({optionalInputs.length})
              </summary>
              <div className="mt-2 space-y-3">
                {optionalInputs.map(renderInput)}
              </div>
            </details>
          )}

          <details className="rounded border p-2">
            <summary className="cursor-pointer text-sm text-muted-foreground">
              Expert: extra arguments (JSON)
            </summary>
            <div className="mt-2">
              <RawArgsEditor
                value={choice.values['__raw']}
                onChange={(value) => onChange('__raw', value)}
              />
            </div>
          </details>

          {action.inputs.length === 0 && action.targets.length === 0 ? (
            <p className="text-sm text-muted-foreground">No choices needed.</p>
          ) : null}
        </div>

        {devMode ? (
          <details className="mt-3 rounded border p-2">
            <summary className="cursor-pointer text-xs text-muted-foreground">
              Developer: underlying call
            </summary>
            <pre className="mt-1 max-h-40 overflow-auto text-[11px]">
              {JSON.stringify(plan.calls, null, 2)}
            </pre>
          </details>
        ) : null}

        <PreviewResults results={preview} />
        <ErrorState error={error} />

        <p className="mt-3 text-xs text-muted-foreground">
          This uses 1 round and submits {plan.calls.length} call
          {plan.calls.length === 1 ? '' : 's'}.
        </p>
        <div className="mt-2 flex flex-wrap gap-2">
          <Button
            size="sm"
            variant="outline"
            disabled={!ready || busy}
            data-game-action="preview"
            onClick={onPreview}
          >
            Preview
          </Button>
          <Button
            size="sm"
            disabled={!ready || busy}
            data-game-action="confirm"
            onClick={onConfirm}
          >
            Do it
          </Button>
          {onAddToPlan === undefined ? null : (
            <Button
              size="sm"
              variant="secondary"
              disabled={!ready || busy || planBlockedReason !== undefined}
              title={planBlockedReason}
              data-game-action="add-to-plan"
              onClick={onAddToPlan}
            >
              Add to plan
            </Button>
          )}
          <Button size="sm" variant="outline" onClick={onCancel}>
            Cancel
          </Button>
          {onManual === undefined ? null : (
            <Button size="sm" variant="ghost" onClick={onManual}>
              Advanced: manual mode
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

function RawArgsEditor({
  value,
  onChange,
}: {
  value: unknown;
  onChange: (value: unknown) => void;
}) {
  const serialized = JSON.stringify(value ?? {}, null, 2);
  const [text, setText] = useState(serialized);
  const [error, setError] = useState<string | undefined>(undefined);
  useEffect(() => {
    setText((current) => (current === serialized ? current : serialized));
  }, [serialized]);
  return (
    <div className="space-y-1">
      <textarea
        aria-label="Extra arguments JSON"
        className="min-h-20 w-full rounded border bg-background p-2 font-mono text-xs"
        value={text}
        onChange={(event) => {
          const next = event.target.value;
          setText(next);
          try {
            onChange(next.trim() === '' ? undefined : JSON.parse(next));
            setError(undefined);
          } catch {
            setError('Invalid JSON; the value is kept in the editor only.');
          }
        }}
      />
      {error === undefined ? null : (
        <p className="text-xs text-destructive">{error}</p>
      )}
    </div>
  );
}

function GameInputControl({
  input,
  value,
  suggested,
  onChange,
}: {
  input: GameInput;
  value: unknown;
  suggested?: number;
  onChange: (value: unknown) => void;
}) {
  if (input.kind === 'select') {
    return (
      <div className="text-sm">
        <span className="mb-1 block text-muted-foreground">{input.label}</span>
        <select
          aria-label={input.label}
          className="w-full rounded border bg-background px-2 py-1"
          value={value === undefined ? '' : String(value)}
          onChange={(event) => onChange(event.target.value)}
        >
          {input.allowEmpty === true ? <option value="">Auto</option> : null}
          {(input.options ?? []).map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        {input.hint === undefined ? null : (
          <p className="text-xs text-muted-foreground">{input.hint}</p>
        )}
        {(() => {
          const selected = (input.options ?? []).find(
            (option) => option.value === String(value),
          );
          return selected?.detail === undefined ? null : (
            <p className="text-xs text-muted-foreground">{selected.detail}</p>
          );
        })()}
      </div>
    );
  }
  if (input.kind === 'boolean') {
    return (
      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={value === true}
          onChange={(event) => onChange(event.target.checked)}
        />
        {input.label}
      </label>
    );
  }
  if (input.kind === 'number') {
    return (
      <div className="text-sm">
        <span className="mb-1 block text-muted-foreground">{input.label}</span>
        <input
          type="number"
          aria-label={input.label}
          className="w-full rounded border bg-background px-2 py-1"
          min={input.min}
          max={input.max}
          step={input.step}
          value={typeof value === 'number' ? value : ''}
          onChange={(event) =>
            onChange(
              event.target.value === ''
                ? undefined
                : Number(event.target.value),
            )
          }
        />
        {input.hint === undefined ? null : (
          <p className="text-xs text-muted-foreground">{input.hint}</p>
        )}
        {suggested === undefined ? null : (
          <button
            type="button"
            className="text-xs text-primary underline-offset-2 hover:underline"
            onClick={() => onChange(suggested)}
          >
            Use suggested {suggested}
          </button>
        )}
      </div>
    );
  }
  return (
    <div className="text-sm">
      <span className="mb-1 block text-muted-foreground">{input.label}</span>
      <input
        aria-label={input.label}
        className="w-full rounded border bg-background px-2 py-1"
        value={typeof value === 'string' ? value : ''}
        onChange={(event) => onChange(event.target.value)}
      />
      {input.hint === undefined ? null : (
        <p className="text-xs text-muted-foreground">{input.hint}</p>
      )}
    </div>
  );
}
