import { type FocusEvent, useState } from 'react';
import {
  List,
  type ListImperativeAPI,
  type RowComponentProps,
  useDynamicRowHeight,
  useListRef,
} from 'react-window';
import { isDefined } from 'remeda';
import { match } from 'ts-pattern';
import { Button } from '@/components/ui/button';
import type { GameInput, GameOption } from '@/game/types';
import { money } from '@/lib/format';

// @lat: [[web-client#Web client#Components#Action input controls]]
function InputLabel({ input }: { input: GameInput }) {
  return (
    <span className="mb-1 flex flex-wrap items-baseline gap-1.5 text-muted-foreground">
      <span>{input.label}</span>
      {input.optional === true ? (
        <span className="rounded bg-muted px-1 text-[10px] uppercase tracking-wide">
          optional
        </span>
      ) : input.allowEmpty === true ? (
        <span className="rounded bg-muted px-1 text-[10px] uppercase tracking-wide">
          auto if blank
        </span>
      ) : (
        <span aria-hidden="true" className="text-destructive">
          *
        </span>
      )}
      {input.unit === undefined ? null : (
        <span className="text-[10px] uppercase tracking-wide">
          ({input.unit})
        </span>
      )}
    </span>
  );
}

function generatedHint(input: GameInput): string | undefined {
  return match(input.kind)
    .with('number', () => {
      const range =
        input.min !== undefined && input.max !== undefined
          ? `${input.min} to ${input.max}`
          : input.min !== undefined
            ? `${input.min} or more`
            : input.max !== undefined
              ? `up to ${input.max}`
              : undefined;
      const parts = [
        input.integer === true ? 'Whole number' : 'Number',
        range,
        input.unit,
      ].filter(isDefined);
      return parts.join(' · ');
    })
    .with('select', () => {
      const count = input.options?.length ?? 0;
      return count === 0
        ? undefined
        : `Choose one of ${count} option${count === 1 ? '' : 's'}.`;
    })
    .with('multiselect', () => 'Tick every option that applies.')
    .with('list', () => 'Comma-separated values.')
    .with('boolean', () => 'On or off.')
    .with('text', () => undefined)
    .exhaustive();
}

export function inputHintText(input: GameInput): string | undefined {
  return input.hint ?? generatedHint(input);
}

function inputDefaultText(input: GameInput): string | undefined {
  if (input.defaultValue === undefined) return undefined;
  if (input.kind === 'boolean') {
    return `Default: ${input.defaultValue === true ? 'on' : 'off'}`;
  }
  const label =
    input.kind === 'select'
      ? (input.options?.find(
          (option) => option.value === String(input.defaultValue),
        )?.label ?? String(input.defaultValue))
      : String(input.defaultValue);
  return `Default: ${label}`;
}

function InputHint({ input }: { input: GameInput }) {
  const hint = inputHintText(input);
  const fallback = inputDefaultText(input);
  const example =
    input.example === undefined ? undefined : `e.g. ${input.example}`;
  const blank =
    input.blankBehavior === undefined
      ? undefined
      : `If blank: ${input.blankBehavior}`;
  if (
    hint === undefined &&
    fallback === undefined &&
    example === undefined &&
    blank === undefined
  ) {
    return null;
  }
  return (
    <>
      {hint === undefined ? null : (
        <p className="text-xs text-muted-foreground">{hint}</p>
      )}
      {example === undefined && fallback === undefined ? null : (
        <p className="text-[11px] text-muted-foreground">
          {[example, fallback].filter(Boolean).join(' · ')}
        </p>
      )}
      {blank === undefined ? null : (
        <p className="text-[11px] text-muted-foreground">{blank}</p>
      )}
    </>
  );
}

function InputError({
  error,
  warning,
}: {
  error?: string | undefined;
  warning?: string | undefined;
}) {
  if (error !== undefined) {
    return (
      <p role="alert" className="text-xs text-destructive">
        {error}
      </p>
    );
  }
  if (warning !== undefined) {
    return (
      <p role="status" className="text-xs text-warning">
        {warning}
      </p>
    );
  }
  return null;
}

