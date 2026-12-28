import { useState } from 'react';
import type { EntityRecordView } from '@/api/types.ts';
import { MetricGauge, StatStrip } from '@/components/common/game-ui';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { asRecord } from '@/game/format';
import { liveMetricsFor } from '@/game/record-context';
import type { GameActionView } from '@/game/types';
import { money, titleCase } from '@/lib/format';
import type { DeskProps } from './desk-types';

// @lat: [[web-client#Web client#Components#Security desk]]
const SECURITY_RECORD = /control|alarm|patrol|security|camera|theft|incident/i;
const SECURITY_TOOL =
  /security|patrol|alarm|control|camera|lock|lighting|infrastructure|gate/i;
const HEADING =
  'mb-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground';
const MUTED = 'text-muted-foreground';

/** An engine id in player words; keep the raw id in a title for support. */
function plainId(id: string): string {
  return id
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .split(/[_.:/-]+/)
    .filter((part) => part.length > 0)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
    .join(' ');
}

type Scalar = string | number | boolean;

interface Labelled {
  readonly label: string;
  readonly value: Scalar;
}

function formatValue(key: string, value: Scalar): string {
  if (typeof value === 'boolean') return value ? 'yes' : 'no';
  if (typeof value === 'number') {
    if (/cents/i.test(key)) return money(value);
    if (/pct|percent/i.test(key)) return `${value}%`;
    return String(Math.round(value * 100) / 100);
  }
  return value;
}

function isAlarmRecord(record: EntityRecordView): boolean {
  return /alarm/i.test(`${record.kind} ${record.id}`);
}

function investigated(record: EntityRecordView): boolean | undefined {
  const value = record.fields?.['investigated'];
  return typeof value === 'boolean' ? value : undefined;
}

function openAlarmCount(
  records: readonly EntityRecordView[],
  alerts: DeskProps['context']['alerts'],
): number {
  const fromRecords = records.filter(
    (record) => isAlarmRecord(record) && investigated(record) !== true,
  ).length;
  const fromAlerts = alerts.filter((alert) =>
    /alarm|theft/i.test(
      typeof alert === 'string' ? alert : JSON.stringify(alert),
    ),
  ).length;
  return Math.max(fromRecords, fromAlerts);
}

function Unavailable({ label, reason }: { label: string; reason: string }) {
  return (
    <div className="rounded border border-dashed px-2 py-1.5 text-xs">
      <span className="font-medium">{label}: </span>
      <span className={MUTED}>unavailable - {reason}</span>
    </div>
  );
}

