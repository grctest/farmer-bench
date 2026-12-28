import { type ReactNode, useState } from 'react';
import { Clock, PublishedValue } from '@/components/common/game-ui';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  type SprayerHygieneView,
  sprayerHygieneDesk,
} from '@/game/desk-views';
import { fieldEntityLabel, toolCapabilityLabel } from '@/game/entity-label';
import { asRecord } from '@/game/format.ts';
import { money } from '@/lib/format';
import type { DeskProps } from './desk-types';

// @lat: [[web-client#Web client#Components#Sprayer care card]]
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
const HEAD =
  'mb-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground';

type LabelGateRow = NonNullable<SprayerHygieneView['labelCheckRows']>[number];

/**
 * Per-field label gates, one decision point per row. Every number is the
 * engine's published value; a null or a name in `notPublished` prints an
 * explicit not-published state, never a client-side gate or a fabricated zero.
 */
function FieldLabelGates({
  rows,
  currentDay,
}: {
  rows: readonly LabelGateRow[];
  currentDay?: number;
}) {
  const [plannedBufferText, setPlannedBufferText] = useState('');
  const plannedBufferM = plannedBufferText.trim() === ''
    ? undefined
    : Number(plannedBufferText);
  // The wire uses null for "engine published no value"; PublishedValue takes
  // undefined for the same state.
  const pub = (value: number | null): number | undefined => value ?? undefined;
  const gates = (
    row: LabelGateRow,
  ): readonly (readonly [string, ReactNode])[] => {
    const reentryHoursLeft =
      row.reiHours !== null && row.hoursSinceApplication !== null
        ? Math.max(0, row.reiHours - row.hoursSinceApplication)
        : undefined;
    const harvestDaysLeft =
      row.harvestDay !== null && currentDay !== undefined
        ? row.harvestDay - currentDay
        : undefined;
    return [
    [
      'Rate',
      <span className="tabular-nums">
        <PublishedValue value={pub(row.rateLbPerAcre)} unit="lb/ac" /> / max{' '}
        <PublishedValue value={pub(row.maxRateLbPerAcre)} unit="lb/ac" />
      </span>,
    ],
    [
      'Applied this year',
      <PublishedValue
        value={pub(row.annualAppliedLbPerAcre)}
        unit="lb/ac"
        field="Annual applied"
        reason="The engine did not publish an annual total for this field."
      />,
    ],
    [
      'Annual max',
      <PublishedValue value={pub(row.annualMaxRateLbPerAcre)} unit="lb/ac" />,
    ],
    [
      'Buffer',
      <PublishedValue value={pub(row.bufferM)} unit="m" />,
    ],
    [
      'Distance to sensitive',
      <PublishedValue value={pub(row.distanceToSensitiveM)} unit="m" />,
    ],
    [
      'Wind',
      <span className="tabular-nums">
        <PublishedValue value={pub(row.observedWindMph)} unit="mph" /> / max{' '}
        <PublishedValue value={pub(row.windMaxMph)} unit="mph" />
        {row.observedWindMph !== null &&
        row.windMaxMph !== null &&
        row.windMaxMph > 0 &&
        row.observedWindMph > row.windMaxMph ? (
          <span className="ml-1 text-destructive">
            · over the limit: widen the setback ×
            {Math.round((row.observedWindMph / row.windMaxMph) * 100) / 100}
          </span>
        ) : null}
      </span>,
    ],
    [
      'REI',
      <span className="tabular-nums">
        <PublishedValue value={pub(row.reiHours)} unit="h" /> · since
        application <PublishedValue value={pub(row.hoursSinceApplication)} unit="h" />
      </span>,
    ],
    [
      'PHI',
      <span className="tabular-nums">
        <PublishedValue value={pub(row.phiDays)} unit="days" /> · harvest day{' '}
        <PublishedValue value={pub(row.harvestDay)} />
      </span>,
    ],
    [
      'Plant-back',
      <span className="tabular-nums">
        <PublishedValue value={pub(row.plantBackDays)} unit="days" /> required
        · <PublishedValue value={pub(row.plantBackElapsedDays)} unit="days" />{' '}
        elapsed
      </span>,
    ],
    ...(reentryHoursLeft === undefined
      ? []
      : ([
          [
            'Earliest re-entry',
            <span className="tabular-nums">
              {reentryHoursLeft <= 0
                ? 'cleared'
                : `in ${reentryHoursLeft} h`}
            </span>,
          ],
        ] as const)),
    ...(harvestDaysLeft === undefined
      ? []
      : ([
          [
            'Earliest harvest',
            <span className="tabular-nums">
              {harvestDaysLeft <= 0
                ? 'cleared'
                : `in ${harvestDaysLeft} d`}
            </span>,
          ],
        ] as const)),
  ];
  };
  return (
    <section aria-label="Label gates by field" className="space-y-1.5">
      <h4 className={HEAD}>Label gates by field</h4>
      <p className="text-[11px] text-muted-foreground">
        Label rates are published in lb/ac; the spray form's rate is in L/ac.
        Convert with the product label before entering the rate.
      </p>
      <label className="flex items-center gap-2 text-[11px]">
        Plan a buffer (m)
        <input
          type="number"
          min={0}
          aria-label="Plan a buffer in metres"
          value={plannedBufferText}
          onChange={(event) => setPlannedBufferText(event.target.value)}
          className="w-20 rounded border bg-background px-1.5 py-0.5"
        />
      </label>
      {rows.map((row) => (
        <div key={row.fieldId} className="rounded border p-2 text-xs">
          <p className="font-medium">
            {fieldEntityLabel({
              fieldId: row.fieldId,
              crop: row.cropId ?? undefined,
            })}
            {row.stage === null ? null : ` · ${row.stage}`}
          </p>
          <dl className="mt-1 grid gap-x-3 gap-y-0.5 sm:grid-cols-2">
            {gates(row).map(([label, value]) => (
              <div key={label} className="flex flex-wrap justify-between gap-2">
                <dt className={MUTED}>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
          {row.notPublished.length === 0 ? null : (
            <p className="mt-1 text-[11px] text-muted-foreground">
              Not published: {row.notPublished.join(', ')}.
            </p>
          )}
          {row.reasons.map((reason) => (
            <p key={reason} className="mt-1 text-destructive">
              Block: {reason}
            </p>
          ))}
          <p className="mt-1 text-[11px] text-muted-foreground">
            {row.strict ? 'Strict label mode' : 'Standard label mode'} · next
            step: {toolCapabilityLabel(row.enablingTool)}
          </p>
          {plannedBufferM !== undefined &&
          Number.isFinite(plannedBufferM) &&
          row.distanceToSensitiveM !== null ? (
            <p className="mt-1 text-[11px] text-muted-foreground">
              Planned buffer {plannedBufferM} m vs {row.distanceToSensitiveM} m
              to the sensitive site -{' '}
              {plannedBufferM <= row.distanceToSensitiveM
                ? 'clears.'
                : 'too close; widen the buffer.'}
            </p>
          ) : null}
        </div>
      ))}
    </section>
  );
}

/**
 * Sprayer care card: tank residue by machine, stored product with shelf life,
 * pollinator notices with their validity, rinsate records and contamination.
 * Every number repeats the server projection; missing values print
 * `Not published` with the engine's reason.
 */
export function SprayerHygieneCard({
  context,
  actions,
  onOpenAction,
}: Pick<DeskProps, 'context' | 'actions' | 'onOpenAction'>) {
  const [pendingIllegal, setPendingIllegal] = useState<string | undefined>(
    undefined,
  );
  const sprayer = sprayerHygieneDesk(context);
  const open = actions.find(
    (action) => action.id === 'tool:manage_sprayer' && action.available,
  );
  const run = (values: Record<string, unknown>): void => {
    if (open !== undefined) onOpenAction(open.id, values);
  };
  if (sprayer === undefined) {
    return (
      <Card size="sm">
        <CardHeader>
          <CardTitle>Sprayer care</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-xs">
          <p className={MUTED}>
            No sprayer registered yet. Register your machine to begin tracking
            residue and storage.
          </p>
          {open === undefined ? (
            <p className={MUTED}>
              The sprayer tool is not available in this phase.
            </p>
          ) : (
            <Button size="sm" onClick={() => run({ action: 'register' })}>
              Register a sprayer
            </Button>
          )}
        </CardContent>
      </Card>
    );
  }
  const residueLoads = sprayer.machines.filter(
    (machine) => machine.residueProductId !== undefined,
  ).length;
  // Resolve an engine product id to its catalog name; the raw id stays in the
  // row title so support can still match the wire value.
  const productLabel = (productId: string): string =>
    context.products.find((product) => product.productId === productId)?.name ??
    plainId(productId);
  const expiredNotices = sprayer.notices.filter(
    (notice) => notice.expired,
  ).length;
  const expiredStock = sprayer.storage.filter((item) => item.expired).length;
  const bloomAlerts = context.alerts
    .map((raw) => asRecord(raw))
    .flatMap((entry) => {
      const id = typeof entry['id'] === 'string' ? entry['id'] : undefined;
      const message =
        typeof entry['message'] === 'string' ? entry['message'] : undefined;
      if (id === undefined || message === undefined) return [];
      return /bloom|pollinator|apiary/i.test(`${id} ${message}`)
        ? [{ id, message }]
        : [];
    })
    .slice(0, 4);
  return (
    <Card size="sm">
      <CardHeader>
        <CardTitle>Sprayer care</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3 text-xs">
        <div className="flex flex-wrap gap-1.5">
          <Badge variant="outline">
            {sprayer.machines.length} machine
            {sprayer.machines.length === 1 ? '' : 's'}
          </Badge>
          <Badge variant={residueLoads > 0 ? 'destructive' : 'outline'}>
            {residueLoads} residue load{residueLoads === 1 ? '' : 's'}
          </Badge>
          <Badge variant="outline">
            {sprayer.notices.length} notice
            {sprayer.notices.length === 1 ? '' : 's'}
            {expiredNotices > 0 ? ` · ${expiredNotices} expired` : ''}
          </Badge>
          <Badge variant="outline">
            {sprayer.rinsate.length} rinsate record
            {sprayer.rinsate.length === 1 ? '' : 's'}
          </Badge>
          {expiredStock === 0 ? null : (
            <Badge variant="destructive">{expiredStock} expired stock</Badge>
          )}
        </div>

        <section aria-label="Registered sprayers">
          <h4 className={HEAD}>Machines &amp; tank residue</h4>
          <p className={`text-[10px] ${MUTED}`}>
            Residue is tracked per machine and per tank: cleaning one leaves
            the other&apos;s residue in place.
          </p>
          {sprayer.machines.length === 0 ? (
            <p className={MUTED}>No machine is registered yet.</p>
          ) : (
            <ul className="space-y-1.5">
              {sprayer.machines.map((machine) => (
                <li
                  key={machine.machineId}
                  className="flex flex-wrap items-center gap-1.5 rounded border p-1.5"
                >
                  <span title={machine.machineId}>{plainId(machine.machineId)}</span>
                  {machine.residueProductId === undefined ? (
                    <Badge variant="outline">Clean to load</Badge>
                  ) : (
                    <Badge
                      variant="destructive"
                      title={machine.residueProductId}
                    >
                      Residue: {productLabel(machine.residueProductId)}
                      {machine.residueMode === undefined
                        ? ''
                        : ` (${machine.residueMode})`}
                    </Badge>
                  )}
                  <span className={MUTED}>
                    {machine.lastCleanoutDay === undefined
                      ? 'No cleanout recorded'
                      : `Last cleanout day ${machine.lastCleanoutDay}`}
                  </span>
                  {machine.changeoverRequirement === undefined ||
                  machine.changeoverRequirement === null ? null : (
                    <Badge variant="destructive">
                      Changeover required: {machine.changeoverRequirement} -
                      clean before loading another product class
                    </Badge>
                  )}
                  <span className={`${MUTED} tabular-nums`}>
                    Cleanout {money(sprayer.cleanoutCostCents)} ·{' '}
                    {sprayer.cleanoutLabourHours} crew h ·{' '}
                    {sprayer.cleanoutWaterLitres} L water
                  </span>
                  {open === undefined ? null : (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        run({
                          action: 'clean',
                          machineId: machine.machineId,
                        })
                      }
                    >
                      Clean · {money(sprayer.cleanoutCostCents)}
                    </Button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>

        {sprayer.labelCheck === undefined ? null : (
          <section aria-label="Label pre-flight">
            <h4 className={HEAD}>Label pre-flight</h4>
            <p className="text-[11px] text-muted-foreground">
              Rates here are lb/ac; the spray form takes L/ac. Convert with the
              product label before typing the form rate.
            </p>
            <dl className="grid gap-x-3 gap-y-0.5 sm:grid-cols-2">
              <div className="flex justify-between gap-2">
                <dt className={MUTED}>Crop stage</dt>
                <dd>{sprayer.labelCheck.stage ?? 'Not published'}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className={MUTED}>Product</dt>
                <dd title={sprayer.labelCheck.productId}>
                  {sprayer.labelCheck.productId === undefined
                    ? 'None selected'
                    : productLabel(sprayer.labelCheck.productId)}
                </dd>
              </div>
              <div className="flex justify-between gap-2 tabular-nums">
                <dt className={MUTED}>Rate</dt>
                <dd>
                  {sprayer.labelCheck.rateLbPerAcre} lb/ac
                  {sprayer.labelCheck.annualAppliedLbPerAcre === 0
                    ? ''
                    : ` · ${sprayer.labelCheck.annualAppliedLbPerAcre} lb/ac this year`}
                </dd>
              </div>
              <div className="flex justify-between gap-2 tabular-nums">
                <dt className={MUTED}>Buffer</dt>
                <dd>
                  {sprayer.labelCheck.bufferM} m required
                  {sprayer.labelCheck.distanceToSensitiveM === undefined
                    ? ' · distance Not published'
                    : ` · ${sprayer.labelCheck.distanceToSensitiveM} m to sensitive site`}
                </dd>
              </div>
              <div className="flex justify-between gap-2 tabular-nums">
                <dt className={MUTED}>Pending harvest</dt>
                <dd>
                  {sprayer.labelCheck.harvestDay === undefined
                    ? 'None'
                    : `Day ${sprayer.labelCheck.harvestDay}`}
                </dd>
              </div>
              <div className="flex justify-between gap-2 tabular-nums">
                <dt className={MUTED}>Hours since application</dt>
                <dd>
                  <PublishedValue
                    value={sprayer.labelCheck.hoursSinceApplication}
                    unit="h"
                  />
                </dd>
              </div>
              <div className="flex justify-between gap-2 tabular-nums">
                <dt className={MUTED}>Plant-back</dt>
                <dd>
                  <Clock
                    kind="plant-back"
                    remaining={
                      sprayer.labelCheck.plantBackElapsedDays === undefined ||
                      sprayer.labelCheck.plantBackRequiredDays === undefined
                        ? undefined
                        : Math.max(
                            0,
                            sprayer.labelCheck.plantBackRequiredDays -
                              sprayer.labelCheck.plantBackElapsedDays,
                          )
                    }
                    {...(sprayer.labelCheck.plantBackRequiredDays === undefined
                      ? {}
                      : {
                          interval:
                            sprayer.labelCheck.plantBackRequiredDays,
                        })}
                    {...(sprayer.labelCheck.plantBackElapsedDays === undefined
                      ? {}
                      : {
                          detail: `${sprayer.labelCheck.plantBackElapsedDays} of ${sprayer.labelCheck.plantBackRequiredDays ?? '?'} days elapsed`,
                        })}
                  />
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className={MUTED}>Mode of action</dt>
                <dd>{sprayer.labelCheck.modeOfAction ?? 'Not published'}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className={MUTED}>Strict label mode</dt>
                <dd>{sprayer.labelCheck.strict ? 'On' : 'Off'}</dd>
              </div>
            </dl>
            {sprayer.labelCheck.reasons.map((reason) => (
              <p key={reason} className="text-destructive">
                Block: {reason}
              </p>
            ))}
          </section>
        )}

        {sprayer.labelCheckRows === undefined ||
        sprayer.labelCheckRows.length === 0 ? null : (
          <FieldLabelGates
            rows={sprayer.labelCheckRows}
            currentDay={context.session.day}
          />
        )}

        <section aria-label="Stored pesticide">
          <h4 className={HEAD}>Stored product</h4>
          {sprayer.storage.length === 0 ? (
            <p className={MUTED}>No stored pesticide is recorded.</p>
          ) : (
            <ul className="space-y-0.5">
              {sprayer.storage.map((item) => (
                <li
                  key={`${item.productId}:${item.expiryYearIndex}:${item.expiryDay}`}
                  className="flex flex-wrap items-baseline gap-2 tabular-nums"
                >
                  <span title={item.productId}>{productLabel(item.productId)}</span>
                  <span>{item.quantityL} L</span>
                  <span className={MUTED}>
                    expires year {item.expiryYearIndex} day {item.expiryDay}
                  </span>
                  {item.expired ? (
                    <Badge variant="destructive">Expired</Badge>
                  ) : (
                    <Badge variant="outline">
                      {item.daysToExpiry} days left
                    </Badge>
                  )}
                  <span className={MUTED}>
                    efficacy ×{item.efficacy.toFixed(3)}
                  </span>
                </li>
              ))}
            </ul>
          )}
          {open === undefined ? null : (
            <Button
              size="sm"
              variant="outline"
              className="mt-1"
              onClick={() => run({ action: 'inventory' })}
            >
              Record stored product
            </Button>
          )}
        </section>

        <section aria-label="Pollinator notices">
          <h4 className={HEAD}>Pollinator notices</h4>
          {sprayer.notices.length === 0 ? (
            <p className={MUTED}>
              No apiary notice yet. A notice covers a bloom spray for{' '}
              {sprayer.noticeValidDays} days.
            </p>
          ) : (
            <ul className="space-y-0.5">
              {sprayer.notices.map((notice) => (
                <li
                  key={notice.id}
                  className="flex flex-wrap items-baseline gap-2 tabular-nums"
                >
                  <span title={notice.fieldId}>{plainId(notice.fieldId)}</span>
                  <span className={MUTED}>apiary {plainId(notice.apiaryId)}</span>
                  <span className={MUTED}>
                    issued year {notice.issuedYearIndex} day {notice.issuedDay}
                  </span>
                  {notice.expired ? (
                    <Badge variant="destructive">Expired - notify again</Badge>
                  ) : (
                    <Badge variant="outline">
                      {notice.daysRemaining} days left
                    </Badge>
                  )}
                </li>
              ))}
            </ul>
          )}
          {bloomAlerts.length === 0 ? null : (
            <ul className="mt-1 space-y-0.5">
              {bloomAlerts.map((alert) => (
                <li key={alert.id} className="text-destructive">
                  Bloom spray alert: {alert.message}
                </li>
              ))}
            </ul>
          )}
          <p className={`text-[10px] ${MUTED}`}>
            A notice stays effective for {sprayer.noticeValidDays} days; notify
            before the bloom spray - a notice issued after spraying is too
            late.
          </p>
          {open === undefined ? null : (
            <Button
              size="sm"
              variant="outline"
              className="mt-1"
              onClick={() => run({ action: 'notify' })}
            >
              Notify an apiary
            </Button>
          )}
        </section>

        <section aria-label="Rinsate disposal">
          <details className="rounded border p-1.5">
            <summary className="cursor-pointer text-[11px] font-medium uppercase tracking-wide">
              Rinsate drawer · {sprayer.rinsate.length} record
              {sprayer.rinsate.length === 1 ? '' : 's'}
            </summary>
            <div className="mt-1 space-y-1">
              <p className={MUTED}>
                Litres on hand: Not published - the engine records disposal
                records, not a tank volume.
              </p>
              <p className={MUTED}>
                Legal disposal costs {money(sprayer.rinsateDisposalCostCents)}.
              </p>
              <p className="text-destructive">
                Illegal dump: {money(sprayer.illegalRinsateFineCents)} fine at{' '}
                {Math.round(sprayer.rinsateDetectionProbability * 100)}%
                detection, and residue stays in the tank.
              </p>
              {sprayer.rinsate.length === 0 ? (
                <p className={MUTED}>No rinsate disposal record yet.</p>
              ) : (
                <ul className="space-y-0.5">
                  {sprayer.rinsate.map((row) => (
                    <li
                      key={row.id}
                      className="flex flex-wrap items-baseline gap-2 tabular-nums"
                    >
                      <span title={row.id}>{plainId(row.id)}</span>
                      <Badge variant={row.legal ? 'outline' : 'destructive'}>
                        {row.legal ? 'Legal' : 'Illegal'}
                      </Badge>
                      {row.legal ? null : (
                        <span className={MUTED}>
                          {row.detected ? 'detected' : 'undetected'}
                        </span>
                      )}
                      <span>cost {money(row.costCents)}</span>
                      {row.fineCents === 0 ? null : (
                        <span className="text-destructive">
                          fine {money(row.fineCents)}
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              )}
              {open === undefined || sprayer.machines.length === 0 ? null : (
                <ul className="space-y-1">
                  {sprayer.machines.map((machine) => (
                    <li
                      key={`rinsate-${machine.machineId}`}
                      className="flex flex-wrap items-center gap-1.5"
                    >
                      <span className={MUTED} title={machine.machineId}>
                        {plainId(machine.machineId)}
                      </span>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          run({
                            action: 'rinsate',
                            machineId: machine.machineId,
                            legal: true,
                          })
                        }
                      >
                        Dispose legally ·{' '}
                        {money(sprayer.rinsateDisposalCostCents)}
                      </Button>
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => setPendingIllegal(machine.machineId)}
                      >
                        Record an illegal dump
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
              {pendingIllegal === undefined ? null : (
                <div
                  role="alert"
                  className="mt-1 space-y-1 rounded border border-destructive/40 p-2 text-[11px]"
                >
                  <p className="text-destructive">
                    Confirm illegal dump for {plainId(pendingIllegal)}:
                    {' '}
                    {money(sprayer.illegalRinsateFineCents)} fine at{' '}
                    {Math.round(sprayer.rinsateDetectionProbability * 100)}%
                    detection, and the residue stays in the tank.
                  </p>
                  <p className={MUTED}>
                    Pending disposal: {plainId(pendingIllegal)} — nothing is
                    recorded until you confirm.
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={() => {
                        const machineId = pendingIllegal;
                        setPendingIllegal(undefined);
                        run({
                          action: 'rinsate',
                          machineId,
                          legal: false,
                        });
                      }}
                    >
                      Confirm illegal dump
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setPendingIllegal(undefined)}
                    >
                      Cancel
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </details>
        </section>

        {sprayer.contamination.length === 0 ? null : (
          <section aria-label="Contamination">
            <h4 className={HEAD}>Contamination</h4>
            <ul className="space-y-0.5">
              {sprayer.contamination.map((row) => (
                <li
                  key={`${row.machineId ?? 'field'}:${row.fieldId}`}
                  className="flex flex-wrap items-baseline gap-2 tabular-nums"
                >
                  <span title={row.fieldId}>{plainId(row.fieldId)}</span>
                  {row.machineId === undefined ? null : (
                    <span className={MUTED} title={row.machineId}>{plainId(row.machineId)}</span>
                  )}
                  <span>
                    {Math.round(row.efficacyDebit * 100)}% efficacy debit
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {sprayer.boomSpills.length === 0 ? null : (
          <section aria-label="Boom spills">
            <h4 className={HEAD}>Boom spills</h4>
            <ul className="space-y-0.5">
              {sprayer.boomSpills.map((spill) => (
                <li
                  key={spill.id}
                  className="flex flex-wrap items-baseline gap-2"
                >
                  <span title={spill.fieldId}>{plainId(spill.fieldId)}</span>
                  <span className={MUTED} title={spill.machineId}>{plainId(spill.machineId)}</span>
                  <Badge variant={spill.contained ? 'outline' : 'destructive'}>
                    {spill.contained ? 'Contained' : 'Uncontained'}
                  </Badge>
                </li>
              ))}
            </ul>
          </section>
        )}

        {sprayer.unpublished.length === 0 ? null : (
          <section aria-label="Not published">
            <h4 className={HEAD}>Not published</h4>
            <ul className="space-y-0.5">
              {sprayer.unpublished.map((row) => (
                <li key={row.field} className={MUTED}>
                  <span className="font-medium">{row.field}:</span> Not
                  published - {row.reason}
                </li>
              ))}
            </ul>
          </section>
        )}
      </CardContent>
    </Card>
  );
}
