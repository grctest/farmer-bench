import { useReducer, useState } from 'react';
import type { TurnContext } from '@/api/types.ts';
import { SettlementTicket } from '@/components/common/game-flows';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  contractorBookingEstimate,
  contractorWeekChoices,
} from '@/game/contractor-plan';
import { contractorDesk } from '@/game/desk-views';
import { fieldChoices } from '@/game/entity-choices';
import type { GameActionView } from '@/game/types';
import { initialWizard, wizardReducer } from '@/game/wizard';
import { money } from '@/lib/format';
import { ChoreWizard } from '@/components/common/chore-wizard';

// @lat: [[operator-dashboard#Web client#Components#Contractor booking wizard]]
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
  const week = weeks.find((entry) => entry.weekIndex === weekIndex) ?? weeks[0];
  const estimate = contractorBookingEstimate({
    acres: field?.acres ?? 0,
    rateCentsPerAcre: week?.rateCentsPerAcre ?? 0,
    weekIndex: week?.weekIndex ?? 0,
    ...(week === undefined
      ? {}
      : { remainingCapacityPct: week.remainingCapacityPct }),
  });
  const action = actions.find((entry) => entry.toolName === 'hire_contractor');
  const canNext =
    state.step === 0
      ? field !== undefined
      : state.step === 1
        ? service !== undefined
        : week !== undefined;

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
            netLabel="Crew cost"
          />
          <ul className="space-y-0.5 text-[11px] text-muted-foreground">
            <li>
              Estimate only: the engine quotes at booking and settles on
              completion.
            </li>
            <li>
              Quote age: not published - the engine quotes per week and does
              not stamp an age, so re-open this form if it has been open a
              while.
            </li>
            <li>
              Cancelling a booked window collects the documented 25% penalty (
              {money(Math.round(estimate.totalCents * 0.25))}).
            </li>
            <li>Weather can idle crews; check the forecast before booking.</li>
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
                    className="flex w-full flex-wrap items-baseline gap-2 rounded px-2 py-1 text-left text-xs hover:bg-muted aria-pressed:bg-muted"
                  >
                    <span className="font-mono">{entry.id}</span>
                    <span>{entry.crop ?? 'fallow'}</span>
                    <span className="ml-auto tabular-nums">
                      {entry.acres} ac
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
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
          {weeks.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No future week is quoted for this service.
            </p>
          ) : (
            <ul className="space-y-0.5">
              {weeks.map((entry) => (
                <li key={entry.weekIndex}>
                  <button
                    type="button"
                    aria-pressed={entry.weekIndex === week?.weekIndex}
                    onClick={() => setWeekIndex(entry.weekIndex)}
                    className="flex w-full flex-wrap items-baseline gap-2 rounded px-2 py-1 text-left text-xs hover:bg-muted aria-pressed:bg-muted"
                  >
                    <span className="font-mono">week {entry.weekIndex}</span>
                    <span className="text-muted-foreground">
                      day {entry.startDay}
                    </span>
                    <Badge variant="outline">
                      {entry.remainingCapacityPct}% left
                    </Badge>
                    {entry.availableCrewDays === undefined ? null : (
                      <span className="text-muted-foreground">
                        {entry.availableCrewDays} crew-days
                      </span>
                    )}
                    <span className="ml-auto tabular-nums">
                      {money(entry.rateCentsPerAcre)}/ac
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </ChoreWizard>
  );
}
