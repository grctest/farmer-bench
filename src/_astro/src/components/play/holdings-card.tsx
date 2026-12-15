import type { ToolView, TurnContext } from '@/api/types.ts';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { speciesModule } from '@/game/herd-plan';
import { money, titleCase } from '@/lib/format';

// @lat: [[operator-dashboard#Web client#Components#Holdings Card]]
function asRecord(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null
    ? (value as Record<string, unknown>)
    : {};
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

export type HoldingKind = 'machine' | 'worker' | 'housing' | 'product';

interface HoldingRow {
  readonly id?: string;
  readonly label: string;
  readonly detail: string;
}

function animalRows(herds: readonly unknown[]): HoldingRow[] {
  const totals = new Map<string, number>();
  for (const herd of herds) {
    const record = asRecord(herd);
    const species =
      pickString(record, ['speciesId', 'species', 'kind', 'type']) ?? 'herd';
    const head = pickNumber(record, ['head', 'headCount', 'animals']) ?? 1;
    totals.set(species, (totals.get(species) ?? 0) + head);
  }
  return [...totals.entries()]
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([species, head]) => ({
      label: speciesModule(species).label,
      detail: `${titleCase(species)} · ${head} head`,
    }));
}

function machineRows(machines: readonly unknown[]): HoldingRow[] {
  return machines.map((machine) => {
    const record = asRecord(machine);
    const condition = pickNumber(record, ['condition']);
    return {
      id: pickString(record, ['machineId', 'machine_id', 'id']),
      label:
        pickString(record, ['name', 'equipmentId', 'machineId', 'id']) ??
        'machine',
      detail: [
        condition === undefined ? undefined : `cond ${condition}%`,
        record['outOfService'] === true ? 'down' : undefined,
      ]
        .filter((part): part is string => part !== undefined)
        .join(' · '),
    };
  });
}

function workerRows(workers: readonly unknown[]): HoldingRow[] {
  return workers.map((worker) => {
    const record = asRecord(worker);
    const skill = pickNumber(record, ['skill']);
    return {
      id: pickString(record, ['workerId', 'worker_id', 'id']),
      label: pickString(record, ['name', 'role', 'workerId', 'id']) ?? 'worker',
      detail: [
        skill === undefined ? undefined : `skill ${skill}`,
        record['injured'] === true ? 'injured' : undefined,
        record['ill'] === true ? 'ill' : undefined,
      ]
        .filter((part): part is string => part !== undefined)
        .join(' · '),
    };
  });
}

function buildingRows(housings: readonly unknown[]): HoldingRow[] {
  return housings.map((housing) => {
    const record = asRecord(housing);
    const capacity = pickNumber(record, ['capacityHead']);
    const condition = pickNumber(record, ['condition']);
    return {
      label:
        pickString(record, ['name', 'kind', 'housingId', 'id']) ?? 'building',
      detail: [
        capacity === undefined ? undefined : `cap ${capacity}`,
        condition === undefined ? undefined : `cond ${condition}%`,
      ]
        .filter((part): part is string => part !== undefined)
        .join(' · '),
    };
  });
}

function inventoryRows(inventory: readonly unknown[]): HoldingRow[] {
  return inventory.map((lot) => {
    const record = asRecord(lot);
    const quantity = pickNumber(record, ['quantity']) ?? 0;
    const unit = pickString(record, ['unit']) ?? 'unit';
    const valueCents = pickNumber(record, ['valueCents']);
    const lots = pickNumber(record, ['lots']);
    return {
      id: pickString(record, ['productId', 'id']),
      label: pickString(record, ['productId', 'id']) ?? 'product',
      detail: [
        `${quantity} ${unit}`,
        valueCents === undefined ? undefined : money(valueCents),
        lots === undefined ? undefined : `${lots} lot${lots === 1 ? '' : 's'}`,
      ]
        .filter((part): part is string => part !== undefined)
        .join(' · '),
    };
  });
}

const SHORTCUTS = {
  animals: ['manage_livestock', 'buy_livestock', 'get_herd_status'],
  processing: [
    'process_value_added_batch',
    'build_processing_line',
    'get_value_added_status',
  ],
  equipment: ['repair_machine', 'buy_machine', 'sell_machine'],
  workers: ['manage_workforce', 'hire_worker', 'train_worker'],
  buildings: ['build_structure', 'repair_structure'],
  inventory: ['get_inventory'],
} as const;

function shortcuts(
  tools: readonly ToolView[],
  names: readonly string[],
): ToolView[] {
  return names
    .map((name) => tools.find((tool) => tool.name === name))
    .filter((tool): tool is ToolView => tool !== undefined);
}

