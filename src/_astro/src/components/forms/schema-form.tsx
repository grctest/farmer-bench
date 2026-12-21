import { useEffect, useState } from 'react';
import type { JsonObject, UnknownRecord } from 'type-fest';
import { EntityPicker } from '@/components/common/game-ui';
import { money } from '@/lib/format';
import { isEntityKey } from '@/lib/tool-schema';

// @lat: [[web-client#Web client#Components#Schema Form]]
export interface EntityOption {
  readonly value: string;
  readonly label: string;
  readonly detail?: string;
  readonly group?: string;
  readonly disabled?: boolean;
}

export interface SchemaFormProps {
  readonly schema: JsonObject;
  readonly value: UnknownRecord;
  readonly onChange: (value: UnknownRecord) => void;
  readonly entityOptions?: Record<string, readonly EntityOption[]>;
  readonly disabled?: boolean;
}

const NUMERIC_LAST_WORDS = new Set([
  'cents',
  'amount',
  'price',
  'cost',
  'quantity',
  'qty',
  'head',
  'count',
  'days',
  'day',
  'hours',
  'hour',
  'rate',
  'pct',
  'percent',
  'kg',
  'lbs',
  'litres',
  'liters',
  'acres',
  'weight',
  'temp',
  'seconds',
  'minutes',
  'gain',
  'bps',
  'mm',
  'cm',
  'km',
  'fraction',
  'cursor',
  'limit',
  'offset',
]);

function asRecord(value: unknown): UnknownRecord {
  return typeof value === 'object' && value !== null
    ? (value as UnknownRecord)
    : {};
}

function propertyType(schema: Record<string, unknown>): string | undefined {
  return typeof schema['type'] === 'string' ? schema['type'] : undefined;
}

function enumValues(
  schema: Record<string, unknown>,
): readonly unknown[] | undefined {
  return Array.isArray(schema['enum']) ? schema['enum'] : undefined;
}

function enumLabel(
  schema: Record<string, unknown>,
  option: unknown,
  index: number,
): string {
  const names = Array.isArray(schema['enumNames'])
    ? schema['enumNames']
    : Array.isArray(schema['x-enumNames'])
      ? schema['x-enumNames']
      : undefined;
  const named = names?.[index];
  if (typeof named === 'string' && named.length > 0) return named;
  return String(option);
}

function looksNumeric(name: string): boolean {
  const words = name
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .split(/[^a-zA-Z0-9]+/)
    .map((word) => word.toLowerCase())
    .filter((word) => word.length > 0);
  const last = words.at(-1);
  return last !== undefined && NUMERIC_LAST_WORDS.has(last);
}

function parseLoose(text: string): unknown {
  const trimmed = text.trim();
  if (trimmed.length === 0) return '';
  if (
    trimmed === 'true' ||
    trimmed === 'false' ||
    trimmed === 'null' ||
    /^-?[0-9]+(?:\.[0-9]+)?$/.test(trimmed) ||
    trimmed.startsWith('{') ||
    trimmed.startsWith('[')
  ) {
    try {
      return JSON.parse(trimmed);
    } catch {
      return text;
    }
  }
  return text;
}

function normalizeSchema(schema: JsonObject, depth = 0): JsonObject {
  if (depth > 4) return schema;
  const allOf = Array.isArray(schema['allOf']) ? schema['allOf'] : [];
  if (allOf.length === 0) return schema;
  let properties = asRecord(schema['properties']);
  const required = new Set(
    Array.isArray(schema['required'])
      ? schema['required'].filter(
          (key): key is string => typeof key === 'string',
        )
      : [],
  );
  for (const entry of allOf) {
    const part = normalizeSchema(asRecord(entry) as JsonObject, depth + 1);
    properties = { ...properties, ...asRecord(part['properties']) };
    if (Array.isArray(part['required'])) {
      for (const key of part['required']) {
        if (typeof key === 'string') required.add(key);
      }
    }
  }
  const { allOf: _allOf, ...rest } = schema;
  return {
    ...rest,
    properties,
    ...(required.size === 0 ? {} : { required: [...required] }),
  } as JsonObject;
}