function groupOptions(
  options: readonly GameOption[],
): [string, GameOption[]][] {
  const groups = new Map<string, GameOption[]>();
  for (const option of options) {
    const group = option.group ?? '';
    groups.set(group, [...(groups.get(group) ?? []), option]);
  }
  return [...groups.entries()];
}

function keepFocusedRowVisible(listRef: {
  readonly current: ListImperativeAPI | null;
}): (event: FocusEvent<HTMLElement>) => void {
  return (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const position = target
      .closest('[aria-posinset]')
      ?.getAttribute('aria-posinset');
    if (position === null || position === undefined) return;
    const index = Number(position) - 1;
    if (Number.isInteger(index) && index >= 0) {
      listRef.current?.scrollToRow({ index });
    }
  };
}

type MultiEntry = {
  readonly option: GameOption;
  readonly group: string;
  readonly first: boolean;
};

type MultiOptionRowProps = {
  entries: readonly MultiEntry[];
  checked: readonly string[];
  onToggle: (option: GameOption, checked: boolean) => void;
};

function MultiOptionRow({
  index,
  entries,
  checked,
  onToggle,
  style,
  ariaAttributes,
}: RowComponentProps<MultiOptionRowProps>) {
  const entry = entries[index];
  if (entry === undefined) return null;
  const option = entry.option;
  return (
    <li {...ariaAttributes} style={style} className="pb-1">
      {entry.first && entry.group !== '' ? (
        <p className="text-[10px] uppercase tracking-wide text-muted-foreground">
          {entry.group}
        </p>
      ) : null}
      <label
        className={`flex items-center gap-1 rounded border px-2 py-1 text-xs ${
          option.disabled === true ? 'opacity-50' : ''
        }`}
        title={option.detail}
      >
        <input
          type="checkbox"
          data-field
          checked={checked.includes(option.value)}
          disabled={option.disabled === true}
          onChange={(event) => onToggle(option, event.target.checked)}
        />
        <span>{option.label}</span>
        {option.disabled === true && option.detail !== undefined ? (
          <span className="text-[10px] text-muted-foreground">
            ({option.detail})
          </span>
        ) : null}
      </label>
    </li>
  );
}

function multiEntryKey(index: number, data: MultiOptionRowProps): string {
  return data.entries[index]?.option.value ?? String(index);
}

type ChipRowProps = {
  entries: readonly string[];
  onRemove: (entry: string) => void;
};

function ChipRow({
  index,
  entries,
  onRemove,
  style,
  ariaAttributes,
}: RowComponentProps<ChipRowProps>) {
  const entry = entries[index];
  if (entry === undefined) return null;
  return (
    <li {...ariaAttributes} style={style} className="pb-1">
      <span className="flex w-fit items-center gap-1 rounded-full border px-2 py-0.5 text-xs">
        {entry}
        <button
          type="button"
          aria-label={`Remove ${entry}`}
          className="text-muted-foreground hover:text-destructive"
          onClick={() => onRemove(entry)}
        >
          ×
        </button>
      </span>
    </li>
  );
}

function chipKey(index: number, data: ChipRowProps): string {
  return data.entries[index] ?? String(index);
}

