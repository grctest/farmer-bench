import type { FarmSelection } from '@/components/game/farm-board';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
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
  const relevant =
    entity === undefined
      ? []
      : actions.filter((action) => action.targetEntity === entity);
  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-mono text-sm">
          {selection.kind}: {selection.id}
        </CardTitle>
        <CardDescription>{summaryFor(selection, view)}</CardDescription>
      </CardHeader>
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
