import type { FarmSelection } from '@/components/game/farm-board';
import { Button } from '@/components/ui/button';
import type { FieldRiskTile } from '@/game/view-model';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { isSaleAction, speciesSellable } from '@/game/herd-plan';
import type { GameActionView } from '@/game/types';
import type { FarmView } from '@/game/view-model';

function summaryFor(
  selection: NonNullable<FarmSelection>,
  view: FarmView,
): string {
  if (selection.kind === 'field') {
    const field = view.fields.find((entry) => entry.id === selection.id);
    if (field === undefined) return selection.id;
    return [
      field.crop ?? 'fallow',
      field.stage,
      field.acres === undefined ? undefined : `${field.acres} ac`,
    ]
      .filter((part): part is string => part !== undefined)
      .join(' · ');
  }
  if (selection.kind === 'herd') {
    const herd = view.herds.find((entry) => entry.id === selection.id);
    if (herd === undefined) return selection.id;
    return [
      herd.species,
      herd.head === undefined ? undefined : `${herd.head} head`,
    ]
      .filter((part): part is string => part !== undefined)
      .join(' · ');
  }
  const building = view.buildings.find((entry) => entry.id === selection.id);
  return building?.capacity === undefined
    ? selection.id
    : `capacity ${building.capacity}`;
}

export function SelectedEntity({
  selection,
  view,
  actions,
  onOpen,
}: {
  selection: FarmSelection;
  view: FarmView | undefined;
  actions: readonly GameActionView[];
  onOpen: (action: GameActionView) => void;
}) {
  if (selection === undefined || view === undefined) return null;
  const entity =
    selection.kind === 'field'
      ? 'field'
      : selection.kind === 'herd'
        ? 'herd'
        : undefined;
  const herd =
    selection.kind === 'herd'
      ? view.herds.find((entry) => entry.id === selection.id)
      : undefined;
  const relevant =
    entity === undefined
      ? []
      : actions
          .filter((action) => action.targetEntity === entity)
          .filter(
            (action) =>
              herd === undefined ||
              speciesSellable(herd.species) ||
              !isSaleAction(action.id),
          );
  const field =
    selection.kind === 'field'
      ? view.fields.find((entry) => entry.id === selection.id)
      : undefined;
  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-mono text-sm">
          {selection.kind}: {selection.id}
        </CardTitle>
        <CardDescription>{summaryFor(selection, view)}</CardDescription>
      </CardHeader>
      {field?.risk === undefined ? null : (
        <CardContent className="flex flex-wrap gap-1.5">
          {field.risk.map((chip) => (
            <RiskChip key={chip.id} chip={chip} />
          ))}
        </CardContent>
      )}
      <CardContent className="flex flex-wrap gap-2">
        {relevant.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No direct actions for this selection.
          </p>
        ) : (
          relevant.map((action) => (
            <Button
              key={action.id}
              size="sm"
              variant="outline"
              disabled={!action.available}
              title={action.reason ?? action.description}
              onClick={() => onOpen(action)}
            >
              {action.label}
            </Button>
          ))
        )}
      </CardContent>
    </Card>
  );
}

const TONE: Record<FieldRiskTile['tone'], string> = {
  info: 'border-border bg-muted/40',
  success: 'border-success/40 bg-success/15',
  warning: 'border-warning/40 bg-warning/10 text-warning',
  danger: 'border-destructive/40 bg-destructive/10 text-destructive',
  muted: 'border-border text-muted-foreground',
};

const BAR: Record<FieldRiskTile['tone'], string> = {
  info: 'bg-chart-2',
  success: 'bg-success',
  warning: 'bg-warning',
  danger: 'bg-destructive',
  muted: 'bg-muted-foreground',
};

function RiskChip({ chip }: { chip: FieldRiskTile }) {
  const fill =
    chip.ratio === undefined ? undefined : Math.min(100, chip.ratio * 50);
  return (
    <span
      className={`rounded border px-1.5 py-0.5 text-[10px] ${TONE[chip.tone]}`}
      title={chip.detail}
    >
      <span className="uppercase tracking-wide opacity-70">{chip.label}</span>{' '}
      <span className="font-medium tabular-nums">{chip.value}</span>
      {chip.authority === undefined ? null : (
        <span className="opacity-60"> · {chip.authority}</span>
      )}
      {fill === undefined ? null : (
        <span
          aria-hidden="true"
          className="relative mt-0.5 block h-0.5 w-14 overflow-hidden rounded bg-muted"
        >
          <span
            className={`absolute inset-y-0 left-0 ${BAR[chip.tone]}`}
            style={{ width: `${fill}%` }}
          />
          <span className="absolute inset-y-0 left-1/2 w-px bg-foreground" />
        </span>
      )}
    </span>
  );
}
