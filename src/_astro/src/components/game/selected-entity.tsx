import { isDefined } from 'remeda';
import { match } from 'ts-pattern';
import type { FarmSelection } from '@/components/game/farm-board';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { isSaleAction, speciesSellable } from '@/game/herd-plan';
import type { GameActionView } from '@/game/types';
import type { FarmView, FieldRiskTile } from '@/game/view-model';
import { titleCase } from '@/lib/format';

// @lat: [[web-client#Web client#Components#Selected entity card]]
/** Quick actions shown beside the entity; the dock carries the rest. */
const MAX_ENTITY_ACTIONS = 6;

function summaryFor(
  selection: NonNullable<FarmSelection>,
  view: FarmView,
): string {
  return match(selection.kind)
    .with('field', () => {
      const field = view.fields.find((entry) => entry.id === selection.id);
      if (field === undefined) return selection.id;
      return [
        field.crop ?? 'fallow',
        field.stage,
        field.acres === undefined ? undefined : `${field.acres} ac`,
      ]
        .filter(isDefined)
        .join(' · ');
    })
    .with('herd', () => {
      const herd = view.herds.find((entry) => entry.id === selection.id);
      if (herd === undefined) return selection.id;
      return [
        herd.species,
        herd.head === undefined ? undefined : `${herd.head} head`,
      ]
        .filter(isDefined)
        .join(' · ');
    })
    .otherwise(() => {
      const building = view.buildings.find(
        (entry) => entry.id === selection.id,
      );
      return building?.capacity === undefined
        ? selection.id
        : `capacity ${building.capacity}`;
    });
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
  onOpen: (action: GameActionView, prefill?: Record<string, unknown>) => void;
}) {
  if (selection === undefined || view === undefined) return null;
  const { entity, herd, field } = match(selection.kind)
    .with('field', () => ({
      entity: 'field' as const,
      herd: undefined,
      field: view.fields.find((entry) => entry.id === selection.id),
    }))
    .with('herd', () => ({
      entity: 'herd' as const,
      herd: view.herds.find((entry) => entry.id === selection.id),
      field: undefined,
    }))
    .otherwise(() => ({
      entity: undefined,
      herd: undefined,
      field: undefined,
    }));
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
  const buySensor = actions.find((action) => action.toolName === 'buy_sensor');
  const sensorKey = buySensor?.propertyKeys.find((entry) =>
    /^field(_id|Id)?$/i.test(entry),
  );
  const sensorPrefill =
    sensorKey === undefined ? {} : { [sensorKey]: selection.id };
  const expiredSensor = (field?.sensors ?? []).some(
    (sensor) => sensor.expired === true,
  );
  const shownActions = relevant.slice(0, MAX_ENTITY_ACTIONS);
  const remainingActions = relevant.length - shownActions.length;
  return (
    <Card data-testid="selected-entity">
      <CardHeader>
        <CardTitle className="font-mono text-sm">
          {titleCase(selection.kind)} {selection.id}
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
      {field === undefined ? null : (
        <CardContent className="space-y-1.5">
          <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
            Sensors
          </p>
          {field.sensors === undefined || field.sensors.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              No sensor on this field. A probe narrows the moisture band; a
              station covers the whole farm.
            </p>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {field.sensors.map((sensor) => (
                <span
                  key={sensor.id}
                  className={`rounded border px-1.5 py-0.5 text-[10px] ${
                    sensor.expired === true
                      ? 'border-destructive/40 bg-destructive/10 text-destructive'
                      : 'border-border bg-muted/40'
                  }`}
                >
                  <span className="uppercase tracking-wide opacity-70">
                    {sensor.kind}
                  </span>
                  {sensor.value === undefined ? null : (
                    <span className="ml-1 font-medium tabular-nums">
                      {sensor.value}
                      {sensor.unit ?? ''}
                    </span>
                  )}
                  {sensor.expired === true ? (
                    <span className="ml-1">expired</span>
                  ) : sensor.daysLeft === undefined ? null : (
                    <span className="ml-1 tabular-nums">
                      {sensor.daysLeft} d left
                    </span>
                  )}
                  {sensor.lastRead === undefined ? null : (
                    <span className="ml-1 opacity-70">
                      last {sensor.lastRead}
                    </span>
                  )}
                  {sensor.noiseMultiplier === undefined ? null : (
                    <span className="ml-1 tabular-nums opacity-70">
                      noise ×{sensor.noiseMultiplier}
                    </span>
                  )}
                  {sensor.coverageAcres === undefined ? null : (
                    <span className="ml-1 tabular-nums opacity-70">
                      covers {sensor.coverageAcres} ac
                    </span>
                  )}
                  {sensor.farmWide ? (
                    <span className="ml-1 opacity-60">farm-wide</span>
                  ) : null}
                </span>
              ))}
            </div>
          )}
          {buySensor === undefined ? null : (
            <Button
              size="sm"
              variant="outline"
              disabled={!buySensor.available}
              title={buySensor.reason ?? buySensor.description}
              onClick={() => onOpen(buySensor, sensorPrefill)}
            >
              {expiredSensor ? 'Replace the sensor' : 'Install a sensor'}
            </Button>
          )}
        </CardContent>
      )}
      <CardContent className="flex flex-wrap items-center gap-2">
        {relevant.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No direct actions for this selection.
          </p>
        ) : (
          shownActions.map((action) => (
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
        {remainingActions <= 0 ? null : (
          <span className="text-xs text-muted-foreground">
            +{remainingActions} more in the chore dock below
          </span>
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