function applyDefaults(
  schema: Record<string, unknown>,
  value: Record<string, unknown>,
): Record<string, unknown> {
  const properties = asRecord(schema['properties']);
  let changed = false;
  const next: Record<string, unknown> = { ...value };
  for (const [key, raw] of Object.entries(properties)) {
    const field = asRecord(raw);
    if (next[key] === undefined && field['default'] !== undefined) {
      next[key] = field['default'];
      changed = true;
    }
    const current = next[key];
    if (
      field['type'] === 'object' &&
      typeof current === 'object' &&
      current !== null
    ) {
      const nested = applyDefaults(field, asRecord(current));
      if (nested !== current) {
        next[key] = nested;
        changed = true;
      }
    }
  }
  return changed ? next : value;
}

function setKey(
  value: Record<string, unknown>,
  key: string,
  entry: unknown,
  onChange: (value: Record<string, unknown>) => void,
): void {
  const next = { ...value };
  if (entry === undefined) delete next[key];
  else next[key] = entry;
  onChange(next);
}

function KeyValueEditor({
  value,
  disabled,
  entrySchema,
  onChange,
}: {
  value: Record<string, unknown>;
  disabled?: boolean;
  entrySchema?: Record<string, unknown>;
  onChange: (value: Record<string, unknown>) => void;
}) {
  const entries = Object.entries(value);
  return (
    <div className="space-y-1.5">
      {entries.map(([key, entry], index) => (
        <div key={`${key}-${index}`} className="flex items-center gap-1.5">
          <input
            aria-label={`Entry ${index + 1} key`}
            className="w-32 rounded border bg-background px-2 py-1 text-xs"
            value={key}
            disabled={disabled}
            onChange={(event) => {
              const next: Record<string, unknown> = {};
              for (const [entryKey, entryValue] of entries) {
                next[entryKey === key ? event.target.value : entryKey] =
                  entryValue;
              }
              onChange(next);
            }}
          />
          <input
            aria-label={`Entry ${index + 1} value`}
            className="min-w-0 flex-1 rounded border bg-background px-2 py-1 text-xs"
            value={typeof entry === 'string' ? entry : JSON.stringify(entry)}
            disabled={disabled}
            onChange={(event) =>
              onChange({
                ...value,
                [key]:
                  entrySchema !== undefined &&
                  propertyType(entrySchema) === 'string'
                    ? event.target.value
                    : parseLoose(event.target.value),
              })
            }
          />
          <button
            type="button"
            aria-label={`Remove entry ${key}`}
            className="rounded border px-2 py-1 text-xs hover:bg-muted"
            disabled={disabled}
            onClick={() => {
              const next = { ...value };
              delete next[key];
              onChange(next);
            }}
          >
            ×
          </button>
        </div>
      ))}
      <button
        type="button"
        className="rounded border px-2 py-1 text-xs hover:bg-muted"
        disabled={disabled}
        onClick={() => {
          let key = 'key';
          let suffix = 1;
          while (key in value) {
            suffix += 1;
            key = `key${suffix}`;
          }
          onChange({ ...value, [key]: '' });
        }}
      >
        Add entry
      </button>
    </div>
  );
}

function FieldLabel({
  name,
  required,
  description,
}: {
  name: string;
  required: boolean;
  description?: string;
}) {
  return (
    <div className="mb-1">
      <span className="text-sm font-medium">{name}</span>
      {required ? <span className="ml-1 text-destructive">*</span> : null}
      {description === undefined ? null : (
        <p className="text-xs text-muted-foreground">{description}</p>
      )}
    </div>
  );
}

function entityLabel(name: string): string {
  const base = name
    .replace(/Ids$/, '')
    .replace(/Id$/, '')
    .replace(/_ids?$/, '')
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .toLowerCase();
  return base.length === 0 ? 'record' : base;
}

