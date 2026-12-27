import { MetricGauge, NotPublished } from '@/components/common/game-ui';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardTitle } from '@/components/ui/card';
import {
  type DairyHerdRow,
  dairyHerdRows,
  dumpThresholdText,
  LACTATION_CYCLE_DAYS,
  LACTATION_DRY_OFF_DAY,
  LACTATION_DRY_PERIOD_DAYS,
  lactationCalendar,
  lactationPhaseLabel,
  milkingSchedule,
  milkSaleGate,
  milkSummary,
  missedMilkingNote,
  sccBand,
  sccBandLabel,
  tankBandLabel,
  tankMarkText,
  withdrawalActive,
} from '@/game/dairy-plan';
import { herdEntityLabel } from '@/game/entity-label';
import { GLOSSARY } from '@/game/glossary';
import { backupBadges } from '@/game/power-plan';
import { toolLabel } from '@/game/tool-labels';
import type { GameActionView } from '@/game/types';
import type { DeskProps } from './desk-types';
import { SaleGateBanner } from './sale-gate-banner';

// @lat: [[web-client#Web client#Components#Dairy desk]]
const DAIRY_ACTION = /dairy|milk|cooler|tank|mastitis/i;
const MUTED = 'text-muted-foreground';
const EMPTY =
  'No milking herd yet. Buy dairy cattle in the Shop, bind a bulk tank before the first milking, and assign a qualified worker to the parlour.';

const BAND_TONE = {
  cool: 'success',
  warm: 'warning',
  critical: 'danger',
  'no-reading': 'default',
} as const;

function prefillFor(
  action: GameActionView,
  herdId: string,
): Record<string, unknown> {
  const key = ['herd_id', 'herdId'].find((entry) =>
    action.propertyKeys.includes(entry),
  );
  return key === undefined ? {} : { [key]: herdId };
}

function dairyActions(
  actions: readonly GameActionView[],
): readonly GameActionView[] {
  return actions
    .filter((action) =>
      DAIRY_ACTION.test(
        `${action.toolName} ${action.label} ${action.description}`,
      ),
    )
    .sort(
      (left, right) =>
        Number(right.available) - Number(left.available) ||
        left.label.localeCompare(right.label),
    );
}

function dumpShareText(share: number | undefined): string {
  if (share === undefined) return 'Dump share not reported.';
  if (share <= 0) return 'No milk discarded.';
  const pct = share * 100;
  return `${pct < 1 ? '<1' : Math.round(pct)}% of milk discarded.`;
}

function withdrawalText(row: DairyHerdRow, currentDay?: number): string {
  const withdrawal = row.withdrawal;
  if (withdrawal === undefined) return 'No withdrawal reported.';
  const parts: string[] = [];
  if (withdrawal.product !== undefined) parts.push(withdrawal.product);
  if (withdrawal.daysRemaining !== undefined && withdrawal.daysRemaining > 0) {
    parts.push(
      `${withdrawal.daysRemaining} day(s) left${
        currentDay === undefined
          ? ''
          : ` · clear on day ${currentDay + withdrawal.daysRemaining}`
      }`,
    );
  } else if (
    withdrawal.ticksRemaining !== undefined &&
    withdrawal.ticksRemaining > 0
  ) {
    parts.push(`${withdrawal.ticksRemaining} tick(s) left`);
  }
  if (withdrawal.blocked === true) parts.push('milk and sales blocked');
  return parts.length === 0
    ? 'Withdrawal clear.'
    : `Withdrawal · ${parts.join(' · ')}.`;
}

function coolerText(row: DairyHerdRow): string {
  if (row.coolerWorking === undefined) return 'Cooler status not reported';
  return row.coolerWorking ? 'Cooler working' : 'Cooler down';
}

