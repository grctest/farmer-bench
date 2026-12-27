import { MetricGauge, NotPublished } from '@/components/common/game-ui';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardTitle } from '@/components/ui/card';
import { batchEntityLabel } from '@/game/entity-label';
import { asRecord } from '@/game/format.ts';
import { toolLabel } from '@/game/tool-labels';
import { titleCase } from '@/lib/format';
import type { DeskProps } from './desk-types';

// @lat: [[web-client#Web client#Components#Nursery card]]
const MUTED = 'text-muted-foreground';

function dayLabel(yearIndex: number, day: number): string {
  return yearIndex <= 0 ? `day ${day}` : `day ${day}, year ${yearIndex + 1}`;
}

/**
 * Nursery batches on the Field and Crop desks. Readiness, window and the
 * night-cold establishment estimate come from the engine transplant view; the
 * card never re-derives the weather factor, and an absent value is named with
 * its reason. The stand reconciliation reads the transplant credit the
 * planting settlement persisted on each field.
 */
export function NurseryCard({
  context,
  onOpenAction,
}: Pick<DeskProps, 'context' | 'onOpenAction'>) {
  const nursery = context.desks?.transplants;
  const today = context.weather?.days?.find((entry) => entry.offset === 0);
  const band = today?.band?.tMinC;
  const fieldName = (fieldId: string): string => {
    const match = (context.fields ?? [])
      .map(asRecord)
      .find(
        (field) => field['id'] === fieldId || field['fieldId'] === fieldId,
      );
    const label = match?.['label'] ?? match?.['name'];
    return typeof label === 'string' && label.length > 0 ? label : fieldId;
  };
  const standRows = (context.fields ?? []).flatMap((raw) => {
    const field = asRecord(raw);
    const split = asRecord(field['populationBonusSplit']);
    const credit = split['establishmentBonusPct'];
    const population = split['population'];
    if (
      typeof credit !== 'number' ||
      credit <= 0 ||
      typeof population !== 'number'
    ) {
      return [];
    }
    const fieldId =
      typeof field['fieldId'] === 'string'
        ? field['fieldId']
        : typeof field['id'] === 'string'
          ? field['id']
          : 'field';
    const target = split['target'];
    const enablingTool = split['enablingTool'];
    return [
      {
        fieldId,
        population,
        target: typeof target === 'number' ? target : null,
        establishmentBonusPct: credit,
        enablingTool: typeof enablingTool === 'string' ? enablingTool : '',
      },
    ];
  });
  if (nursery === undefined) {
    return (
      <Card>
        <CardContent className="space-y-2">
          <CardTitle>Nursery</CardTitle>
          <p className={`text-sm ${MUTED}`}>
            No nursery batches raised yet. Raise plugs in a nursery or
            greenhouse, then hand them off on a warm night.
          </p>
        </CardContent>
      </Card>
    );
  }
  return (
    <Card>
      <CardContent className="space-y-2">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <CardTitle>Nursery</CardTitle>
          <p className={`text-xs ${MUTED}`}>
            {nursery.batchCount} batch{nursery.batchCount === 1 ? '' : 'es'} ·{' '}
            {nursery.readyBatches} ready · establishment is an estimate
          </p>
        </div>
        {nursery.batches.length === 0 ? (
          <p className={`text-sm ${MUTED}`}>
            No batches in the nursery right now.
          </p>
        ) : (
          <ul className="space-y-1.5">
            {nursery.batches.map((batch) => {
              const ready = batch.readyNow;
              const expired =
                !ready &&
                batch.daysToReady === 0 &&
                batch.windowDaysRemaining === 0;
              const forecast = batch.windowForecast ?? [];
              const tonightPct = batch.expectedEstablishmentPct;
              const warm = forecast.find(
                (night) =>
                  night.dayOffset > 0 &&
                  (tonightPct === undefined ||
                    night.expectedEstablishmentPct > tonightPct),
              );
              const best = forecast.reduce<
                (typeof forecast)[number] | undefined
              >(
                (winner, night) =>
                  winner === undefined ||
                  night.expectedEstablishmentPct >
                    winner.expectedEstablishmentPct
                    ? night
                    : winner,
                undefined,
              );
              return (
                <li
                  key={batch.batchId}
                  className="space-y-1 rounded border p-2 text-xs"
                >
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge variant="secondary">{titleCase(batch.cropId)}</Badge>
                    <span className="text-[11px]" title={batch.batchId}>
                      {batchEntityLabel(batch.batchId)}
                    </span>
                    {ready ? (
                      <Badge>Ready</Badge>
                    ) : expired ? (
                      <Badge variant="destructive">Window closed</Badge>
                    ) : (
                      <Badge variant="outline">
                        {batch.daysToReady > 0
                          ? `ready in ${batch.daysToReady} day${batch.daysToReady === 1 ? '' : 's'}`
                          : 'ready'}
                      </Badge>
                    )}
                    <span className={`ml-auto ${MUTED}`} title={batch.nurseryFieldId}>
                      nursery {fieldName(batch.nurseryFieldId)}
                    </span>
                  </div>
                  <dl className="flex flex-wrap gap-x-3 gap-y-0.5 text-[11px]">
                    <div className="flex gap-1">
                      <dt className={MUTED}>Plugs</dt>
                      <dd className="tabular-nums">
                        {batch.cells.toLocaleString('en-US')}
                      </dd>
                    </div>
                    <div className="flex gap-1">
                      <dt className={MUTED}>Health</dt>
                      <dd className="tabular-nums">{batch.healthPct}%</dd>
                    </div>
                    <div className="flex gap-1">
                      <dt className={MUTED}>Window</dt>
                      <dd className="tabular-nums">
                        {dayLabel(batch.readyYearIndex, batch.readyDay)} →{' '}
                        {dayLabel(
                          batch.readyThroughYearIndex,
                          batch.readyThroughDay,
                        )}{' '}
                        · {batch.windowDaysRemaining} day
                        {batch.windowDaysRemaining === 1 ? '' : 's'} left
                      </dd>
                    </div>
                    <div className="flex gap-1">
                      <dt className={MUTED}>Tonight</dt>
                      <dd className="tabular-nums">
                        {batch.nightMinC === undefined
                          ? 'Not published'
                          : `${batch.nightMinC} °C`}
                        {band === undefined
                          ? ' · band not published'
                          : ` · band ${Math.round(band.p10)}–${Math.round(
                              band.p90,
                            )} °C (80%)`}
                      </dd>
                    </div>
                  </dl>
                  {batch.expectedEstablishmentPct === undefined ? (
                    <NotPublished
                      field="Expected establishment"
                      reason="the observation was built without a run seed, so the seeded night-cold factor is not published."
                    />
                  ) : (
                    <MetricGauge
                      label="Expected establishment (health x night cold)"
                      value={batch.expectedEstablishmentPct}
                      estimate
                      tone={
                        batch.expectedEstablishmentPct < 90
                          ? 'warning'
                          : 'success'
                      }
                    />
                  )}
                  {batch.frostRequiresOverride === true ? (
                    <p className="text-[11px] text-warning">
                      Frost gate: an override is required at this low
                      {batch.frostFailedStandRisk === undefined
                        ? ''
                        : ` · failed-stand risk ${Math.round(
                            batch.frostFailedStandRisk * 100,
                          )}%`}
                      . The warm window is an equal option.
                    </p>
                  ) : batch.frostGated === false ? (
                    <p className={`text-[11px] ${MUTED}`}>
                      No frost gate at tonight&apos;s low.
                    </p>
                  ) : batch.frostGated === undefined ? (
                    <NotPublished
                      field="Frost gate"
                      reason="no seeded night forecast was published for this observation."
                    />
                  ) : null}
                  {batch.frostBasis === undefined ? null : (
                    <p className={`text-[10px] ${MUTED}`}>{batch.frostBasis}</p>
                  )}
                  {batch.windowForecast === undefined ? null : warm ===
                    undefined ? (
                    <p className={`text-[11px] ${MUTED}`}>
                      Warm window: no warmer night in the next{' '}
                      {Math.max(0, forecast.length - 1)} night
                      {forecast.length === 2 ? '' : 's'}
                      {best === undefined
                        ? ''
                        : ` (best ${best.expectedEstablishmentPct}% on ${dayLabel(
                            best.yearIndex,
                            best.day,
                          )})`}
                      ; tonight is the best hand-off.
                    </p>
                  ) : (
                    <p className="text-[11px]">
                      <span className="font-medium">Warm window</span>{' '}
                      <span className="tabular-nums">
                        {dayLabel(warm.yearIndex, warm.day)} · low{' '}
                        {warm.nightMinC} °C · establishment{' '}
                        {warm.expectedEstablishmentPct}%
                        {tonightPct === undefined
                          ? ''
                          : ` (vs ${tonightPct}% tonight)`}
                      </span>
                      {warm.dayOffset > batch.windowDaysRemaining
                        ? ' · the planting window closes first'
                        : ` · ${warm.dayOffset} day${
                            warm.dayOffset === 1 ? '' : 's'
                          } of waiting`}
                      {warm.frostRequiresOverride
                        ? ' · frost override still required'
                        : ''}
                    </p>
                  )}
                  {onOpenAction === undefined ? null : (
                    <div className="flex flex-wrap gap-2">
                      {ready ? (
                        <Button
                          size="xs"
                          variant="outline"
                          onClick={() =>
                            onOpenAction('plant-transplants', {
                              batchId: batch.batchId,
                            })
                          }
                        >
                          Plant this batch…
                        </Button>
                      ) : null}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
        {nursery.alerts.length === 0 ? null : (
          <ul className="space-y-1 text-[11px]">
            {nursery.alerts.map((alert) => (
              <li key={alert.id} className="flex flex-wrap items-center gap-2">
                <Badge
                  variant={
                    alert.severity === 'high'
                      ? 'destructive'
                      : alert.severity === 'medium'
                        ? 'secondary'
                        : 'outline'
                  }
                >
                  {alert.severity}
                </Badge>
                <span>{alert.message}</span>
                {alert.enablingTool === '' ? null : (
                  <span className={MUTED}>
                    next step {toolLabel(alert.enablingTool)}
                  </span>
                )}
              </li>
            ))}
          </ul>
        )}
        {onOpenAction === undefined ? null : (
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() => onOpenAction('raise-transplants')}
            >
              Raise a batch…
            </Button>
            <span className={`text-[10px] ${MUTED}`}>
              Cells are charged per plug when the batch is raised.
            </span>
          </div>
        )}
        <NotPublished
          field="Warm-window counterfactual"
          reason="the engine publishes only the seeded night; no comparison run exists, so the recap cannot price waiting for a warmer night."
        />
        <NotPublished
          field="Hardening-off progress"
          reason="batch health is the only pre-hand-off readout; there is no per-night hardening trend in the observation."
        />
        <NotPublished
          field="Settled population"
          reason="the planting settlement applies the plug count against the crop target, so plugs x establishment is not the final stand."
        />
        {standRows.length === 0 ? (
          <NotPublished
            field="Stand reconciliation"
            reason="no field carries a transplant establishment credit yet, so there is nothing to pair with a stand."
          />
        ) : (
          <div className="space-y-0.5 text-[11px]">
            <p className="font-medium">Stand reconciliation</p>
            {standRows.map((row) => (
              <p key={row.fieldId} className={MUTED}>
                <span className="text-foreground" title={row.fieldId}>
                  {fieldName(row.fieldId)}
                </span>{' '}
                <span className="tabular-nums">
                  credit {row.establishmentBonusPct}% · stand{' '}
                  {row.population.toLocaleString('en-US')}
                  {row.target === null
                    ? ''
                    : ` of ${row.target.toLocaleString('en-US')} target`}
                </span>
                {row.enablingTool === ''
                  ? ''
                  : ` · next step ${toolLabel(row.enablingTool)}`}
              </p>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
