import { useReducer, useState } from 'react';
import type { TurnContext } from '@/api/types.ts';
import { ChoreWizard } from '@/components/common/chore-wizard';
import { SettlementTicket } from '@/components/common/game-flows';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  contractorBookingEstimate,
  contractorWeekChoices,
} from '@/game/contractor-plan';
import { contractorDesk } from '@/game/desk-views';
import { fieldAcreLabel, fieldChoices } from '@/game/entity-choices';
import type { GameActionView } from '@/game/types';
import { initialWizard, wizardReducer } from '@/game/wizard';
import { money } from '@/lib/format';

// @lat: [[web-client#Web client#Components#Contractor booking wizard]]
const SERVICES = [
  { id: 'combine_harvest', label: 'Combine harvest', key: 'combineHarvest' },
  { id: 'spraying', label: 'Spraying', key: 'spraying' },
  { id: 'till', label: 'Tillage', key: 'till' },
  { id: 'plant', label: 'Planting', key: 'plant' },
  { id: 'drill', label: 'Drilling', key: 'drill' },
  { id: 'hauling', label: 'Hauling', key: 'hauling' },
  { id: 'tiling', label: 'Tile drainage', key: 'tiling' },
  { id: 'baling', label: 'Baling', key: 'baling' },
  { id: 'trucking', label: 'Trucking', key: 'trucking' },
] as const;