function HerdMilkRoom({
  row,
  currentDay,
  currentYearIndex,
  actions,
  onOpenAction,
}: {
  row: DairyHerdRow;
  currentDay: number;
  currentYearIndex: number | undefined;
  actions: readonly GameActionView[];
  onOpenAction: DeskProps['onOpenAction'];
}) {
  const calvingDaysLeft =
    row.calvingDueDay === undefined
      ? undefined
      : row.calvingDueYearIndex === undefined ||
          row.calvingDueYearIndex === currentYearIndex
        ? row.calvingDueDay - currentDay
        : undefined;
  const available = actions.filter(
    (action) => Object.keys(prefillFor(action, row.id)).length > 0,
  );
  const sccBandValue = sccBand(row.scc);
  const milkCheckFactors = [
    row.milkGradeMultiplier,
    row.sccDiscountFactor,
    row.missedMilkingFactor,
  ].filter((value): value is number => value !== undefined);
  const milkCheckNet =
    milkCheckFactors.length === 0
      ? undefined
      : milkCheckFactors.reduce((left, right) => left * right, 1);
  const lactation = lactationCalendar(row.lactationDay);
  const schedule = milkingSchedule(row);
  const missedNote = missedMilkingNote(row);
  const milkTestAction = actions.find(
    (action) =>
      action.available &&
      /milk.?test|test.?milk/i.test(`${action.toolName} ${action.label}`),
  );
  return (
    <section
      aria-label={`Milk room for herd ${row.id}`}
      className="space-y-2 rounded border p-2"
    >
      <div className="flex flex-wrap items-center gap-1.5 text-xs">
        <span title={row.id}>
          {herdEntityLabel({
            herdId: row.id,
            ...(row.head === undefined ? {} : { head: row.head }),
            ...(row.species === undefined ? {} : { species: row.species }),
          })}
        </span>
        {row.species === undefined ? null : (
          <Badge variant="outline">{row.species}</Badge>
        )}
        {row.head === undefined ? null : (
          <Badge variant="secondary">{row.head} head</Badge>
        )}
        <Badge
          variant={
            row.coolerWorking === false
              ? 'destructive'
              : row.coolerWorking === true
                ? 'secondary'
                : 'outline'
          }
        >
          {coolerText(row)}
        </Badge>
        <Badge
          variant={
            withdrawalActive(row.withdrawal) ? 'destructive' : 'secondary'
          }
          className="ml-auto"
        >
          {withdrawalActive(row.withdrawal)
            ? 'Withdrawal active'
            : 'No withdrawal'}
        </Badge>
      </div>

      <SaleGateBanner
        gate={milkSaleGate(row)}
        actions={actions}
        onOpenAction={onOpenAction}
        title={`Milk sale gate · ${row.id}`}
      />

      {row.tankTempC === undefined ? (
        <p className={`text-xs ${MUTED}`}>
          No bulk-tank temperature reported for this herd.
        </p>
      ) : (
        <div className="space-y-1">
          <MetricGauge
            label={`Bulk tank · ${tankBandLabel(row.tankBand)}`}
            value={row.tankTempC}
            max={20}
            unit=" °C"
            tone={BAND_TONE[row.tankBand]}
            {...(row.tankTargetC === undefined
              ? {}
              : { target: row.tankTargetC })}
            {...(row.tankSafeMaxC === undefined
              ? {}
              : { threshold: row.tankSafeMaxC, thresholdLabel: 'safe max' })}
          />
          <p className={`text-[11px] ${MUTED}`}>
            Tank {row.tankTempC} °C on a 0–20 °C display scale.{' '}
            {tankMarkText(row) ?? 'Engine tank marks not reported.'}{' '}
            {dumpThresholdText(row) ?? ''} Teaching bands - cool at or below 4
            °C, warm at or below 9 °C, critical above 9 °C - match the engine's
            cooling marks but are display guidance; the engine's dump and sale
            rules remain the authority.
          </p>
          {row.tankBand === 'critical' ? (
            <p className="text-[11px] text-destructive">
              Chill now or the load is docked
              {row.tankSafeMaxC === undefined
                ? ''
                : `: the tank is above the engine's ${row.tankSafeMaxC} °C safe maximum`}
              .
            </p>
          ) : null}
          {row.tankTempC !== undefined &&
          row.tankTargetC !== undefined &&
          row.coolerCapacityCPerTick !== undefined &&
          row.coolerCapacityCPerTick > 0 &&
          row.tankTempC > row.tankTargetC ? (
            <p className={`text-[11px] ${MUTED}`}>
              Time to cold: needs{' '}
              {Math.round((row.tankTempC - row.tankTargetC) * 10) / 10} °C to
              reach the {row.tankTargetC} °C target; at the published{' '}
              {row.coolerCapacityCPerTick} °C/tick cooler rate that is roughly{' '}
              {Math.ceil(
                (row.tankTempC - row.tankTargetC) / row.coolerCapacityCPerTick,
              )}{' '}
              tick(s) (estimate; the engine remains the authority).
            </p>
          ) : null}
        </div>
      )}

      <dl className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-xs">
        <dt className={MUTED}>Dump share</dt>
        <dd className="text-right tabular-nums">
          {dumpShareText(row.dumpShare)}
        </dd>
        <dt className={MUTED}>Cooler capacity</dt>
        <dd className="text-right tabular-nums">
          {row.coolerCapacityCPerTick === undefined
            ? 'Not reported'
            : `${row.coolerCapacityCPerTick} °C/tick`}
        </dd>
        <dt className={MUTED}>Product units</dt>
        <dd className="text-right tabular-nums">
          {row.productUnits === undefined
            ? 'Not reported'
            : `${row.productUnits} unit(s)`}
        </dd>
        <dt className={MUTED}>Lactation day</dt>
        <dd className="text-right tabular-nums">
          {row.lactationDay === undefined
            ? 'Not reported'
            : `Day ${row.lactationDay}`}
        </dd>
        <dt className={MUTED}>Milking routine</dt>
        <dd className="text-right tabular-nums">
          {row.milkingsPerDay === undefined
            ? 'Not reported'
            : `${row.milkingsPerDay}x/day`}
        </dd>
        <dt className={MUTED}>Calving due</dt>
        <dd className="text-right tabular-nums">
          {row.calvingDueDay === undefined
            ? 'Not reported'
            : `Day ${row.calvingDueDay}${
                calvingDaysLeft === undefined
                  ? ''
                  : ` · ${calvingDaysLeft} day(s) left`
              }`}
        </dd>
        <dt className={MUTED}>Health</dt>
        <dd className="text-right tabular-nums">
          {row.healthPct === undefined ? 'Not reported' : `${row.healthPct}%`}
        </dd>
        <dt className={MUTED}>SCC</dt>
        <dd
          className="text-right tabular-nums"
          title="Somatic cell count in thousands of cells per mL"
        >
          {row.scc === undefined || row.scc === null
            ? 'Not reported'
            : `${row.scc.toLocaleString('en-US')}k cells/mL${
                sccBandValue === undefined
                  ? ''
                  : ` · ${sccBandLabel(sccBandValue)}`
              }${
                row.sccDiscountFactor === undefined
                  ? ''
                  : ` · settlement ×${row.sccDiscountFactor}`
              }`}
        </dd>
        <dt className={MUTED}>Mastitis cases</dt>
        <dd className="text-right tabular-nums">
          {row.mastitisCases === undefined
            ? 'Not reported'
            : String(row.mastitisCases)}
        </dd>
        <dt className={MUTED}>Qualified crew</dt>
        <dd className="text-right tabular-nums">
          {row.qualifiedCrew === undefined ? 'Not reported' : row.qualifiedCrew}
        </dd>
        <dt className={MUTED}>Milk fat</dt>
        <dd className="text-right tabular-nums">
          {row.milk?.fatPct === undefined
            ? 'Not tested yet'
            : `${row.milk.fatPct}%`}
        </dd>
        <dt className={MUTED}>Milk protein</dt>
        <dd className="text-right tabular-nums">
          {row.milk?.proteinPct === undefined
            ? 'Not tested yet'
            : `${row.milk.proteinPct}%`}
        </dd>
        <dt className={MUTED}>Last milk test</dt>
        <dd className="text-right tabular-nums">
          {row.milk?.testedDay === undefined
            ? 'Not tested yet'
            : `day ${row.milk.testedDay}${
                row.milk.testedYearIndex === undefined
                  ? ''
                  : ` · year ${row.milk.testedYearIndex}`
              }`}
        </dd>
        <dt className={MUTED}>Milk hold</dt>
        <dd className="text-right tabular-nums">
          {row.milkHold === undefined
            ? 'Not reported'
            : row.milkHold.active
              ? `${
                  row.milkHold.daysRemaining === undefined
                    ? 'Hold active · days left not published'
                    : `${row.milkHold.daysRemaining} day(s) left · clear on day ${currentDay + row.milkHold.daysRemaining}`
                }${
                  row.milkHold.remainingTicks === undefined
                    ? ''
                    : ` · ${row.milkHold.remainingTicks} tick(s) left`
                }`
              : 'Clear'}
        </dd>
        <dt className={MUTED}>Milk grade</dt>
        <dd className="text-right">
          {row.milkGrade === undefined
            ? 'Not reported'
            : row.milkGrade === null
              ? 'Not gradable yet'
              : row.milkGrade}
        </dd>
        <dt className={MUTED}>Missed-milking yield</dt>
        <dd className="text-right tabular-nums">
          {row.missedMilkingFactor === undefined
            ? 'Not reported'
            : `×${Math.round(row.missedMilkingFactor * 100) / 100}`}
        </dd>
        <dt className={MUTED}>Milk check net</dt>
        <dd className="text-right tabular-nums">
          {milkCheckNet === undefined
            ? 'Not reported'
            : `×${Math.round(milkCheckNet * 100) / 100}`}
        </dd>
      </dl>

      {schedule === undefined ? null : (
        <section aria-label={`Milking schedule for herd ${row.id}`}>
          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
            <span className={MUTED}>Milking blocks today</span>
            <Badge variant="secondary">Due {schedule.due}</Badge>
            <Badge variant={schedule.done > 0 ? 'secondary' : 'outline'}>
              Done {schedule.done}
            </Badge>
            <Badge variant={schedule.missed > 0 ? 'destructive' : 'outline'}>
              Missed {schedule.missed}
            </Badge>
            <Badge variant="outline">Pending {schedule.pending}</Badge>
          </div>
          {missedNote === undefined ? null : (
            <p className="text-[11px] text-destructive">{missedNote}</p>
          )}
        </section>
      )}

      {milkTestAction === undefined ? null : (
        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
          <span className={MUTED}>Milk check</span>
          <Button
            size="xs"
            variant="outline"
            title={milkTestAction.description}
            onClick={() =>
              onOpenAction(
                milkTestAction.id,
                prefillFor(milkTestAction, row.id),
              )
            }
          >
            {milkTestAction.label}
          </Button>
          <span className={MUTED}>
            Files the milk test that sets fat, protein and the grade above.
          </span>
        </div>
      )}

      {lactation === undefined ? null : (
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
            <span className={MUTED}>Lactation cycle</span>
            <Badge variant="outline">
              {lactationPhaseLabel(lactation.phase)}
            </Badge>
            <span className="ml-auto tabular-nums">
              Day {lactation.day} of {LACTATION_CYCLE_DAYS}
            </span>
          </div>
          <div
            className="h-1.5 w-full overflow-hidden rounded bg-muted"
            role="img"
            aria-label={`Lactation progress ${lactation.progressPct}% of ${LACTATION_CYCLE_DAYS} days`}
          >
            <div
              className="h-full bg-primary"
              style={{ width: `${lactation.progressPct}%` }}
            />
          </div>
          <p className={`text-[11px] ${MUTED}`}>
            {lactation.daysToDryOff === undefined
              ? `Dry period: ${LACTATION_DRY_PERIOD_DAYS} days before the ${LACTATION_CYCLE_DAYS}-day cycle closes.`
              : `${lactation.daysToDryOff} day(s) until the dry-off marker at day ${LACTATION_DRY_OFF_DAY}; the dry period runs the final ${LACTATION_DRY_PERIOD_DAYS} days of the ${LACTATION_CYCLE_DAYS}-day cycle.`}{' '}
            Display guidance - the engine owns dry-off and calving outcomes.
          </p>
        </div>
      )}

      {row.milkHold?.active === true ? (
        <p className={`text-[11px] ${MUTED}`}>
          A passing milk test does not clear an active hold; the hold clock runs
          on its own until it expires.
        </p>
      ) : null}

      {row.missedMilkingFactor !== undefined &&
      row.missedMilkingFactor < 1 &&
      row.scc !== undefined &&
      row.scc !== null ? (
        <p className={`text-[11px] ${MUTED}`}>
          Missed milkings cut yield to{' '}
          {Math.round(row.missedMilkingFactor * 100) / 100}× and push SCC up;
          the engine applies both, and the SCC band above climbs with repeated
          misses.
        </p>
      ) : null}

      {row.milk === undefined ? (
        <NotPublished
          field="Milk fat and protein"
          reason="No milk test has been recorded for this herd; the milk test action publishes fat and protein. The component price is settled at the outlet and is not published in this view."
        />
      ) : null}
      {row.nextStep === undefined ? null : (
        <p className={`text-[11px] ${MUTED}`}>
          Parlour next step: {toolLabel(row.nextStep)}
        </p>
      )}

      <p
        className={`text-xs ${
          withdrawalActive(row.withdrawal) ? 'text-destructive' : MUTED
        }`}
      >
        {withdrawalText(row, currentDay)}
      </p>

      <div className="flex flex-wrap gap-1.5 border-t pt-2">
        {available.length === 0 ? (
          <p className={`text-xs ${MUTED}`}>
            No dairy actions target this herd right now.
          </p>
        ) : (
          available.map((action) => (
            <Button
              key={`${row.id}-${action.id}`}
              variant="outline"
              disabled={!action.available}
              title={action.reason ?? action.description}
              aria-label={`${action.label} for herd ${row.id}${
                action.available
                  ? ''
                  : ` — unavailable: ${action.reason ?? action.description ?? 'disabled'}`
              }`}
              onClick={() =>
                onOpenAction(action.id, prefillFor(action, row.id))
              }
            >
              {action.label}
            </Button>
          ))
        )}
      </div>
    </section>
  );
}