export function GameInputControl({
  input,
  value,
  suggested,
  error,
  warning,
  onChange,
}: {
  input: GameInput;
  value: unknown;
  suggested?: number;
  error?: string | undefined;
  warning?: string | undefined;
  onChange: (value: unknown) => void;
}) {
  return match(input.kind)
    .with('select', () => (
      <div className="text-sm">
        <InputLabel input={input} />
        <SelectControl input={input} value={value} onChange={onChange} />
        <InputHint input={input} />
        <InputError error={error} warning={warning} />
      </div>
    ))
    .with('multiselect', () => (
      <MultiSelectControl
        input={input}
        value={value}
        error={error}
        warning={warning}
        onChange={onChange}
      />
    ))
    .with('list', () => (
      <ListControl
        input={input}
        value={value}
        error={error}
        warning={warning}
        onChange={onChange}
      />
    ))
    .with('boolean', () => (
      <div className="text-sm">
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            data-field
            checked={value === true}
            onChange={(event) => onChange(event.target.checked)}
          />
          <span>{input.label}</span>
          {input.optional === true ? (
            <span className="rounded bg-muted px-1 text-[10px] uppercase tracking-wide text-muted-foreground">
              optional
            </span>
          ) : null}
        </label>
        <InputHint input={input} />
        <InputError error={error} warning={warning} />
      </div>
    ))
    .with('number', () => (
      <NumberControl
        input={input}
        value={value}
        suggested={suggested}
        error={error}
        warning={warning}
        onChange={onChange}
      />
    ))
    .with('text', () => (
      <TextControl
        input={input}
        value={value}
        error={error}
        warning={warning}
        onChange={onChange}
      />
    ))
    .exhaustive();
}

function SelectControl({
  input,
  value,
  onChange,
}: {
  input: GameInput;
  value: unknown;
  onChange: (value: unknown) => void;
}) {
  const [query, setQuery] = useState('');
  const current = value === undefined ? '' : String(value);
  const options = input.options ?? [];
  const selected = options.find((option) => option.value === current);
  const searchable = options.length > 12;
  const needle = query.trim().toLowerCase();
  const matches =
    needle.length === 0
      ? options
      : options.filter(
          (option) =>
            option.label.toLowerCase().includes(needle) ||
            option.value.toLowerCase().includes(needle) ||
            (option.detail ?? '').toLowerCase().includes(needle),
        );
  const capped = matches.slice(0, 200);
  const shown =
    current !== '' && !capped.some((option) => option.value === current)
      ? [selected ?? { value: current, label: current }, ...capped]
      : capped;
  const blocked = options.filter((option) => option.disabled === true);
  return (
    <>
      {searchable ? (
        <input
          aria-label={`Search ${input.label}`}
          placeholder={`Search ${options.length} options`}
          className="mb-1 w-full rounded-lg border bg-background px-2 py-1 text-xs"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      ) : null}
      <select
        aria-label={input.label}
        data-field
        className="min-h-10 w-full rounded-lg border bg-background px-2 py-2 sm:min-h-0"
        value={current}
        onChange={(event) => onChange(event.target.value)}
      >
        {input.allowEmpty === true ||
        input.optional === true ||
        current === '' ? (
          <option value="">
            {input.allowEmpty === true ? 'Auto' : 'Choose…'}
          </option>
        ) : null}
        {groupOptions(shown).map(([group, entries]) =>
          group === '' ? (
            entries.map((option) => (
              <option
                key={option.value}
                value={option.value}
                disabled={option.disabled === true}
              >
                {option.label}
              </option>
            ))
          ) : (
            <optgroup key={group} label={group}>
              {entries.map((option) => (
                <option
                  key={option.value}
                  value={option.value}
                  disabled={option.disabled === true}
                >
                  {option.label}
                </option>
              ))}
            </optgroup>
          ),
        )}
      </select>
      {matches.length > shown.length ? (
        <p className="text-[11px] text-muted-foreground">
          Showing {shown.length} of {matches.length}; type to narrow.
        </p>
      ) : null}
      {selected?.detail === undefined ? null : (
        <p className="text-xs text-muted-foreground">{selected.detail}</p>
      )}
      {blocked.length === 0 ? null : (
        <p className="text-[11px] text-muted-foreground">
          Not available:{' '}
          {blocked
            .slice(0, 6)
            .map(
              (option) =>
                `${option.label}${option.detail === undefined ? '' : ` (${option.detail})`}`,
            )
            .join(' · ')}
        </p>
      )}
    </>
  );
}