export function ContractorBookingWizard({
  context,
  actions,
  onOpenAction,
  onClose,
}: {
  context: TurnContext;
  actions: readonly GameActionView[];
  onOpenAction: (id: string, prefill?: Record<string, unknown>) => void;
  onClose: () => void;
}) {
  const [state, dispatch] = useReducer(wizardReducer, initialWizard(3));
  const contractor = contractorDesk(context);
  const fields = fieldChoices(context);
  const services = SERVICES.flatMap((entry) => {
    const quote = contractor?.quotes?.[entry.key];
    return quote === undefined ? [] : [{ ...entry, quote }];
  });
  const [fieldId, setFieldId] = useState<string | undefined>(fields[0]?.id);
  const [serviceId, setServiceId] = useState<string | undefined>(
    services[0]?.id,
  );
  const [weekIndex, setWeekIndex] = useState<number | undefined>();
  const field = fields.find((entry) => entry.id === fieldId);
  const service =
    services.find((entry) => entry.id === serviceId) ?? services[0];
  const weeks = contractorWeekChoices(service?.quote, context.session.day);
  const nextAvailableWeek =
    service?.quote?.nextAvailableWeek ?? service?.quote?.nextWeekWithCapacity;
  const peakWeek = service?.quote?.peakWeek;
  const cheapestWeek = weeks.reduce<number | undefined>((best, entry) => {
    if (entry.rateCentsPerAcre === undefined) return best;
    if (best === undefined) return entry.weekIndex;
    const bestRate = weeks.find(
      (candidate) => candidate.weekIndex === best,
    )?.rateCentsPerAcre;
    return bestRate === undefined || entry.rateCentsPerAcre < bestRate
      ? entry.weekIndex
      : best;
  }, undefined);
  const week =
    weeks.find((entry) => entry.weekIndex === weekIndex) ??
    weeks.find((entry) => entry.weekIndex === nextAvailableWeek) ??
    weeks.find(
      (entry) =>
        (entry.remainingCapacityPct === undefined ||
          entry.remainingCapacityPct > 0) &&
        entry.availableCrewDays !== 0,
    ) ??
    weeks[0];
  const estimate = contractorBookingEstimate({
    acres: field?.acres ?? 0,
    rateCentsPerAcre: week?.rateCentsPerAcre ?? 0,
    weekIndex: week?.weekIndex ?? 0,
    ...(week?.remainingCapacityPct === undefined
      ? {}
      : { remainingCapacityPct: week.remainingCapacityPct }),
  });
  const action = actions.find((entry) => entry.toolName === 'hire_contractor');
  const actionMissing = action === undefined;
  const recordedOnlyBooking = (contractor?.bookings ?? []).find(
    (booking) =>
      booking.recordedOnly === true && booking.service === service?.id,
  );
  const quoteStamp = service?.quote?.quotedOnDay;
  const quoteAge =
    quoteStamp === undefined
      ? undefined
      : Math.max(0, context.session.day - quoteStamp);
  const canNext =
    state.step === 0
      ? field !== undefined && field.trafficable !== false
      : state.step === 1
        ? service !== undefined
        : week !== undefined && action !== undefined;

  const confirm = (): void => {
    if (
      action === undefined ||
      field === undefined ||
      service === undefined ||
      week === undefined
    ) {
      return;
    }
    const prefill: Record<string, unknown> = {};
    const pick = (pattern: RegExp, value: unknown): void => {
      const key = action.propertyKeys.find((entry) => pattern.test(entry));
      if (key !== undefined) prefill[key] = value;
    };
    pick(/^(field_id|fieldId)$/, field.id);
    pick(/^service$/, service.id);
    pick(/^(startDay|start_day)$/, week.startDay);
    pick(/^acres$/, field.acres);
    onOpenAction(action.id, prefill);
    onClose();
  };

  return (
    <ChoreWizard
      roundsLeft={context.session.roundsLeft}
      title="Book a contractor"
      steps={[
        { id: 'field', label: 'Field' },
        { id: 'service', label: 'Service' },
        { id: 'week', label: 'Week' },
      ]}
      activeStep={state.step}
      stage={state.stage}
      onNext={() => dispatch('next')}
      onBack={() => dispatch('back')}
      onConfirm={confirm}
      onClose={onClose}
      canNext={canNext}
      confirmLabel="Open booking form"
      closeLabel="Close"
      preview={
        <div className="space-y-2">
          <SettlementTicket
            subtitle={`${service?.label ?? 'Service'} · ${field?.id ?? 'field'}`}
            rows={estimate.rows}
            netCents={estimate.totalCents}
            netLabel="Total to book"
          />
          <ul className="space-y-0.5 text-[11px] text-muted-foreground">
            <li>
              Estimate only: the engine quotes at booking and settles on
              completion.
            </li>
            <li>
              {quoteAge === undefined
                ? 'Quote age: not published - the engine does not stamp this quote, so re-open this form if it has been open a while.'
                : quoteAge > 0
                  ? `Quote age: ${quoteAge} day${quoteAge === 1 ? '' : 's'} - this quote was stamped on day ${quoteStamp}; re-open the form to refresh if it is stale.`
                  : 'Quote fresh: stamped today.'}
            </li>
            <li>
              Cancelling a booked window collects the documented 25% penalty (
              {money(Math.round(estimate.totalCents * 0.25))}).
            </li>
            <li>Weather can idle crews; check the forecast before booking.</li>
            {week?.availableCrewDays === undefined ? null : (
              <li>
                Open crew-days this week: {week.availableCrewDays}
                {week.remainingCapacityPct === undefined
                  ? ''
                  : ` (${week.remainingCapacityPct}% capacity left)`}
              </li>
            )}
            {recordedOnlyBooking === undefined ? null : (
              <li className="text-warning">
                This is a recorded-only hire: it books cost and crew-days but
                moves no grain. Next step:{' '}
                <span className="font-mono">
                  {recordedOnlyBooking.nextEnablingTool ?? 'haul_load'}
                </span>
                .
              </li>
            )}
            {actionMissing ? (
              <li className="text-destructive">
                hire_contractor is not offered in this phase, so this booking
                cannot be submitted.
              </li>
            ) : null}
            {contractor?.contractorBand === undefined ? null : (
              <li>
                Contractor standing: {contractor.contractorBand}
                {contractor.contractorScore === undefined
                  ? ''
                  : ` (${contractor.contractorScore})`}
              </li>
            )}
          </ul>
        </div>
      }
    >
      {state.step === 0 ? (
        <div className="space-y-1">
          <p className="text-xs text-muted-foreground">
            Pick the field the crew will work.
          </p>
          {fields.length === 0 ? (
            <p className="text-sm text-muted-foreground">No fields yet.</p>
          ) : (
            <ul className="space-y-0.5">
              {fields.map((entry) => (
                <li key={entry.id}>
                  <button
                    type="button"
                    aria-pressed={entry.id === fieldId}
                    onClick={() => setFieldId(entry.id)}
                    className="flex min-h-11 w-full flex-wrap items-baseline gap-2 rounded px-2 py-1 text-left text-xs hover:bg-muted aria-pressed:bg-muted"
                  >
                    <span className="font-mono">{entry.id}</span>
                    <span>{entry.crop ?? 'fallow'}</span>
                    {entry.stage === undefined ? null : (
                      <span className="text-muted-foreground">
                        {entry.stage}
                      </span>
                    )}
                    <span className="ml-auto tabular-nums">
                      {fieldAcreLabel(entry)}
                    </span>
                    {entry.soilTemperatureC === undefined ? null : (
                      <span className="tabular-nums text-muted-foreground">
                        soil {entry.soilTemperatureC}°C
                        {entry.minSoilTempC === undefined
                          ? ''
                          : ` / min ${entry.minSoilTempC}°C`}
                      </span>
                    )}
                    {entry.plantingGateOpen === undefined ? null : (
                      <span
                        className={
                          entry.plantingGateOpen
                            ? 'text-success'
                            : 'text-warning'
                        }
                      >
                        {entry.plantingGateOpen ? 'gate open' : 'gate closed'}
                      </span>
                    )}
                    {entry.soilWaterMm === undefined ? null : (
                      <span className="tabular-nums text-muted-foreground">
                        {entry.soilWaterMm} mm water
                      </span>
                    )}
                    {entry.trafficable === false ? (
                      <span className="text-[10px] text-destructive">
                        not trafficable
                        {entry.trafficabilityReason === undefined
                          ? ''
                          : ` (${entry.trafficabilityReason})`}
                      </span>
                    ) : null}
                  </button>
                </li>
              ))}
            </ul>
          )}
          {field?.trafficable === false ? (
            <p className="text-[11px] text-destructive">
              {field.id} is not trafficable right now
              {field.trafficabilityReason === undefined
                ? ''
                : ` (${field.trafficabilityReason})`}
              ; the crew cannot book until the field drains.
            </p>
          ) : null}
        </div>
      ) : state.step === 1 ? (
        <div className="space-y-1">
          <p className="text-xs text-muted-foreground">
            Pick the custom service. Quotes come from the regional market.
          </p>
          {services.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No contractor service is quoted right now.
            </p>
          ) : (
            <div className="flex flex-wrap gap-1">
              {services.map((entry) => (
                <Button
                  key={entry.id}
                  size="sm"
                  variant={entry.id === service?.id ? 'default' : 'outline'}
                  aria-pressed={entry.id === service?.id}
                  onClick={() => {
                    setServiceId(entry.id);
                    setWeekIndex(undefined);
                  }}
                >
                  {entry.label}
                </Button>
              ))}
            </div>
          )}
          {service === undefined ? null : (
            <p className="text-[11px] text-muted-foreground">
              Next step: {service.quote.nextAction}
            </p>
          )}
        </div>
      ) : (
        <div className="space-y-1">
          <p className="text-xs text-muted-foreground">
            Pick a crew week. Rates and capacity move by week.
          </p>
          {nextAvailableWeek === undefined ||
          nextAvailableWeek === null ? null : (
            <p className="text-[11px] text-muted-foreground">
              Next week with capacity:{' '}
              <span className="font-mono">week {nextAvailableWeek}</span>
              {week?.weekIndex === nextAvailableWeek ||
              !weeks.some((entry) => entry.weekIndex === nextAvailableWeek) ? null : (
                <Button
                  size="xs"
                  variant="outline"
                  className="ml-1 min-h-11"
                  onClick={() => setWeekIndex(nextAvailableWeek)}
                >
                  Jump to it
                </Button>
              )}
            </p>
          )}
          {actionMissing ? (
            <p className="text-[11px] text-destructive">
              hire_contractor is not offered in this phase, so no week can be
              booked right now.
            </p>
          ) : null}
          {weeks.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No future week is quoted for this service.
            </p>
          ) : (
            <ul className="space-y-0.5">
              {weeks.map((entry) => {
                const capacityKnown = entry.remainingCapacityPct !== undefined;
                const full =
                  (entry.remainingCapacityPct !== undefined &&
                    entry.remainingCapacityPct <= 0) ||
                  entry.availableCrewDays === 0;
                return (
                <li key={entry.weekIndex}>
                  <button
                    type="button"
                    disabled={full}
                    title={
                      full
                        ? 'No crew capacity left in this week'
                        : undefined
                    }
                    aria-pressed={entry.weekIndex === week?.weekIndex}
                    onClick={() => {
                      if (full) return;
                      setWeekIndex(entry.weekIndex);
                    }}
                    className="flex min-h-11 w-full flex-wrap items-baseline gap-2 rounded px-2 py-1 text-left text-xs hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50 aria-pressed:bg-muted"
                  >
                    <span className="font-mono">week {entry.weekIndex}</span>
                    <span className="text-muted-foreground">
                      day {entry.startDay}–{entry.startDay + 6}
                    </span>
                    {peakWeek === entry.weekIndex ? (
                      <Badge variant="outline">peak</Badge>
                    ) : null}
                    {cheapestWeek === entry.weekIndex ? (
                      <Badge variant="secondary">cheapest</Badge>
                    ) : null}
                    <Badge variant={full ? 'destructive' : 'outline'}>
                      {capacityKnown
                        ? `${entry.remainingCapacityPct}% left`
                        : 'capacity not published'}
                    </Badge>
                    {full ? (
                      <span className="text-warning">full — pick another week</span>
                    ) : null}
                    {entry.poolCrewDays === undefined &&
                    entry.bookedCrewDays === undefined ? null : (
                      <span className="text-muted-foreground">
                        {entry.bookedCrewDays ?? '?'}/
                        {entry.poolCrewDays ?? '?'} crew-days booked
                      </span>
                    )}
                    {entry.availableCrewDays === undefined ? null : (
                      <span className="text-muted-foreground">
                        {entry.availableCrewDays} crew-days
                      </span>
                    )}
                    <span className="ml-auto tabular-nums">
                      {entry.rateCentsPerAcre === undefined
                        ? 'rate not published'
                        : `${money(entry.rateCentsPerAcre)}/ac`}
                    </span>
                  </button>
                </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </ChoreWizard>
  );
}
