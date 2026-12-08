import type { BuildingTile, FieldTile, HerdTile } from '@/game/view-model';

export type FarmSelection =
  | { readonly kind: 'field' | 'herd' | 'building'; readonly id: string }
  | undefined;

const SPAN_CLASSES = [
  'col-span-1',
  'col-span-2',
  'col-span-3',
  'col-span-4',
] as const;

function spanClass(acres: number | undefined): string {
  if (acres === undefined) return SPAN_CLASSES[0];
  if (acres >= 160) return SPAN_CLASSES[3];
  if (acres >= 80) return SPAN_CLASSES[2];
  if (acres >= 40) return SPAN_CLASSES[1];
  return SPAN_CLASSES[0];
}

function cropGlyph(crop: string | undefined): string {
  if (crop === undefined || crop.length === 0) return '·';
  return crop.charAt(0).toUpperCase();
}

function selectedClass(
  selection: FarmSelection,
  kind: 'field' | 'herd' | 'building',
  id: string,
): string {
  return selection?.kind === kind && selection.id === id
    ? 'ring-2 ring-primary ring-offset-1 ring-offset-background'
    : '';
}

export function AsciiFarm({
  fields,
  herds,
  buildings,
  selection,
  onSelect,
}: {
  fields: readonly FieldTile[];
  herds: readonly HerdTile[];
  buildings: readonly BuildingTile[];
  selection: FarmSelection;
  onSelect: (kind: 'field' | 'herd' | 'building', id: string) => void;
}) {
  const croppedAcres = fields.reduce(
    (total, field) => total + (field.acres ?? 0),
    0,
  );
  return (
    <div className="rounded-xl border bg-card p-3">
      <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2 font-mono text-[11px] text-muted-foreground">
        <span>+-- farmstead ---------------------+</span>
        <span>
          {fields.length} fields · {croppedAcres} ac · {herds.length} herds ·{' '}
          {buildings.length} buildings
        </span>
      </div>

      <h3 className="mb-1 font-mono text-[10px] uppercase tracking-wide text-muted-foreground">
        Fields
      </h3>
      <div className="grid grid-cols-4 gap-1 sm:grid-cols-6">
        {fields.map((field) => (
          <button
            key={field.id}
            type="button"
            onClick={() => onSelect('field', field.id)}
            className={`${spanClass(field.acres)} rounded border px-1.5 py-1.5 text-left font-mono text-[11px] transition-colors hover:bg-muted ${selectedClass(
              selection,
              'field',
              field.id,
            )} ${
              field.crop === undefined
                ? 'border-dashed border-border'
                : 'border-primary/40 bg-primary/10'
            }`}
          >
            <div className="flex items-baseline justify-between gap-1">
              <span className="truncate">{field.id}</span>
              <span className="font-semibold">{cropGlyph(field.crop)}</span>
            </div>
            <div className="truncate text-muted-foreground">
              {field.crop ?? 'fallow'}
              {field.acres === undefined ? '' : ` · ${field.acres}ac`}
            </div>
            {field.stage === undefined ? null : (
              <div className="truncate text-[10px] text-muted-foreground">
                {field.stage}
              </div>
            )}
          </button>
        ))}
      </div>

      <h3 className="mt-2 mb-1 font-mono text-[10px] uppercase tracking-wide text-muted-foreground">
        Farmstead
      </h3>
      <div className="grid grid-cols-2 gap-1 sm:grid-cols-3 lg:grid-cols-4">
        {herds.map((herd) => (
          <button
            key={herd.id}
            type="button"
            onClick={() => onSelect('herd', herd.id)}
            className={`rounded border border-chart-2/50 bg-chart-2/10 px-1.5 py-1.5 text-left font-mono text-[11px] hover:bg-muted ${selectedClass(
              selection,
              'herd',
              herd.id,
            )}`}
          >
            <div className="flex items-baseline justify-between gap-1">
              <span className="truncate">{herd.id}</span>
              <span className="font-semibold">L</span>
            </div>
            <div className="truncate text-muted-foreground">
              {herd.species ?? 'herd'}
              {herd.head === undefined ? '' : ` · ${herd.head}`}
            </div>
          </button>
        ))}
        {buildings.map((building) => (
          <button
            key={building.id}
            type="button"
            onClick={() => onSelect('building', building.id)}
            className={`rounded border border-chart-4/50 bg-chart-4/10 px-1.5 py-1.5 text-left font-mono text-[11px] hover:bg-muted ${selectedClass(
              selection,
              'building',
              building.id,
            )}`}
          >
            <div className="flex items-baseline justify-between gap-1">
              <span className="truncate">{building.id}</span>
              <span className="font-semibold">B</span>
            </div>
            <div className="truncate text-muted-foreground">
              {building.capacity === undefined
                ? 'building'
                : `cap ${building.capacity}`}
            </div>
          </button>
        ))}
      </div>

      <p className="mt-2 font-mono text-[10px] text-muted-foreground">
        Legend: · fallow · C crop · L livestock · B building
      </p>
    </div>
  );
}