export function DairyDesk({ context, actions, onOpenAction }: DeskProps) {
  const rows = dairyHerdRows(
    context.herds,
    context.parlourCrew ?? [],
    context.desks?.quality?.dairy ?? [],
  );
  const summary = milkSummary(rows);
  const tools = dairyActions(actions);
  const backups = backupBadges(context.records);

  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="space-y-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <CardTitle className="mr-auto">Milk room</CardTitle>
            <Badge variant="secondary">Herds {summary.herdCount}</Badge>
            <Badge variant="secondary">
              Milk{' '}
              {summary.totalProductUnits === undefined
                ? 'not reported'
                : `${summary.totalProductUnits} unit(s)`}
            </Badge>
            <Badge
              variant={
                summary.dumpingHerdIds.length > 0 ? 'destructive' : 'secondary'
              }
            >
              Dumping {summary.dumpingHerdIds.length}
            </Badge>
            <Badge
              variant={
                summary.coolerDownHerdIds.length > 0
                  ? 'destructive'
                  : 'secondary'
              }
            >
              Cooler down {summary.coolerDownHerdIds.length}
            </Badge>
            <Badge
              variant={
                summary.withdrawalHerdIds.length > 0
                  ? 'destructive'
                  : 'secondary'
              }
            >
              Withdrawal {summary.withdrawalHerdIds.length}
            </Badge>
          </div>

          {(() => {
            const dairyTerms = ['lactation', 'colostrum', 'scc', 'gestation', 'cull']
              .map((id) => GLOSSARY.find((term) => term.id === id))
              .filter(
                (term): term is (typeof GLOSSARY)[number] => term !== undefined,
              );
            return dairyTerms.length === 0 ? null : (
              <p className="flex flex-wrap items-baseline gap-1.5 text-[10px] text-muted-foreground">
                <span className="uppercase tracking-wide">Glossary</span>
                {dairyTerms.map((term) => (
                  <span
                    key={term.id}
                    className="rounded bg-muted px-1.5 py-0.5"
                    title={term.definition}
                  >
                    {term.term}
                  </span>
                ))}
              </p>
            );
          })()}

          {backups.length === 0 ? null : (
            <div className="flex flex-wrap gap-1.5 text-xs">
              {backups.map((id) => (
                <Badge key={id} variant="outline">
                  Running on backup: {id}
                </Badge>
              ))}
            </div>
          )}

          {rows.length === 0 ? (
            <p className={`text-sm ${MUTED}`}>{EMPTY}</p>
          ) : (
            <>
              <div className="flex flex-wrap gap-1.5 text-xs">
                {summary.dumpingHerdIds.length === 0 ? null : (
                  <span>
                    Dumping: {summary.dumpingHerdIds.join(', ')} · milk is being
                    discarded
                  </span>
                )}
                {summary.coolerDownHerdIds.length === 0 ? null : (
                  <span>
                    Cooler down: {summary.coolerDownHerdIds.join(', ')}
                  </span>
                )}
                {summary.withdrawalHerdIds.length === 0 ? null : (
                  <span>
                    Under withdrawal: {summary.withdrawalHerdIds.join(', ')}
                  </span>
                )}
              </div>
              {rows.map((row) => (
                <HerdMilkRoom
                  key={row.id}
                  row={row}
                  currentDay={context.session.day}
                  currentYearIndex={context.session.yearIndex}
                  actions={tools}
                  onOpenAction={onOpenAction}
                />
              ))}
            </>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardContent className="space-y-2">
          <CardTitle>Dairy actions</CardTitle>
          {tools.length === 0 ? (
            <p className={`text-sm ${MUTED}`}>
              No dairy tools are available in this phase.
            </p>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {tools.map((action) => (
                <Button
                  key={action.id}
                  variant="outline"
                  disabled={!action.available}
                  title={action.reason ?? action.description}
                  aria-label={
                    action.available
                      ? action.label
                      : `${action.label} — unavailable: ${action.reason ?? action.description ?? 'disabled'}`
                  }
                  onClick={() => onOpenAction(action.id)}
                >
                  {action.label}
                </Button>
              ))}
            </div>
          )}
          <p className={`text-[11px] ${MUTED}`}>
            Actions open with the herd pre-filled where they target one. A
            disabled button states its reason on hover or focus.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