function MultiSelectControl({
  input,
  value,
  error,
  warning,
  onChange,
}: {
  input: GameInput;
  value: unknown;
  error?: string | undefined;
  warning?: string | undefined;
  onChange: (value: unknown) => void;
}) {
  const list = Array.isArray(value)
    ? value.map(String)
    : typeof value === 'string' && value.length > 0
      ? [value]
      : [];
  const listRef = useListRef(null);
  const rowHeight = useDynamicRowHeight({
    defaultRowHeight: 32,
    key: `${input.key}:${input.options?.length ?? 0}`,
  });
  const multiEntries: MultiEntry[] = [];
  for (const [group, options] of groupOptions(input.options ?? [])) {
    options.forEach((option, index) => {
      multiEntries.push({ option, group, first: index === 0 });
    });
  }
  const virtualize = multiEntries.length > 50;
  const toggle = (option: GameOption, checked: boolean): void => {
    const next = checked
      ? [...list, option.value]
      : list.filter((entry) => entry !== option.value);
    onChange(next.length === 0 ? undefined : next);
  };
  return (
    <div className="text-sm">
      <InputLabel input={input} />
      <div className="space-y-1" role="group" aria-label={input.label}>
        {virtualize ? (
          <List
            tagName="ul"
            style={{ maxHeight: 320 }}
            rowCount={multiEntries.length}
            rowHeight={rowHeight}
            rowComponent={MultiOptionRow}
            rowProps={{
              entries: multiEntries,
              checked: list,
              onToggle: toggle,
            }}
            rowKey={multiEntryKey}
            defaultHeight={320}
            overscanCount={4}
            listRef={listRef}
            onFocus={keepFocusedRowVisible(listRef)}
          />
        ) : (
          groupOptions(input.options ?? []).map(([group, entries]) => (
            <div key={group}>
              {group === '' ? null : (
                <p className="text-[10px] uppercase tracking-wide text-muted-foreground">
                  {group}
                </p>
              )}
              <div className="flex flex-wrap gap-1.5">
                {entries.map((option) => {
                  const checked = list.includes(option.value);
                  return (
                    <label
                      key={option.value}
                      className={`flex items-center gap-1 rounded border px-2 py-1 text-xs ${
                        option.disabled === true ? 'opacity-50' : ''
                      }`}
                      title={option.detail}
                    >
                      <input
                        type="checkbox"
                        data-field
                        checked={checked}
                        disabled={option.disabled === true}
                        onChange={(event) =>
                          toggle(option, event.target.checked)
                        }
                      />
                      <span>{option.label}</span>
                      {option.disabled === true &&
                      option.detail !== undefined ? (
                        <span className="text-[10px] text-muted-foreground">
                          ({option.detail})
                        </span>
                      ) : null}
                    </label>
                  );
                })}
              </div>
            </div>
          ))
        )}
      </div>
      <InputHint input={input} />
      <InputError error={error} warning={warning} />
    </div>
  );
}

