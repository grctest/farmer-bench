import { useEffect, useState } from 'react';

export interface EntityOption {
  readonly value: string;
  readonly label: string;
}

export interface SchemaFormProps {
  readonly schema: Record<string, unknown>;
  readonly value: Record<string, unknown>;
  readonly onChange: (value: Record<string, unknown>) => void;
  readonly entityOptions?: Record<string, readonly EntityOption[]>;
  readonly disabled?: boolean;
}

function asRecord(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null
    ? (value as Record<string, unknown>)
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

function JsonTextArea({
  value,
  disabled,
  onChange,
}: {
  value: unknown;
  disabled?: boolean;
  onChange: (value: unknown) => void;
}) {
  const [text, setText] = useState(JSON.stringify(value ?? null, null, 2));
  const [error, setError] = useState<string | undefined>(undefined);
  useEffect(() => {
    setText(JSON.stringify(value ?? null, null, 2));
  }, [value]);
  return (
    <div className="space-y-1">
      <textarea
        aria-label="Arguments JSON"
        className="min-h-20 w-full rounded border bg-background p-2 font-mono text-xs"
        value={text}
        disabled={disabled}
        onChange={(event) => {
          const next = event.target.value;
          setText(next);
          try {
            onChange(next.trim().length === 0 ? undefined : JSON.parse(next));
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

function Field({
  name,
  schema,
  value,
  required,
  disabled,
  entities,
  onChange,
}: {
  name: string;
  schema: Record<string, unknown>;
  value: unknown;
  required: boolean;
  disabled?: boolean;
  entities?: readonly EntityOption[];
  onChange: (value: unknown) => void;
}) {
  const type = propertyType(schema);
  const options = enumValues(schema);
  const description =
    typeof schema['description'] === 'string'
      ? schema['description']
      : undefined;
  const label = (
    <FieldLabel
      name={name}
      required={required}
      {...(description === undefined ? {} : { description })}
    />
  );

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
          {options.map((option) => (
            <option key={String(option)} value={String(option)}>
              {String(option)}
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
    return (
      <div>
        {label}
        <input
          aria-label={name}
          type="number"
          className="w-full rounded border bg-background px-2 py-1 text-sm"
          value={typeof value === 'number' ? value : ''}
          step={type === 'integer' ? 1 : 'any'}
          min={
            typeof schema['minimum'] === 'number'
              ? schema['minimum']
              : undefined
          }
          max={
            typeof schema['maximum'] === 'number'
              ? schema['maximum']
              : undefined
          }
          disabled={disabled}
          onChange={(event) =>
            onChange(
              event.target.value.length === 0
                ? undefined
                : Number(event.target.value),
            )
          }
        />
      </div>
    );
  }

  if (type === 'array') {
    const items = asRecord(schema['items']);
    if (propertyType(items) === 'string' && enumValues(items) === undefined) {
      return (
        <div>
          {label}
          <input
            aria-label={name}
            className="w-full rounded border bg-background px-2 py-1 text-sm"
            placeholder="Comma-separated values"
            value={Array.isArray(value) ? value.join(', ') : ''}
            disabled={disabled}
            onChange={(event) =>
              onChange(
                event.target.value
                  .split(',')
                  .map((entry) => entry.trim())
                  .filter((entry) => entry.length > 0),
              )
            }
          />
        </div>
      );
    }
    return (
      <div>
        {label}
        <JsonTextArea
          value={value ?? []}
          disabled={disabled}
          onChange={onChange}
        />
      </div>
    );
  }

  if (
    type === 'object' ||
    schema['oneOf'] !== undefined ||
    schema['anyOf'] !== undefined ||
    schema['$ref'] !== undefined ||
    schema['allOf'] !== undefined
  ) {
    return (
      <div>
        {label}
        <JsonTextArea
          value={value ?? {}}
          disabled={disabled}
          onChange={onChange}
        />
      </div>
    );
  }

  if (entities !== undefined && entities.length > 0) {
    return (
      <div>
        {label}
        <select
          aria-label={name}
          className="w-full rounded border bg-background px-2 py-1 text-sm"
          value={typeof value === 'string' ? value : ''}
          disabled={disabled}
          onChange={(event) =>
            onChange(
              event.target.value.length === 0 ? undefined : event.target.value,
            )
          }
        >
          <option value="">(unset)</option>
          {entities.map((entity) => (
            <option key={entity.value} value={entity.value}>
              {entity.label}
            </option>
          ))}
        </select>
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
  const properties = asRecord(schema['properties']);
  const required = new Set(
    Array.isArray(schema['required'])
      ? schema['required'].filter(
          (key): key is string => typeof key === 'string',
        )
      : [],
  );
  const entries = Object.entries(properties);
  if (entries.length === 0) {
    return (
      <div className="space-y-1">
        <p className="text-xs text-muted-foreground">
          This tool has no declared schema; enter arguments as JSON.
        </p>
        <JsonTextArea
          value={value}
          disabled={disabled}
          onChange={(next) => onChange(asRecord(next))}
        />
      </div>
    );
  }
  return (
    <div className="space-y-3">
      {entries.map(([key, rawSchema]) => (
        <Field
          key={key}
          name={key}
          schema={asRecord(rawSchema)}
          value={value[key]}
          required={required.has(key)}
          disabled={disabled}
          {...(entityOptions[key] === undefined
            ? {}
            : { entities: entityOptions[key] })}
          onChange={(entry) => setKey(value, key, entry, onChange)}
        />
      ))}
    </div>
  );
}