function HoldingSection({
  title,
  subtitle,
  items,
  empty,
  tools,
  onUseTool,
  kind,
  selectedId,
  onSelect,
  className = '',
}: {
  title: string;
  subtitle: string;
  items: readonly HoldingRow[];
  empty: string;
  tools: readonly ToolView[];
  onUseTool: (name: string) => void;
  kind?: HoldingKind;
  selectedId?: string;
  onSelect?: (kind: HoldingKind, id: string) => void;
  className?: string;
}) {
  return (
    <section className={`rounded-lg border p-3 ${className}`}>
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="text-sm font-medium">{title}</h3>
        <span className="text-[11px] text-muted-foreground">{subtitle}</span>
      </div>
      {items.length === 0 ? (
        <p className="mt-1 text-xs text-muted-foreground">{empty}</p>
      ) : (
        <ul className="mt-1 space-y-0.5 text-xs">
          {items.slice(0, 5).map((row, index) => {
            const selectable =
              row.id !== undefined &&
              kind !== undefined &&
              onSelect !== undefined;
            const content = (
              <>
                <span className="truncate">{row.label}</span>
                <span className="shrink-0 tabular-nums text-muted-foreground">
                  {row.detail}
                </span>
              </>
            );
            return (
              <li key={`${row.label}-${index}`}>
                {selectable ? (
                  <button
                    type="button"
                    onClick={() => onSelect(kind, row.id as string)}
                    className={`flex w-full items-baseline justify-between gap-3 rounded px-1 text-left hover:bg-muted ${
                      selectedId === row.id ? 'bg-muted font-medium' : ''
                    }`}
                  >
                    {content}
                  </button>
                ) : (
                  <div className="flex items-baseline justify-between gap-3 px-1">
                    {content}
                  </div>
                )}
              </li>
            );
          })}
          {items.length > 5 ? (
            <li className="text-muted-foreground">+{items.length - 5} more</li>
          ) : null}
        </ul>
      )}
      {tools.length === 0 ? null : (
        <div className="mt-2 flex flex-wrap gap-1">
          {tools.map((tool) => (
            <button
              key={tool.name}
              type="button"
              onClick={() => onUseTool(tool.name)}
              disabled={!tool.available}
              title={tool.prerequisite ?? tool.description}
              className="rounded border px-1.5 py-0.5 text-[11px] text-muted-foreground hover:bg-muted disabled:opacity-40"
            >
              {tool.name}
            </button>
          ))}
        </div>
      )}
    </section>
  );
}

export function HoldingsCard({
  context,
  onUseTool,
  selection,
  onSelect,
}: {
  context: TurnContext | undefined;
  onUseTool: (name: string) => void;
  selection?: { readonly kind: HoldingKind; readonly id: string };
  onSelect?: (kind: HoldingKind, id: string) => void;
}) {
  if (context === undefined) return null;
  const animals = animalRows(context.herds);
  const machines = machineRows(context.machines);
  const workers = workerRows(context.workers);
  const buildings = buildingRows(context.housings);
  const inventory = inventoryRows(context.inventory);
  const processing = (context.desks?.valueAdded?.lines ?? []).map((line) => ({
    id: line.id,
    label: line.label,
    detail: `${line.usedTodayKg} / ${line.capacityKgPerDay} kg today`,
  }));
  return (
    <Card>
      <CardHeader>
        <CardTitle>Holdings</CardTitle>
        <CardDescription>
          What is on the farm right now, with shortcuts to manage it.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <HoldingSection
          title="Animals"
          subtitle={`${animals.length} species`}
          items={animals}
          empty="No livestock yet."
          tools={shortcuts(context.tools, SHORTCUTS.animals)}
          onUseTool={onUseTool}
        />
        <HoldingSection
          title="Equipment"
          subtitle={`${machines.length} machines`}
          items={machines}
          empty="No machinery."
          tools={shortcuts(context.tools, SHORTCUTS.equipment)}
          onUseTool={onUseTool}
          kind="machine"
          selectedId={selection?.kind === 'machine' ? selection.id : undefined}
          onSelect={onSelect}
        />
        <HoldingSection
          title="Workers"
          subtitle={`${workers.length} employed`}
          items={workers}
          empty="No workers employed."
          tools={shortcuts(context.tools, SHORTCUTS.workers)}
          onUseTool={onUseTool}
          kind="worker"
          selectedId={selection?.kind === 'worker' ? selection.id : undefined}
          onSelect={onSelect}
        />
        <HoldingSection
          title="Buildings"
          subtitle={`${buildings.length} structures`}
          items={buildings}
          empty="No housing or structures."
          tools={shortcuts(context.tools, SHORTCUTS.buildings)}
          onUseTool={onUseTool}
          kind="housing"
          selectedId={selection?.kind === 'housing' ? selection.id : undefined}
          onSelect={onSelect}
        />
        <HoldingSection
          title="Processing lines"
          subtitle={`${processing.length} of ${context.desks?.valueAdded?.maxLines ?? 0}`}
          items={processing}
          empty="No processing lines built."
          tools={shortcuts(context.tools, SHORTCUTS.processing)}
          onUseTool={onUseTool}
        />
        <HoldingSection
          title="Inventory"
          subtitle={`${inventory.length} products`}
          items={inventory}
          empty="No inventory lots."
          tools={shortcuts(context.tools, SHORTCUTS.inventory)}
          onUseTool={onUseTool}
          kind="product"
          selectedId={selection?.kind === 'product' ? selection.id : undefined}
          onSelect={onSelect}
        />
      </CardContent>
    </Card>
  );
}