function ListControl({
  input,
  value,
  error,
  warning,
  onChange,
}: {
  input: GameInput;
  value: unknown;
  error?: string | undefined;
  warning?: string | undefined;
  onChange: (value: unknown) => void;
}) {
  const [text, setText] = useState('');
  const list = Array.isArray(value)
    ? value.map(String)
    : typeof value === 'string' && value.length > 0
      ? [value]
      : [];
  const listRef = useListRef(null);
  const chipRowHeight = useDynamicRowHeight({
    defaultRowHeight: 28,
    key: `${input.key}:${list.length}`,
  });
  const remove = (entry: string): void => {
    const next = list.filter((item) => item !== entry);
    onChange(next.length === 0 ? undefined : next);
  };
  const commit = (raw: string): void => {
    const parts = raw
      .split(',')
      .map((entry) => entry.trim())
      .filter((entry) => entry.length > 0);
    if (parts.length === 0) return;
    const next = [...new Set([...list, ...parts])];
    onChange(next);
    setText('');
  };
  return (
    <div className="text-sm">
      <InputLabel input={input} />
      {list.length === 0 ? null : list.length > 50 ? (
        <List
          tagName="ul"
          className="mb-1"
          style={{ maxHeight: 160 }}
          rowCount={list.length}
          rowHeight={chipRowHeight}
          rowComponent={ChipRow}
          rowProps={{ entries: list, onRemove: remove }}
          rowKey={chipKey}
          defaultHeight={160}
          overscanCount={4}
          listRef={listRef}
          onFocus={keepFocusedRowVisible(listRef)}
        />
      ) : (
        <div className="mb-1 flex flex-wrap gap-1">
          {list.map((entry) => (
            <span
              key={entry}
              className="flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs"
            >
              {entry}
              <button
                type="button"
                aria-label={`Remove ${entry}`}
                className="text-muted-foreground hover:text-destructive"
                onClick={() => remove(entry)}
              >
                ×
              </button>
            </span>
          ))}
        </div>
      )}
      <input
        aria-label={input.label}
        data-field
        placeholder={input.placeholder ?? 'Type a value, then Enter'}
        className="min-h-10 w-full rounded-lg border bg-background px-2 py-2 sm:min-h-0"
        value={text}
        onChange={(event) => {
          const next = event.target.value;
          if (next.endsWith(',')) commit(next);
          else setText(next);
        }}
        onKeyDown={(event) => {
          if (event.key === 'Enter') {
            event.preventDefault();
            commit(text);
            return;
          }
          if (
            event.key === 'Backspace' &&
            text.length === 0 &&
            list.length > 0
          ) {
            event.preventDefault();
            const next = list.slice(0, -1);
            onChange(next.length === 0 ? undefined : next);
          }
        }}
      />
      <InputHint input={input} />
      <InputError error={error} warning={warning} />
    </div>
  );
}

function clampNumber(value: number, input: GameInput): number {
  let next = value;
  if (input.min !== undefined) next = Math.max(input.min, next);
  if (input.max !== undefined) next = Math.min(input.max, next);
  if (input.integer === true) next = Math.round(next);
  return next;
}

/** Whether typed number text can be sent as-is (finite, in range, whole). */
function numberRepresentable(text: string, input: GameInput): boolean {
  if (text.trim() === '') return true;
  const parsed = Number(text);
  if (!Number.isFinite(parsed)) return false;
  if (input.min !== undefined && parsed < input.min) return false;
  if (input.max !== undefined && parsed > input.max) return false;
  if (input.integer === true && !Number.isInteger(parsed)) return false;
  return true;
}

