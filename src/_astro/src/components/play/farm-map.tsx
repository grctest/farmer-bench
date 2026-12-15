// @lat: [[operator-dashboard#Web client#Components#Farm Field Map]]
const CROP_CLASSES = [
  'border-emerald-600/60 bg-emerald-500/10',
  'border-amber-600/60 bg-amber-500/10',
  'border-sky-600/60 bg-sky-500/10',
  'border-violet-600/60 bg-violet-500/10',
  'border-rose-600/60 bg-rose-500/10',
  'border-lime-600/60 bg-lime-500/10',
  'border-cyan-600/60 bg-cyan-500/10',
  'border-orange-600/60 bg-orange-500/10',
] as const;

function asRecord(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null
    ? (value as Record<string, unknown>)
    : {};
}

function hash(value: string): number {
  let result = 0;
  for (let index = 0; index < value.length; index += 1) {
    result = (result * 31 + value.charCodeAt(index)) >>> 0;
  }
  return result;
}

function pickString(
  record: Record<string, unknown>,
  keys: readonly string[],
): string | undefined {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === 'string' && value.length > 0) return value;
  }
  return undefined;
}

function pickNumber(
  record: Record<string, unknown>,
  keys: readonly string[],
): number | undefined {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === 'number' && Number.isFinite(value)) return value;
  }
  return undefined;
}

interface FieldTile {
  readonly id: string;
  readonly label: string;
  readonly crop?: string;
  readonly stage?: string;
  readonly acres?: number;
}

export function FarmMap({
  fields,
  selectedId,
  onSelect,
}: {
  fields: readonly unknown[];
  selectedId?: string;
  onSelect: (id: string) => void;
}) {
  const tiles: FieldTile[] = fields.map((field, index) => {
    const record = asRecord(field);
    const id =
      pickString(record, ['fieldId', 'field_id', 'id']) ?? `field-${index + 1}`;
    const crop = pickString(record, ['cropId', 'crop', 'cropName']);
    const stage = pickString(record, ['stage', 'growthStage', 'status']);
    const acres = pickNumber(record, ['acres', 'areaAcres', 'sizeAcres']);
    return {
      id,
      label: pickString(record, ['name', 'label']) ?? id,
      ...(crop === undefined ? {} : { crop }),
      ...(stage === undefined ? {} : { stage }),
      ...(acres === undefined ? {} : { acres }),
    };
  });

  if (tiles.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        No fields are reported in this observation.
      </p>
    );
  }

  return (
    <div className="space-y-2">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {tiles.map((tile) => {
          const palette =
            CROP_CLASSES[hash(tile.crop ?? tile.id) % CROP_CLASSES.length] ??
            CROP_CLASSES[0];
          return (
            <button
              key={tile.id}
              type="button"
              onClick={() => onSelect(tile.id)}
              className={`rounded border p-2 text-left text-xs transition-shadow hover:shadow-sm ${palette} ${
                selectedId === tile.id ? 'ring-2 ring-foreground' : ''
              }`}
            >
              <div className="font-medium">{tile.label}</div>
              <div className="text-muted-foreground">
                {tile.crop ?? 'no crop'}
                {tile.stage === undefined ? '' : ` · ${tile.stage}`}
              </div>
              {tile.acres === undefined ? null : (
                <div className="tabular-nums">{tile.acres} ac</div>
              )}
            </button>
          );
        })}
      </div>
      <p className="text-xs text-muted-foreground">
        Schematic field grid. Colour groups fields by crop; it is not a
        geographic map.
      </p>
    </div>
  );
}