function variantLabel(variant: unknown, index: number): string {
  const record = asRecord(variant);
  if (typeof record['title'] === 'string') return record['title'];
  const properties = asRecord(record['properties']);
  for (const raw of Object.values(properties)) {
    const field = asRecord(raw);
    if (Array.isArray(field['enum']) && field['enum'].length === 1) {
      return String(field['enum'][0]);
    }
    if (typeof field['const'] === 'string') return field['const'];
  }
  return `Option ${index + 1}`;
}

function Field({
  name,
  schema,
  value,
  required,
  disabled: disabledProp,
  entities,
  onChange,
}: {
  name: string;
  schema: JsonObject;
  value: unknown;
  required: boolean;
  disabled?: boolean;
  entities?: readonly EntityOption[];
  onChange: (value: unknown) => void;
}) {
  const [variantIndex, setVariantIndex] = useState(0);
  // A schema-level readOnly field is engine-owned: render it as a locked
  // readout instead of inviting input the engine would ignore.
  const disabled = disabledProp === true || schema['readOnly'] === true;
  const type = propertyType(schema);
  const options = enumValues(schema);
  const description =
    typeof schema['description'] === 'string'
      ? schema['description']
      : undefined;
  const label = (
    <FieldLabel
      name={typeof schema['title'] === 'string' ? schema['title'] : name}
      required={required}
      {...(description === undefined ? {} : { description })}
    />
  );
  const hasEntities = entities !== undefined && entities.length > 0;

  const variants = Array.isArray(schema['oneOf'])
    ? schema['oneOf']
    : Array.isArray(schema['anyOf'])
      ? schema['anyOf']
      : undefined;
  if (variants !== undefined && variants.length > 0) {
    const variant = normalizeSchema(
      asRecord(variants[variantIndex]) as JsonObject,
    );
    return (
      <div className="space-y-2 rounded border p-2">
        {label}
        <select
          aria-label={`${name} variant`}
          className="w-full rounded border bg-background px-2 py-1 text-sm"
          value={variantIndex}
          disabled={disabled}
          onChange={(event) => {
            setVariantIndex(Number(event.target.value));
            onChange(undefined);
          }}
        >
          {variants.map((entry, index) => (
            <option key={index} value={index}>
              {variantLabel(entry, index)}
            </option>
          ))}
        </select>
        <SchemaForm
          schema={variant}
          value={asRecord(value)}
          onChange={(next) => onChange(next)}
          disabled={disabled}
        />
      </div>
    );
  }

  if (options !== undefined) {
    return (
      <div>
        {label}
        <select
          aria-label={name}
          className="w-full rounded border bg-background px-2 py-1 text-sm"
          value={value === undefined ? '' : String(value)}
          disabled={disabled}
          onChange={(event) =>
            onChange(
              event.target.value.length === 0
                ? undefined
                : (options.find(
                    (option) => String(option) === event.target.value,
                  ) ?? event.target.value),
            )
          }
        >
          <option value="">(unset)</option>
          {options.map((option, index) => (
            <option key={String(option)} value={String(option)}>
              {enumLabel(schema, option, index)}
            </option>
          ))}
        </select>
      </div>
    );
  }

  if (type === 'boolean') {
    return (
      <label className="flex items-center gap-2">
        <input
          type="checkbox"
          checked={value === true}
          disabled={disabled}
          onChange={(event) => onChange(event.target.checked)}
        />
        <span className="text-sm">{name}</span>
        {required ? <span className="text-destructive">*</span> : null}
      </label>
    );
  }

  if (type === 'number' || type === 'integer') {
    const minimum =
      typeof schema['minimum'] === 'number' ? schema['minimum'] : undefined;
    const maximum =
      typeof schema['maximum'] === 'number' ? schema['maximum'] : undefined;
    const boundText =
      minimum !== undefined && maximum !== undefined
        ? `Range ${minimum}-${maximum}.`
        : minimum !== undefined
          ? `At least ${minimum}.`
          : maximum !== undefined
            ? `At most ${maximum}.`
            : undefined;
    return (
      <div>
        {label}
        <input
          type="number"
          aria-label={name}
          placeholder={value === undefined ? '(not set)' : undefined}
          className="w-full rounded border bg-background px-2 py-1 text-sm"
          value={typeof value === 'number' ? value : ''}
          step={type === 'integer' ? 1 : 'any'}
          min={minimum}
          max={maximum}
          disabled={disabled}
          onChange={(event) =>
            onChange(
              event.target.value.length === 0
                ? undefined
                : Number(event.target.value),
            )
          }
        />
        {type === 'integer' || boundText !== undefined ? (
          <p className="text-xs text-muted-foreground">
            {[
              type === 'integer' ? 'Whole units only.' : undefined,
              boundText,
            ]
              .filter(Boolean)
              .join(' ')}
          </p>
        ) : null}
        {name.toLowerCase().endsWith('cents') && typeof value === 'number' ? (
          <p className="text-xs text-muted-foreground">{money(value)}</p>
        ) : null}
      </div>
    );
  }

  if (type === 'array') {
    const items = asRecord(schema['items']);
    const itemType = propertyType(items);
    const itemOptions = enumValues(items);
    const list = Array.isArray(value) ? value : [];
    if (
      itemType === 'object' &&
      Object.keys(asRecord(items['properties'])).length > 0
    ) {
      return (
        <div className="space-y-2">
          {label}
          {list.map((item, index) => (
            <div key={index} className="space-y-2 rounded border p-2">
              <div className="flex items-center justify-between">
                <span className="text-xs text-muted-foreground">
                  {name} {index + 1}
                </span>
                <button
                  type="button"
                  className="text-xs text-destructive hover:underline"
                  onClick={() =>
                    onChange(list.filter((_, position) => position !== index))
                  }
                >
                  Remove
                </button>
              </div>
              <SchemaForm
                schema={items as JsonObject}
                value={asRecord(item)}
                onChange={(next) => {
                  const copy = [...list];
                  copy[index] = next;
                  onChange(copy);
                }}
                disabled={disabled}
              />
            </div>
          ))}
          <button
            type="button"
            className="rounded border px-2 py-1 text-xs hover:bg-muted"
            onClick={() => onChange([...list, {}])}
          >
            Add {name.replace(/s$/, '')}
          </button>
        </div>
      );
    }
    if (itemOptions !== undefined) {
      return (
        <div>
          {label}
          <div className="flex flex-wrap gap-2">
            {itemOptions.map((option, index) => {
              const checked = list.some(
                (entry) => String(entry) === String(option),
              );
              return (
                <label
                  key={String(option)}
                  className="flex items-center gap-1 text-xs"
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    disabled={disabled}
                    onChange={(event) =>
                      onChange(
                        event.target.checked
                          ? [...list, option]
                          : list.filter(
                              (entry) => String(entry) !== String(option),
                            ),
                      )
                    }
                  />
                  {enumLabel(items, option, index)}
                </label>
              );
            })}
          </div>
        </div>
      );
    }
    if (
      itemType === 'string' ||
      itemType === 'number' ||
      itemType === 'integer' ||
      itemType === undefined
    ) {
      return (
        <div>
          {label}
          <input
            aria-label={name}
            className="w-full rounded border bg-background px-2 py-1 text-sm"
            placeholder="Comma-separated values"
            value={list.map((entry) => String(entry)).join(', ')}
            disabled={disabled}
            onChange={(event) => {
              const parts = event.target.value
                .split(',')
                .map((entry) => entry.trim())
                .filter((entry) => entry.length > 0);
              onChange(
                itemType === 'number' || itemType === 'integer'
                  ? parts.map(Number)
                  : parts,
              );
            }}
          />
        </div>
      );
    }
    return (
      <div className="space-y-2">
        {label}
        {list.map((item, index) => (
          <div key={index} className="space-y-1 rounded border p-2">
            <div className="flex items-center justify-between">
              <span className="text-xs text-muted-foreground">
                {name} {index + 1}
              </span>
              <button
                type="button"
                className="text-xs text-destructive hover:underline"
                onClick={() =>
                  onChange(list.filter((_, position) => position !== index))
                }
              >
                Remove
              </button>
            </div>
            <KeyValueEditor
              value={asRecord(item)}
              disabled={disabled}
              entrySchema={asRecord(items['additionalProperties'])}
              onChange={(next) => {
                const copy = [...list];
                copy[index] = next;
                onChange(copy);
              }}
            />
          </div>
        ))}
        <button
          type="button"
          className="rounded border px-2 py-1 text-xs hover:bg-muted"
          onClick={() => onChange([...list, {}])}
        >
          Add {name.replace(/s$/, '')}
        </button>
      </div>
    );
  }

  if (type === 'object') {
    const properties = asRecord(schema['properties']);
    if (Object.keys(properties).length > 0) {
      return (
        <fieldset className="space-y-2 rounded border p-2">
          <legend className="px-1 text-sm font-medium">
            {name}
            {required ? <span className="ml-1 text-destructive">*</span> : null}
          </legend>
          <SchemaForm
            schema={schema}
            value={asRecord(value)}
            onChange={(next) => onChange(next)}
            disabled={disabled}
          />
        </fieldset>
      );
    }
    return (
      <div className="space-y-1">
        {label}
        <KeyValueEditor
          value={asRecord(value)}
          disabled={disabled}
          entrySchema={asRecord(schema['additionalProperties'])}
          onChange={onChange}
        />
      </div>
    );
  }

  if (
    schema['$ref'] !== undefined ||
    schema['oneOf'] !== undefined ||
    schema['anyOf'] !== undefined
  ) {
    return (
      <div className="space-y-1">
        {label}
        <p className="text-xs text-muted-foreground">
          This field's schema is not fully described; fill the named parts
          below.
        </p>
        {type === 'array' ? (
          <input
            aria-label={name}
            className="w-full rounded border bg-background px-2 py-1 text-sm"
            placeholder="Comma-separated values"
            value={
              Array.isArray(value)
                ? value.map((entry) => String(entry)).join(', ')
                : ''
            }
            disabled={disabled}
            onChange={(event) => {
              const parts = event.target.value
                .split(',')
                .map((entry) => entry.trim())
                .filter((entry) => entry.length > 0);
              onChange(parts);
            }}
          />
        ) : (
          <KeyValueEditor
            value={asRecord(value)}
            disabled={disabled}
            entrySchema={asRecord(schema['additionalProperties'])}
            onChange={onChange}
          />
        )}
      </div>
    );
  }

  if (hasEntities) {
    return (
      <div>
        {label}
        <EntityPicker
          name={name}
          entities={entities}
          {...(typeof value === 'string' ? { value } : {})}
          disabled={disabled}
          onChange={onChange}
        />
      </div>
    );
  }

  if (isEntityKey(name)) {
    return (
      <div>
        {label}
        <input
          aria-label={name}
          className="w-full rounded border bg-background px-2 py-1 text-sm"
          placeholder={`No ${entityLabel(name)} records available`}
          value={typeof value === 'string' ? value : ''}
          disabled={disabled}
          onChange={(event) =>
            onChange(
              event.target.value.length === 0 ? undefined : event.target.value,
            )
          }
        />
        <p className="text-xs text-muted-foreground">
          No {entityLabel(name)} records exist yet; this id must be entered
          manually.
        </p>
      </div>
    );
  }

  if ((type === 'string' || type === undefined) && looksNumeric(name)) {
    return (
      <div>
        {label}
        <input
          type="number"
          aria-label={name}
          className="w-full rounded border bg-background px-2 py-1 text-sm"
          value={typeof value === 'number' ? value : ''}
          disabled={disabled}
          onChange={(event) =>
            onChange(
              event.target.value.length === 0
                ? undefined
                : Number(event.target.value),
            )
          }
        />
        {name.toLowerCase().endsWith('cents') && typeof value === 'number' ? (
          <p className="text-xs text-muted-foreground">{money(value)}</p>
        ) : null}
      </div>
    );
  }

  const format = schema['format'];
  if (type === 'string' && (format === 'date' || format === 'date-time')) {
    return (
      <div>
        {label}
        <input
          type={format === 'date' ? 'date' : 'datetime-local'}
          aria-label={name}
          className="w-full rounded border bg-background px-2 py-1 text-sm"
          value={typeof value === 'string' ? value : ''}
          disabled={disabled}
          onChange={(event) =>
            onChange(
              event.target.value.length === 0 ? undefined : event.target.value,
            )
          }
        />
      </div>
    );
  }

  return (
    <div>
      {label}
      <input
        aria-label={name}
        className="w-full rounded border bg-background px-2 py-1 text-sm"
        value={typeof value === 'string' ? value : ''}
        maxLength={
          typeof schema['maxLength'] === 'number'
            ? schema['maxLength']
            : undefined
        }
        placeholder={
          typeof schema['default'] === 'string'
            ? `Default: ${schema['default']}`
            : undefined
        }
        disabled={disabled}
        onChange={(event) =>
          onChange(
            event.target.value.length === 0 ? undefined : event.target.value,
          )
        }
      />
    </div>
  );
}