function RecordFacts({ record }: { record: EntityRecordView }) {
  const rows: Labelled[] = Object.entries(record.fields ?? {}).map(
    ([label, value]) => ({ label, value }),
  );
  if (rows.length === 0) {
    return <p className={`text-xs ${MUTED}`}>No published fields.</p>;
  }
  return (
    <dl className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-xs">
      {rows.map((row) => (
        <div key={row.label} className="contents">
          <dt className={MUTED}>{titleCase(row.label)}</dt>
          <dd className="text-right tabular-nums">
            {formatValue(row.label, row.value)}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function prefillFor(
  action: GameActionView,
  record: EntityRecordView | undefined,
): Record<string, unknown> {
  if (record === undefined) return {};
  const base = record.kind.replace(/([a-z])([A-Z])/g, '$1_$2').toLowerCase();
  const candidates = [`${base}_id`, `${base}Id`, 'alarm_id', 'site_id', 'id'];
  const key = candidates.find((entry) => action.propertyKeys.includes(entry));
  return key === undefined ? {} : { [key]: record.id };
}

type InfrastructureView = NonNullable<
  NonNullable<DeskProps['context']['desks']>['infrastructure']
>;

function protectionLabel(
  protectedFlag: boolean,
  throughDay: number | undefined,
  yearIndex: number | undefined,
): string {
  if (!protectedFlag) return 'not protected';
  if (throughDay === undefined) return 'protected';
  return yearIndex === undefined
    ? `protected through day ${throughDay}`
    : `protected through day ${throughDay} of year ${yearIndex + 1}`;
}

function IncidentsCard({
  incidents,
  floodProtected,
  today,
  machines,
  structures,
  assets,
  onOpenAction,
}: {
  incidents:
    | NonNullable<NonNullable<DeskProps['context']['desks']>['incidents']>
    | undefined;
  floodProtected:
    | NonNullable<DeskProps['context']['desks']>['floodProtected']
    | undefined;
  today: number;
  machines: DeskProps['context']['machines'];
  structures: InfrastructureView['structures'] | undefined;
  assets: InfrastructureView['assets'] | undefined;
  onOpenAction: DeskProps['onOpenAction'] | undefined;
}) {
  const floodOpen = (incidents ?? []).some(
    (incident) => incident.kind === 'flood' && incident.status !== 'contained',
  );
  const exposedMachines = machines.slice(0, 8);
  const exposedStructures = (structures ?? [])
    .filter(
      (structure) => structure.coldStore === true || structure.floodProtected,
    )
    .slice(0, 8);
  const exposedAssets = (assets ?? [])
    .filter((asset) => asset.floodProtected === true)
    .slice(0, 8);
  const showYard =
    floodOpen ||
    exposedStructures.length > 0 ||
    exposedAssets.length > 0 ||
    (floodProtected?.machines ?? 0) > 0;
  return (
    <Card className="lg:col-span-2">
      <CardContent className="space-y-2">
        <CardTitle>Incidents</CardTitle>
        {incidents === undefined ? (
          <p className={`text-sm ${MUTED}`}>
            unavailable · no incident slice in this observation
          </p>
        ) : incidents.length === 0 ? (
          <p className={`text-sm ${MUTED}`}>
            No open incidents. The engine opens one when a hazard event needs a
            playbook response.
          </p>
        ) : (
          <ul className="space-y-1.5 text-xs">
            {incidents.map((incident) => {
              const daysLeft = incident.deadlineDay - today;
              const options =
                incident.remainingActionOptions ??
                incident.remainingActions.map((action) => ({
                  id: action,
                  label: action,
                  costCents: undefined,
                }));
              return (
                <li
                  key={incident.id}
                  className="space-y-1 border-b pb-1.5 last:border-b-0"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span title={incident.id}>{plainId(incident.id)}</span>
                    <span className={`text-[10px] ${MUTED}`}>
                      {incident.id}
                    </span>
                    <Badge variant="outline">{incident.kind}</Badge>
                    <Badge
                      variant={
                        incident.status === 'contained'
                          ? 'secondary'
                          : 'destructive'
                      }
                    >
                      {incident.status}
                    </Badge>
                    {incident.severity === undefined ? null : (
                      <Badge variant="outline">
                        severity {incident.severity}
                      </Badge>
                    )}
                    {incident.openedDay === undefined ? null : (
                      <span className={MUTED}>
                        opened day {incident.openedDay}
                        {incident.openedYearIndex === undefined ||
                        incident.openedYearIndex === 0
                          ? ''
                          : `, year ${incident.openedYearIndex + 1}`}
                      </span>
                    )}
                    {incident.eventId === undefined ? null : (
                      <span className={`font-mono ${MUTED}`}>
                        from {incident.eventId}
                      </span>
                    )}
                    <span className={`ml-auto tabular-nums ${MUTED}`}>
                      deadline day {incident.deadlineDay}
                      {daysLeft < 0
                        ? ' · overdue'
                        : ` · ${daysLeft} day${daysLeft === 1 ? '' : 's'} left`}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="tabular-nums">
                      {money(incident.lossPerDayCents)}/day at risk
                    </span>
                    {incident.responseScore === undefined ? null : (
                      <span className="tabular-nums">
                        containment {incident.responseScore}% · not cash
                      </span>
                    )}
                    {incident.status === 'contained' ? (
                      <span className={MUTED}>
                        contained · no further loss posts
                      </span>
                    ) : (
                      <span className="text-warning">
                        {daysLeft < 0
                          ? 'unmitigated loss posts each Night past the deadline'
                          : 'unmitigated loss starts after the deadline'}
                      </span>
                    )}
                    {incident.lateResponse === true ? (
                      <Badge variant="destructive">
                        escalated · responses priced late
                      </Badge>
                    ) : null}
                  </div>
                  {options.length === 0 || onOpenAction === undefined ? (
                    <span className={`text-[10px] ${MUTED}`}>
                      {options.length === 0
                        ? 'Playbook complete.'
                        : 'Response actions open from Guided Farm.'}
                    </span>
                  ) : (
                    <div className="flex flex-wrap gap-1">
                      {options.map((option) => (
                        <Button
                          key={option.id}
                          size="xs"
                          variant="outline"
                          onClick={() =>
                            onOpenAction(
                              'respond-incident',
                              {
                                incidentId: incident.id,
                                action: option.id,
                              },
                              incident.id,
                            )
                          }
                        >
                          {option.label}
                          {option.costCents === undefined
                            ? ''
                            : ` · ${money(option.costCents)}`}
                        </Button>
                      ))}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
        {floodProtected === undefined ? null : (
          <p className={`text-xs ${MUTED}`}>
            Flood-protected: {floodProtected.machines} machines ·{' '}
            {floodProtected.structures} structures. Protection is consumed by
            the first exposure night, so the window matters.
          </p>
        )}
        {showYard ? (
          <div className="space-y-1 rounded border p-2 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <h4 className={HEADING}>Yard assets in the flood path</h4>
              {onOpenAction === undefined ? null : (
                <Button
                  size="xs"
                  variant="outline"
                  className="ml-auto"
                  onClick={() => onOpenAction('protect-flood-assets')}
                >
                  Protect assets…
                </Button>
              )}
            </div>
            <ul className="space-y-0.5">
              {exposedMachines.map((machine) => (
                <li
                  key={machine.machineId}
                  className="flex flex-wrap items-center gap-2"
                >
                  <span title={machine.machineId}>
                    {plainId(machine.machineId)}
                  </span>
                  <span className={`text-[10px] ${MUTED}`}>
                    {machine.machineId}
                  </span>
                  <span className={MUTED}>{machine.name}</span>
                  <span className={`tabular-nums ${MUTED}`}>
                    condition {machine.condition}%
                  </span>
                  <Badge
                    variant={
                      machine.floodSafe === true ? 'secondary' : 'outline'
                    }
                  >
                    {machine.floodSafe === true ? 'flood-safe' : 'exposed'}
                  </Badge>
                  <span className={`tabular-nums ${MUTED}`}>
                    {protectionLabel(
                      machine.floodSafe === true,
                      machine.floodProtectedThroughDay,
                      machine.floodProtectedYearIndex,
                    )}
                  </span>
                  <span className="ml-auto tabular-nums">
                    {money(machine.resaleValueCents)} resale
                  </span>
                  {machine.lastFloodDamageEventId === undefined ? null : (
                    <Badge variant="destructive">
                      last flood damage
                      {machine.lastFloodDamageYearIndex === undefined
                        ? ''
                        : ` · year ${machine.lastFloodDamageYearIndex + 1}`}
                    </Badge>
                  )}
                </li>
              ))}
              {exposedStructures.map((structure) => (
                <li
                  key={structure.id}
                  className="flex flex-wrap items-center gap-2"
                >
                  <span title={structure.id}>{plainId(structure.id)}</span>
                  <span className={`text-[10px] ${MUTED}`}>{structure.id}</span>
                  <Badge
                    variant={
                      structure.coldStore === true ? 'secondary' : 'outline'
                    }
                  >
                    {structure.coldStore === true ? 'cold store' : 'structure'}
                  </Badge>
                  <Badge
                    variant={structure.floodProtected ? 'secondary' : 'outline'}
                  >
                    {structure.floodProtected ? 'protected' : 'unprotected'}
                  </Badge>
                  <span className={`tabular-nums ${MUTED}`}>
                    {protectionLabel(
                      structure.floodProtected,
                      structure.floodProtectedThroughDay,
                      structure.floodProtectedYearIndex,
                    )}
                  </span>
                  <span className="ml-auto tabular-nums">
                    {money(structure.resaleValueCents)} building
                  </span>
                  {structure.cause === 'flood' ? (
                    <Badge variant="destructive">
                      storm damage {structure.stormDamagePct}%
                    </Badge>
                  ) : null}
                </li>
              ))}
              {exposedAssets.map((asset) => (
                <li
                  key={asset.id}
                  className="flex flex-wrap items-center gap-2"
                >
                  <span title={asset.id}>{plainId(asset.id)}</span>
                  <span className={`text-[10px] ${MUTED}`}>{asset.id}</span>
                  <span className={MUTED}>{asset.kind}</span>
                  <Badge variant="secondary">protected</Badge>
                  <span className={`tabular-nums ${MUTED}`}>
                    {protectionLabel(
                      asset.floodProtected === true,
                      asset.floodProtectedThroughDay,
                      asset.floodProtectedYearIndex,
                    )}
                  </span>
                </li>
              ))}
            </ul>
            <NotPublishedLine
              field="Water level and return period"
              reason="the incident record carries severity and the event id, not a water level or return period."
            />
            <NotPublishedLine
              field="Night preview and per-asset receipt"
              reason="flood exposure settles condition at Night; no preview or per-asset damage and NAV receipt is projected."
            />
            <NotPublishedLine
              field="Cold-store produce value"
              reason="structures publish resale value only; produce held in a cold store is not itemised per structure."
            />
          </div>
        ) : (
          <p className={`text-xs ${MUTED}`}>
            No flood incident open. Low-yard machines and cold stores are the
            assets to watch when a flood event is forecast.
          </p>
        )}
      </CardContent>
    </Card>
  );
}

function NotPublishedLine({
  field,
  reason,
}: {
  field: string;
  reason: string;
}) {
  return (
    <p className={`text-[11px] ${MUTED}`}>
      <span className="font-medium uppercase tracking-wide">Not published</span>{' '}
      · {field} - {reason}
    </p>
  );
}

const FLOOD_ACTION = /flood|emergency|evacuat|pump|sandbag/i;

type DeskSlice = NonNullable<DeskProps['context']['desks']>;

function rainBasis(basis: string): string {
  if (basis === 'settled') return 'settled';
  if (basis === 'engine-band') return 'estimate · engine band';
  return 'estimate · seeded outlook';
}

function FloodWatchCard({
  incidents,
  floodProtected,
  weatherDays,
  actions,
  onOpenAction,
}: {
  incidents: DeskSlice['incidents'];
  floodProtected: DeskSlice['floodProtected'];
  weatherDays: DeskProps['context']['weather']['days'];
  actions: DeskProps['actions'];
  onOpenAction: DeskProps['onOpenAction'] | undefined;
}) {
  const floodIncidents = (incidents ?? []).filter((incident) =>
    /flood/i.test(`${incident.kind} ${incident.eventId ?? ''}`),
  );
  const activeFloods = floodIncidents.filter(
    (incident) => incident.status !== 'contained',
  );
  const today = weatherDays.find((day) => day.offset === 0);
  const emergencyActions = actions
    .filter((action) =>
      FLOOD_ACTION.test(
        `${action.toolName} ${action.label} ${action.description}`,
      ),
    )
    .slice(0, 8);
  return (
    <Card className="lg:col-span-2">
      <CardContent className="space-y-2">
        <CardTitle>Flood watch</CardTitle>
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
          <span>
            <span className={MUTED}>Rain today </span>
            <span className="tabular-nums">
              {today === undefined
                ? 'unavailable · no weather row'
                : `${today.precipMm.toFixed(1)} mm`}
            </span>
            {today === undefined ? null : (
              <span className={MUTED}> · {rainBasis(today.basis)}</span>
            )}
          </span>
          <span>
            <span className={MUTED}>Active flood incidents </span>
            <span className="tabular-nums">
              {incidents === undefined
                ? 'unavailable · no incident slice'
                : activeFloods.length}
            </span>
          </span>
          <span>
            <span className={MUTED}>Protected </span>
            <span className="tabular-nums">
              {floodProtected === undefined
                ? 'unavailable'
                : `${floodProtected.machines} machine${
                    floodProtected.machines === 1 ? '' : 's'
                  } · ${floodProtected.structures} structure${
                    floodProtected.structures === 1 ? '' : 's'
                  }`}
            </span>
          </span>
        </p>
        {floodIncidents.length === 0 ? (
          <p className={`text-xs ${MUTED}`}>
            No flood incident open. Low-yard machines and cold stores are the
            assets to watch when a flood event is forecast.
          </p>
        ) : (
          <ul className="space-y-1 text-xs">
            {floodIncidents.map((incident) => (
              <li
                key={incident.id}
                className="flex flex-wrap items-center gap-2 border-b pb-1 last:border-b-0"
              >
                <span title={incident.id}>{plainId(incident.id)}</span>
                <span className={`text-[10px] ${MUTED}`}>{incident.id}</span>
                <Badge
                  variant={
                    incident.status === 'contained'
                      ? 'secondary'
                      : 'destructive'
                  }
                >
                  {incident.status}
                </Badge>
                {incident.severity === undefined ? null : (
                  <Badge variant="outline">severity {incident.severity}</Badge>
                )}
                <span className={`ml-auto tabular-nums ${MUTED}`}>
                  deadline day {incident.deadlineDay} ·{' '}
                  {money(incident.lossPerDayCents)}/day at risk
                </span>
              </li>
            ))}
          </ul>
        )}
        <div className="space-y-1">
          <h4 className={HEADING}>Emergency actions</h4>
          {emergencyActions.length === 0 ? (
            <p className={`text-xs ${MUTED}`}>
              No flood or emergency actions are offered in this turn.
            </p>
          ) : (
            <ul className="space-y-1 text-xs">
              {emergencyActions.map((action) => (
                <li
                  key={action.id}
                  className="flex flex-wrap items-center gap-2"
                >
                  <Button
                    size="xs"
                    variant="outline"
                    disabled={!action.available || onOpenAction === undefined}
                    title={action.reason ?? action.description}
                    onClick={() => onOpenAction?.(action.id)}
                  >
                    {action.label}
                  </Button>
                  <span className={MUTED}>{action.description}</span>
                  {action.available ? null : (
                    <span className="text-warning">
                      {action.reason ?? 'unavailable'}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
        <p className={`text-[11px] ${MUTED}`}>
          Flood risk level, water level and return period are not published by
          the engine; this card shows only the rain, incidents, protection and
          actions it does publish.
        </p>
      </CardContent>
    </Card>
  );
}

function numberValue(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value)
    ? value
    : undefined;
}

function DeterrenceBreakdown({ status }: { status: Record<string, unknown> }) {
  const factors = asRecord(status['theftDeterrenceFactors']);
  const rows: { label: string; value: string }[] = [];
  const push = (label: string, key: string): void => {
    const value = numberValue(factors[key]);
    if (value !== undefined)
      rows.push({ label, value: `×${value.toFixed(2)}` });
  };
  push('Cameras', 'cameraShare');
  push('Controls', 'controlShare');
  push('Patrol', 'patrolShare');
  push('Exposure', 'exposureShare');
  const factor = numberValue(factors['factor']);
  if (factor !== undefined) {
    rows.push({ label: 'Published factor', value: `${factor.toFixed(2)}x` });
  }
  if (factors['floorApplied'] === true) {
    rows.push({ label: 'Floor', value: '5% applied' });
  }
  if (rows.length === 0) return null;
  return (
    <dl className="grid grid-cols-2 gap-x-3 text-xs">
      {rows.map((row) => (
        <div key={row.label} className="contents">
          <dt className={MUTED}>{row.label}</dt>
          <dd className="text-right tabular-nums">{row.value}</dd>
        </div>
      ))}
    </dl>
  );
}

function GateAccessCard({
  infrastructure,
  actions,
  onOpenAction,
}: {
  infrastructure: Record<string, unknown>;
  actions: readonly GameActionView[];
  onOpenAction: DeskProps['onOpenAction'];
}) {
  const gates = Array.isArray(infrastructure['gates'])
    ? infrastructure['gates'].map(asRecord)
    : [];
  const repair = actions.find(
    (action) => action.toolName === 'repair_infrastructure_asset',
  );
  const failedGates = gates.filter((gate) => gate['failed'] === true);
  const perimeter = asRecord(infrastructure['perimeter']);
  const securityStatus = asRecord(infrastructure['securityStatus']);
  const exposure = numberValue(perimeter['theftExposureFactor']);
  const deterrence = numberValue(perimeter['theftDeterrenceFactor']);
  const gateUplift = numberValue(perimeter['gateUpliftPct']);
  const failedIds = Array.isArray(perimeter['failedAssetIds'])
    ? perimeter['failedAssetIds'].filter(
        (id): id is string => typeof id === 'string',
      )
    : [];
  return (
    <Card className="lg:col-span-2">
      <CardContent className="space-y-2">
        <CardTitle>Gate access</CardTitle>
        {failedGates.length === 0 ? null : (
          <div
            role="alert"
            className="space-y-1 rounded border border-destructive/50 bg-destructive/10 p-2 text-xs"
          >
            <p className="font-medium text-destructive">
              {failedGates.length} gate{failedGates.length === 1 ? '' : 's'}{' '}
              failed - the perimeter is compromised.
            </p>
            <div className="flex flex-wrap gap-1.5">
              {failedGates.map((gate) => {
                const gateId =
                  typeof gate['id'] === 'string' ? gate['id'] : 'gate';
                return (
                  <Button
                    key={gateId}
                    size="sm"
                    variant="outline"
                    disabled={repair === undefined || !repair.available}
                    title={
                      repair === undefined
                        ? 'No repair action is available in this phase.'
                        : (repair.reason ?? repair.description)
                    }
                    onClick={() =>
                      repair === undefined
                        ? undefined
                        : onOpenAction(repair.id, { assetId: gateId })
                    }
                  >
                    Repair {plainId(gateId)}
                  </Button>
                );
              })}
            </div>
          </div>
        )}
        {gates.length === 0 ? (
          <p className={`text-sm ${MUTED}`}>
            No gates yet. Gates control who and what enters your farm.
          </p>
        ) : (
          <ul className="space-y-2 text-xs">
            {gates.map((gate) => {
              const id = typeof gate['id'] === 'string' ? gate['id'] : 'gate';
              const condition = numberValue(gate['conditionPct']);
              const dueDay = numberValue(gate['dueDay']);
              const daysUntilDue = numberValue(gate['daysUntilDue']);
              const overdueDays = numberValue(gate['overdueDays']);
              const failed = gate['failed'] === true;
              const servesFieldId =
                typeof gate['servesFieldId'] === 'string'
                  ? gate['servesFieldId']
                  : undefined;
              const lastInspectedDay = numberValue(gate['lastInspectedDay']);
              const lock = asRecord(gate['lock']);
              const lockSite =
                typeof lock['siteId'] === 'string' ? lock['siteId'] : 'yard';
              const locksInstalled = lock['installed'] === true;
              const access = Array.isArray(gate['access'])
                ? gate['access'].map(asRecord)
                : [];
              const inspection =
                overdueDays !== undefined && overdueDays > 0
                  ? `overdue ${overdueDays} day${overdueDays === 1 ? '' : 's'}`
                  : daysUntilDue === undefined
                    ? undefined
                    : `${daysUntilDue} day${daysUntilDue === 1 ? '' : 's'} until inspection`;
              return (
                <li key={id} className="space-y-1 rounded border p-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="outline">Gate</Badge>
                    <span title={id}>{plainId(id)}</span>
                    <span className={`text-[10px] ${MUTED}`}>{id}</span>
                    {failed ? (
                      <Badge variant="destructive" className="ml-auto">
                        failed
                      </Badge>
                    ) : (
                      <Badge variant="secondary" className="ml-auto">
                        passable
                      </Badge>
                    )}
                  </div>
                  {condition === undefined ? null : (
                    <MetricGauge
                      label="Condition"
                      value={condition}
                      tone={
                        condition < 40
                          ? 'danger'
                          : condition < 70
                            ? 'warning'
                            : 'success'
                      }
                    />
                  )}
                  <p className={MUTED}>
                    Serves{' '}
                    {servesFieldId === undefined
                      ? 'yard and all fields'
                      : `field ${servesFieldId}`}
                    {dueDay === undefined ? '' : ` · due day ${dueDay}`}
                    {inspection === undefined ? '' : ` · ${inspection}`}
                  </p>
                  <p className={MUTED}>
                    Last inspected:{' '}
                    {lastInspectedDay === undefined
                      ? 'never'
                      : `day ${lastInspectedDay}`}
                  </p>
                  <div>
                    <h4 className={HEADING}>Access list</h4>
                    <ul className="space-y-0.5">
                      {access.map((entry, index) => {
                        const name =
                          typeof entry['entry'] === 'string'
                            ? entry['entry']
                            : 'entry';
                        const state =
                          typeof entry['state'] === 'string'
                            ? entry['state']
                            : 'open';
                        const reason =
                          typeof entry['reason'] === 'string'
                            ? entry['reason']
                            : '';
                        return (
                          <li
                            key={`${name}-${index}`}
                            className="flex flex-wrap items-center gap-2"
                          >
                            <span title={name}>{plainId(name)}</span>
                            <span className={`text-[10px] ${MUTED}`}>
                              {name}
                            </span>
                            <Badge
                              variant={
                                state === 'blocked'
                                  ? 'destructive'
                                  : state === 'locked'
                                    ? 'secondary'
                                    : 'outline'
                              }
                            >
                              {state}
                            </Badge>
                            <span className={MUTED}>{reason}</span>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                  <p className="flex flex-wrap items-center gap-2">
                    <Badge variant={locksInstalled ? 'secondary' : 'outline'}>
                      Locks: {locksInstalled ? 'installed' : 'not installed'}
                    </Badge>
                    <span className={MUTED}>at {lockSite}</span>
                  </p>
                </li>
              );
            })}
          </ul>
        )}
        <p className={`text-xs ${MUTED}`}>
          Theft exposure{' '}
          {exposure === undefined ? 'unavailable' : `${exposure.toFixed(2)}x`}
          {gateUplift === undefined
            ? ''
            : ` · gate contributed +${gateUplift}%`}
          {deterrence === undefined
            ? ''
            : ` · deterrence factor ${deterrence.toFixed(2)}x`}
          {failedIds.length === 0
            ? ''
            : ` · failed perimeter: ${failedIds.join(', ')}`}
        </p>
        <DeterrenceBreakdown status={securityStatus} />
        <p className={`text-xs ${MUTED}`}>
          Per-gate latches and a worker or machine allow-list are not modelled
          yet; this card shows the lock and access state the engine publishes.
        </p>
      </CardContent>
    </Card>
  );
}

export function SecurityDesk({
  context,
  detail,
  actions,
  onOpenAction: open,
}: DeskProps) {
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<EntityRecordView | undefined>();

  const records = context.records.filter((record) =>
    SECURITY_RECORD.test(`${record.kind} ${record.id} ${record.label ?? ''}`),
  );
  const controls = records.filter((record) =>
    /control/i.test(`${record.kind} ${record.id}`),
  );
  const alarms = records.filter(isAlarmRecord);
  const openAlarms = openAlarmCount(records, context.alerts);

  const theftLog = (detail?.inbox ?? []).filter((entry) =>
    /theft|stolen|break|trespass|alarm/i.test(`${entry.tool} ${entry.text}`),
  );
  const infrastructure = asRecord(context.desks?.infrastructure);
  const securityStatus = asRecord(infrastructure['securityStatus']);
  const powerSeam = asRecord(infrastructure['power']);
  const hasSecurityStatus = Object.keys(securityStatus).length > 0;
  const deterrenceFactor = numberValue(securityStatus['theftDeterrenceFactor']);
  const patrolDaysRemaining = numberValue(
    securityStatus['patrolDaysRemaining'],
  );
  const securityControls = Array.isArray(securityStatus['controls'])
    ? securityStatus['controls'].map(asRecord)
    : [];
  const securityCameras = Array.isArray(securityStatus['securityCameras'])
    ? securityStatus['securityCameras'].map(asRecord)
    : [];
  const securityFences = (context.desks?.infrastructure?.assets ?? []).filter(
    (asset) => asset.kind === 'fence',
  );

  const needle = query.trim().toLowerCase();
  const grouped = new Map<string, EntityRecordView[]>();
  for (const record of records) {
    const hay =
      `${record.kind} ${record.id} ${record.label ?? ''}`.toLowerCase();
    if (needle !== '' && !hay.includes(needle)) continue;
    grouped.set(record.kind, [...(grouped.get(record.kind) ?? []), record]);
  }

  const selectedMetrics =
    selected === undefined ? [] : liveMetricsFor(selected, context);
  const quickActions = actions
    .filter((action) =>
      SECURITY_TOOL.test(
        `${action.toolName} ${action.description} ${action.label}`,
      ),
    )
    .sort(
      (left, right) =>
        Number(right.available) - Number(left.available) ||
        left.label.localeCompare(right.label),
    )
    .slice(0, 12);

  return (
    <section aria-label="Security desk" className="space-y-3">
      <header className="flex flex-wrap items-center gap-2">
        <h2 className="mr-auto text-lg font-semibold">Security desk</h2>
        <Badge variant="secondary">Controls: {controls.length}</Badge>
        <Badge variant="secondary">Alarms: {alarms.length}</Badge>
        {openAlarms === 0 ? (
          <Badge variant="outline">No open alarms</Badge>
        ) : (
          <Badge variant="destructive">Open alarms: {openAlarms}</Badge>
        )}
      </header>

      <StatStrip
        items={[
          { label: 'Installed controls', value: controls.length },
          { label: 'Alarm records', value: alarms.length },
          { label: 'Open alarms', value: openAlarms },
          { label: 'Inbox security notes', value: theftLog.length },
        ]}
      />

      <div className="grid gap-2 md:grid-cols-3">
        {deterrenceFactor === undefined ? (
          <Unavailable
            label="Deterrence meter"
            reason="the theft deterrence factor is not published for this run"
          />
        ) : (
          <Card>
            <CardContent className="space-y-1">
              <p className={HEADING}>Deterrence meter</p>
              <p className="text-sm tabular-nums">
                {deterrenceFactor.toFixed(2)}x
              </p>
              <DeterrenceBreakdown status={securityStatus} />
            </CardContent>
          </Card>
        )}
        {patrolDaysRemaining === undefined ? (
          <Unavailable
            label="Patrol clock"
            reason="patrol stamps are not published as records"
          />
        ) : (
          <Card>
            <CardContent className="space-y-1">
              <p className={HEADING}>Patrol clock</p>
              <p className="text-sm tabular-nums">
                {patrolDaysRemaining === 0
                  ? 'No fresh patrol'
                  : `${patrolDaysRemaining} day${
                      patrolDaysRemaining === 1 ? '' : 's'
                    } of cover left`}
              </p>
              <p className={`text-xs ${MUTED}`}>
                A patrol refreshes cover for 7 days; a fresh one cuts realized
                theft loss by 10%.
              </p>
            </CardContent>
          </Card>
        )}
        {hasSecurityStatus ? (
          <Card>
            <CardContent className="space-y-1">
              <p className={HEADING}>Power state</p>
              <p className="text-sm">
                {(typeof powerSeam['gridUp'] === 'boolean'
                  ? powerSeam['gridUp']
                  : securityStatus['powered'] === true)
                  ? 'Grid up: powered controls are live'
                  : 'No power: powered controls are offline'}
                {typeof powerSeam['gridUp'] === 'boolean' &&
                powerSeam['gridUp'] === false &&
                typeof powerSeam['cause'] === 'string'
                  ? ` · ${powerSeam['cause']}`
                  : ''}
              </p>
              {typeof powerSeam['outageDaysRemaining'] === 'number' ? (
                <p className={`text-xs ${MUTED}`}>
                  {powerSeam['outageDaysRemaining']} day
                  {powerSeam['outageDaysRemaining'] === 1 ? '' : 's'} of
                  outage left
                </p>
              ) : null}
              <p className={`text-xs ${MUTED}`}>
                {
                  securityControls.filter(
                    (control) => control['powered'] === true,
                  ).length
                }{' '}
                of {securityControls.length} installed controls are powered.
              </p>
            </CardContent>
          </Card>
        ) : (
          <Unavailable
            label="Power state"
            reason="control power is resolved per control inside the engine"
          />
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Input
          aria-label="Search security records"
          placeholder="Search controls and alarms…"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          className="max-w-xs"
        />
        {quickActions.slice(0, 3).map((action) => (
          <Button
            key={action.id}
            size="sm"
            variant="outline"
            disabled={!action.available}
            title={action.reason ?? action.description}
            onClick={() => open(action.id, prefillFor(action, selected))}
          >
            {action.label}
          </Button>
        ))}
      </div>

      <div className="grid gap-3 lg:grid-cols-2">
        <Card>
          <CardContent className="space-y-2">
            <CardTitle>Control catalogue</CardTitle>
            {controls.length === 0 ? (
              <p className={`text-sm ${MUTED}`}>
                No security controls installed. Lighting, alarms, locks and GPS
                trackers are bought with the install action.
              </p>
            ) : (
              <ul className="space-y-1 text-xs">
                {controls.map((record) => (
                  <li key={`${record.kind}:${record.id}`}>
                    <button
                      type="button"
                      aria-pressed={selected?.id === record.id}
                      onClick={() =>
                        setSelected((current) =>
                          current?.id === record.id ? undefined : record,
                        )
                      }
                      className="flex w-full flex-wrap items-baseline gap-2 rounded px-2 py-1 text-left hover:bg-muted aria-pressed:bg-muted"
                    >
                      <span title={record.id}>{plainId(record.id)}</span>
                      <span className={`text-[10px] ${MUTED}`}>
                        {record.id}
                      </span>
                      <span className={MUTED}>
                        {record.label ?? record.kind}
                      </span>
                      {typeof record.fields?.['conditionPct'] === 'number' ? (
                        <span className="ml-auto">
                          condition {record.fields['conditionPct']}%
                        </span>
                      ) : null}
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {selected === undefined ? (
              <p className={`text-xs ${MUTED}`}>Select a record to inspect.</p>
            ) : (
              <div className="rounded border p-2">
                <h3 className={HEADING}>
                  {titleCase(selected.kind)} {plainId(selected.id)}
                </h3>
                <RecordFacts record={selected} />
                {selectedMetrics.length === 0 ? null : (
                  <dl className="mt-1 grid grid-cols-2 gap-x-3 text-xs">
                    {selectedMetrics.map((metric) => (
                      <div key={metric.label} className="contents">
                        <dt className={MUTED}>{titleCase(metric.label)}</dt>
                        <dd className="text-right tabular-nums">
                          {formatValue(metric.label, metric.value)}
                        </dd>
                      </div>
                    ))}
                  </dl>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-2">
            <CardTitle>Alarm inbox</CardTitle>
            {alarms.length === 0 && context.alerts.length === 0 ? (
              <p className={`text-sm ${MUTED}`}>No alarms or alerts today.</p>
            ) : (
              <ul className="space-y-1 text-xs">
                {alarms.map((record) => (
                  <li
                    key={`${record.kind}:${record.id}`}
                    className="flex flex-wrap items-center gap-2 border-b pb-1 last:border-b-0"
                  >
                    <span title={record.id}>{plainId(record.id)}</span>
                    <span className={`text-[10px] ${MUTED}`}>{record.id}</span>
                    <Badge
                      variant={
                        investigated(record) === true
                          ? 'secondary'
                          : 'destructive'
                      }
                    >
                      {investigated(record) === true ? 'investigated' : 'open'}
                    </Badge>
                    {typeof record.fields?.['siteId'] === 'string' ? (
                      <span className={MUTED}>
                        site {record.fields['siteId']}
                      </span>
                    ) : null}
                    {investigated(record) === true
                      ? null
                      : (() => {
                          const action = actions.find(
                            (entry) =>
                              entry.toolName === 'investigate_security_alarm' &&
                              entry.available,
                          );
                          if (action === undefined) return null;
                          return (
                            <Button
                              size="sm"
                              variant="outline"
                              className="ml-auto"
                              title={action.reason ?? action.description}
                              onClick={() =>
                                open(action.id, prefillFor(action, record))
                              }
                            >
                              {action.label}
                            </Button>
                          );
                        })()}
                  </li>
                ))}
                {context.alerts
                  .filter((alert) =>
                    /security|alarm|theft/i.test(
                      typeof alert === 'string' ? alert : JSON.stringify(alert),
                    ),
                  )
                  .slice(0, 8)
                  .map((alert, index) => (
                    <li
                      key={`alert-${index}`}
                      className="border-b pb-1 text-destructive last:border-b-0"
                    >
                      {typeof alert === 'string'
                        ? alert
                        : ((asRecord(alert)['message'] as string | undefined) ??
                          JSON.stringify(alert).slice(0, 160))}
                    </li>
                  ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <IncidentsCard
          incidents={context.desks?.incidents}
          floodProtected={context.desks?.floodProtected}
          today={context.session.day}
          machines={context.machines}
          structures={context.desks?.infrastructure?.structures}
          assets={context.desks?.infrastructure?.assets}
          onOpenAction={open}
        />

        <FloodWatchCard
          incidents={context.desks?.incidents}
          floodProtected={context.desks?.floodProtected}
          weatherDays={context.weather.days}
          actions={actions}
          onOpenAction={open}
        />

        <GateAccessCard
          infrastructure={infrastructure}
          actions={actions}
          onOpenAction={open}
        />

        <Card>
          <CardContent className="space-y-2">
            <CardTitle>Fence assets</CardTitle>
            {securityFences.length === 0 ? (
              <p className={`text-sm ${MUTED}`}>
                No perimeter fence assets are recorded.
              </p>
            ) : (
              <ul className="space-y-1 text-xs">
                {securityFences.map((asset) => (
                  <li
                    key={asset.id}
                    className="flex flex-wrap items-center gap-2"
                  >
                    <span title={asset.id}>{plainId(asset.id)}</span>
                    <Badge variant={asset.failed ? 'destructive' : 'secondary'}>
                      {asset.failed ? 'failed' : 'serviceable'}
                    </Badge>
                    <span className={MUTED}>
                      condition {asset.conditionPct}%
                    </span>
                    <span className={MUTED}>due day {asset.dueDay}</span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-2">
            <CardTitle>Cameras</CardTitle>
            {securityCameras.length === 0 ? (
              <p className={`text-sm ${MUTED}`}>
                No security cameras are installed.
              </p>
            ) : (
              <ul className="space-y-1 text-xs">
                {securityCameras.map((camera) => {
                  const id =
                    typeof camera['id'] === 'string' ? camera['id'] : 'camera';
                  const condition = numberValue(camera['conditionPct']);
                  const powered = camera['powered'] === true;
                  return (
                    <li key={id} className="flex flex-wrap items-center gap-2">
                      <span title={id}>{plainId(id)}</span>
                      <Badge variant={powered ? 'secondary' : 'destructive'}>
                        {powered ? 'powered' : 'no power'}
                      </Badge>
                      {condition === undefined ? null : (
                        <span className={MUTED}>condition {condition}%</span>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardContent className="space-y-2">
            <CardTitle>Theft and incident log</CardTitle>
            {theftLog.length === 0 ? (
              <p className={`text-sm ${MUTED}`}>
                No theft, alarm or incident notes in this session's inbox yet.
              </p>
            ) : (
              <ul className="space-y-1 text-xs">
                {theftLog.slice(0, 12).map((entry) => (
                  <li
                    key={entry.id}
                    className="flex gap-2 border-b pb-1 last:border-b-0"
                  >
                    <Badge variant="outline">{entry.tool}</Badge>
                    <span className="min-w-0 flex-1">
                      {entry.text.slice(0, 240)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
            <p className={`text-xs ${MUTED}`}>
              Each note keeps the tool that produced it; the deterrence meter
              above shows the engine's own camera, control, patrol and exposure
              factors when the run publishes them.
            </p>
          </CardContent>
        </Card>
      </div>
    </section>
  );
}