function NumberControl({
  input,
  value,
  suggested,
  error,
  warning,
  onChange,
}: {
  input: GameInput;
  value: unknown;
  suggested?: number;
  error?: string | undefined;
  warning?: string | undefined;
  onChange: (value: unknown) => void;
}) {
  const numeric = typeof value === 'number' ? value : undefined;
  const usable = numeric !== undefined && Number.isFinite(numeric);
  const [draft, setDraft] = useState<
    { readonly key: string; readonly text: string } | undefined
  >(undefined);
  const draftText =
    draft !== undefined && draft.key === input.key ? draft.text : undefined;
  const step = input.step ?? 1;
  const cents =
    /cents/i.test(input.key) ||
    (input.unit ?? '').toLowerCase().includes('cents');
  const commit = (next: number | undefined): void => {
    setDraft(undefined);
    onChange(next);
  };
  const nudge = (direction: -1 | 1): void => {
    const base = usable ? numeric : (input.min ?? 0);
    commit(clampNumber(base + direction * step, input));
  };
  return (
    <div className="text-sm">
      <InputLabel input={input} />
      <div className="flex items-stretch gap-1">
        <Button
          type="button"
          size="icon-sm"
          variant="outline"
          className="size-10 sm:size-7"
          aria-label={`Decrease ${input.label}`}
          onClick={() => nudge(-1)}
        >
          −
        </Button>
        <input
          type="number"
          inputMode="decimal"
          aria-label={input.label}
          aria-invalid={error !== undefined}
          data-field
          className="min-h-10 min-w-0 flex-1 rounded-lg border bg-background px-2 py-1 sm:min-h-0"
          min={input.min}
          max={input.max}
          step={input.step}
          value={draftText ?? (numeric === undefined ? '' : String(numeric))}
          onChange={(event) => {
            const raw = event.target.value;
            setDraft({ key: input.key, text: raw });
            onChange(raw === '' ? undefined : Number(raw));
          }}
          onBlur={() => {
            // Never round or clamp a typed value behind the player's back:
            // an unrepresentable value keeps its text and its inline error,
            // which also blocks Review. Only clean input is canonicalised.
            if (
              draftText !== undefined &&
              numberRepresentable(draftText, input)
            ) {
              setDraft(undefined);
            }
          }}
        />
        <Button
          type="button"
          size="icon-sm"
          variant="outline"
          className="size-10 sm:size-7"
          aria-label={`Increase ${input.label}`}
          onClick={() => nudge(1)}
        >
          +
        </Button>
      </div>
      {cents && numeric !== undefined ? (
        <p className="text-xs text-muted-foreground">{money(numeric)}</p>
      ) : null}
      {input.min !== undefined &&
      input.max !== undefined &&
      input.max - input.min <= 1000 ? (
        <input
          type="range"
          aria-label={`${input.label} slider`}
          className="mt-1 w-full accent-primary"
          min={input.min}
          max={input.max}
          step={input.step ?? 1}
          value={usable ? numeric : (input.min ?? 0)}
          onChange={(event) => commit(Number(event.target.value))}
        />
      ) : null}
      {input.quickValues === undefined ? null : (
        <div className="mt-1 flex flex-wrap gap-1">
          {input.quickValues.map((quick) => (
            <button
              key={quick}
              type="button"
              className="rounded border px-1.5 py-0.5 text-xs tabular-nums hover:bg-muted"
              onClick={() => commit(quick)}
            >
              {quick}
            </button>
          ))}
        </div>
      )}
      <InputHint input={input} />
      <InputError error={error} warning={warning} />
      {suggested === undefined ? null : (
        <button
          type="button"
          className="text-xs text-primary underline-offset-2 hover:underline"
          onClick={() => commit(suggested)}
        >
          Use suggested {suggested}
        </button>
      )}
    </div>
  );
}

function TextControl({
  input,
  value,
  error,
  warning,
  onChange,
}: {
  input: GameInput;
  value: unknown;
  error?: string | undefined;
  warning?: string | undefined;
  onChange: (value: unknown) => void;
}) {
  const listId = `arg-options-${input.key.replace(/[^a-zA-Z0-9_-]/g, '-')}`;
  const hasSuggestions =
    input.allowCustom === true && input.options !== undefined;
  return (
    <div className="text-sm">
      <InputLabel input={input} />
      <input
        aria-label={input.label}
        aria-invalid={error !== undefined}
        data-field
        placeholder={
          input.placeholder ??
          (input.example === undefined ? undefined : `e.g. ${input.example}`)
        }
        list={hasSuggestions ? listId : undefined}
        className="min-h-10 w-full rounded-lg border bg-background px-2 py-2 sm:min-h-0"
        value={typeof value === 'string' ? value : ''}
        onChange={(event) => onChange(event.target.value)}
      />
      {hasSuggestions ? (
        <>
          <datalist id={listId}>
            {(input.options ?? []).map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </datalist>
          <div className="mt-1 flex flex-wrap gap-1">
            {(input.options ?? []).slice(0, 8).map((option) => (
              <button
                key={option.value}
                type="button"
                className="rounded border px-1.5 py-0.5 text-xs hover:bg-muted"
                onClick={() => onChange(option.value)}
              >
                {option.label}
              </button>
            ))}
          </div>
        </>
      ) : null}
      <InputHint input={input} />
      <InputError error={error} warning={warning} />
    </div>
  );
}