export function SchemaForm({
  schema,
  value,
  onChange,
  entityOptions = {},
  disabled = false,
}: SchemaFormProps) {
  const normalized = normalizeSchema(schema);
  const properties = asRecord(normalized['properties']);
  const required = new Set(
    Array.isArray(normalized['required'])
      ? normalized['required'].filter(
          (key): key is string => typeof key === 'string',
        )
      : [],
  );
  const entries = Object.entries(properties).filter(
    ([key]) => key !== 'dry_run',
  );
  const [fieldFilter, setFieldFilter] = useState('');

  useEffect(() => {
    const withDefaults = applyDefaults(normalized, value);
    if (withDefaults !== value) onChange(withDefaults);
  }, [normalized, value]);

  if (entries.length === 0) {
    return (
      <div className="space-y-1">
        <p className="text-xs text-muted-foreground">
          This tool has no declared schema; enter arguments as key/value pairs.
        </p>
        <KeyValueEditor value={value} disabled={disabled} onChange={onChange} />
      </div>
    );
  }
  const needle = fieldFilter.trim().toLowerCase();
  const filtered =
    needle.length === 0
      ? entries
      : entries.filter(([key, raw]) => {
          const description = asRecord(raw)['description'];
          return `${key} ${typeof description === 'string' ? description : ''}`
            .toLowerCase()
            .includes(needle);
        });
  const ordered = [...filtered].sort(
    (left, right) =>
      Number(required.has(right[0])) - Number(required.has(left[0])),
  );
  const primary = ordered.slice(0, 8);
  const advanced = ordered.slice(8);
  const renderField = ([key, rawSchema]: [string, unknown]) => (
    <Field
      key={key}
      name={key}
      schema={asRecord(rawSchema) as JsonObject}
      value={value[key]}
      required={required.has(key)}
      disabled={disabled}
      {...(entityOptions[key] === undefined
        ? {}
        : { entities: entityOptions[key] })}
      onChange={(entry) => setKey(value, key, entry, onChange)}
    />
  );
  return (
    <div className="space-y-3">
      {entries.length > 12 ? (
        <input
          aria-label="Filter fields"
          className="w-full rounded border bg-background px-2 py-1 text-sm"
          placeholder={`Filter ${entries.length} fields…`}
          value={fieldFilter}
          onChange={(event) => setFieldFilter(event.target.value)}
        />
      ) : null}
      {primary.map(renderField)}
      {advanced.length === 0 ? null : (
        <details className="rounded border p-2">
          <summary className="cursor-pointer text-sm text-muted-foreground">
            More options ({advanced.length})
          </summary>
          <div className="mt-3 space-y-3">{advanced.map(renderField)}</div>
        </details>
      )}
      {filtered.length === 0 ? (
        <p className="text-sm text-muted-foreground">No matching fields.</p>
      ) : null}
    </div>
  );
}
