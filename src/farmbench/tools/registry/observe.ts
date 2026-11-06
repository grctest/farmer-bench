/** Defines agent tools for observing farm state, reports, and operational notices. */
import { householdDrawCentsPerDay } from '../../engine/household-system.ts';
import { forwardOfferPriceCents } from '../../engine/marketing-contracts.ts';
import {
  createMarketState,
  marketCrop,
  marketPrice,
} from '../../engine/markets.ts';
import { buildObservation } from '../../engine/observe.ts';
import { estimatedTaxDue, taxableIncome } from '../../engine/tax.ts';
import { forecastWeatherWithConfidence } from '../../engine/weather.ts';
import {
  asRecord,
  numberArg,
  type OrderedToolDefinition,
} from '../registry-types.ts';

export const observeToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 0,
    tool: {
      name: 'get_observation',
      domain: 'observe',
      action: 'get',
      phase: '*',
      description: 'Return the current agent-visible observation.',
      invoke: (state) => ({ state, code: 'OK', data: buildObservation(state) }),
    },
  },
  {
    order: 1,
    tool: {
      name: 'get_fields',
      domain: 'observe',
      action: 'get_fields',
      phase: '*',
      description:
        'Return field state, soil, trafficability, GDD, and visible crop stage.',
      invoke: (state) => ({
        state,
        code: 'OK',
        data: state.fields.map((field) => {
          const stand = field.cropStand;
          if (stand === undefined) {
            return field;
          }
          const { cropStand: _hiddenStand, ...publicField } = field;
          return {
            ...publicField,
            cropStand: {
              cropId: stand.cropId,
              plantingDay: stand.plantingDay,
              plantingYear: stand.plantingYear,
              stage: stand.stage,
              gddAccrued: stand.gddAccrued,
            },
          };
        }),
      }),
    },
  },
  {
    order: 2,
    tool: {
      name: 'get_inventory',
      domain: 'observe',
      action: 'get_inventory',
      phase: '*',
      description: 'Return inventory lots.',
      invoke: (state) => ({ state, code: 'OK', data: state.inventory }),
    },
  },
  {
    order: 3,
    tool: {
      name: 'get_work_orders',
      domain: 'observe',
      action: 'get_work_orders',
      phase: '*',
      description: 'Return work orders.',
      invoke: (state) => ({ state, code: 'OK', data: state.workOrders }),
    },
  },
  {
    order: 4,
    tool: {
      name: 'get_notices',
      domain: 'observe',
      action: 'get_notices',
      phase: '*',
      description: 'Return current notices.',
      invoke: (state) => ({ state, code: 'OK', data: state.notices }),
    },
  },
  {
    order: 5,
    tool: {
      name: 'get_weather_forecast',
      domain: 'observe',
      action: 'get_weather_forecast',
      phase: '*',
      description:
        'Return daily forecasts and approximate central 80% confidence bands for up to seven days.',
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const days = input.days;
        if (
          typeof days !== 'number' ||
          !Number.isSafeInteger(days) ||
          days < 1 ||
          days > 7
        ) {
          return {
            state,
            code: 'INVALID_FORECAST_WINDOW',
            data: { days, minimum: 1, maximum: 7 },
          };
        }
        const seed = context?.seed;
        if (seed === undefined) {
          return {
            state,
            code: 'WEATHER_SEED_UNAVAILABLE',
            data: { message: 'A run seed is required to generate a forecast.' },
          };
        }
        const availableDays = Math.min(days, 365 - state.clock.day);
        const forecasts = Array.from({ length: availableDays }, (_, index) => {
          const horizonDays = index + 1;
          const targetDay = state.clock.day + horizonDays;
          return forecastWeatherWithConfidence(
            seed,
            targetDay,
            horizonDays,
            state.clock.day,
          );
        });
        return {
          state,
          code: 'OK',
          data: {
            issuedDay: state.clock.day,
            requestedDays: days,
            availableDays,
            forecasts,
          },
        };
      },
    },
  },
  {
    order: 6,
    tool: {
      name: 'get_finance',
      domain: 'observe',
      action: 'get_finance',
      phase: '*',
      description: 'Return cash, debt, and operating line.',
      invoke: (state) => ({ state, code: 'OK', data: state.finance }),
    },
  },
  {
    order: 19,
    tool: {
      name: 'get_market_prices',
      domain: 'observe',
      action: 'get_market_prices',
      phase: '*',
      description: 'Return current market prices.',
      invoke: (state) => ({
        state,
        code: 'OK',
        data: state.market ?? createMarketState(),
      }),
    },
  },
  {
    order: 29,
    tool: {
      name: 'get_insurance_status',
      domain: 'observe',
      action: 'get_insurance',
      phase: '*',
      description: 'Return insurance policies.',
      invoke: (state) => ({
        state,
        code: 'OK',
        data: {
          fatigue: state.m7?.wellbeing?.fatigue ?? 0,
          stress: state.m7?.wellbeing?.stress ?? 0,
        },
      }),
    },
  },
  {
    order: 30,
    tool: {
      name: 'get_programs',
      domain: 'observe',
      action: 'get_programs',
      phase: '*',
      description: 'Return program applications and funds.',
      invoke: (state) => ({
        state,
        code: 'OK',
        data: state.programsState ?? { applications: [], funds: {} },
      }),
    },
  },
  {
    order: 54,
    tool: {
      name: 'get_advice',
      domain: 'observe',
      action: 'get_advice',
      phase: '*',
      description: 'Return advisory text.',
      invoke: (state) => ({
        state,
        code: 'OK',
        data: {
          advice:
            state.finance.cashCents < 0
              ? 'Cash is negative; review spending and credit.'
              : 'Monitor weather, fields, and equipment condition.',
          cashCents: state.finance.cashCents,
          fieldCount: state.fields.length,
        },
      }),
    },
  },
  {
    order: 55,
    tool: {
      name: 'get_standing',
      domain: 'observe',
      action: 'get_standing',
      phase: '*',
      description: 'Return counterparty standing.',
      invoke: (state) => ({
        state,
        code: 'OK',
        data: {
          standing: state.finance.cashCents >= 0 ? 'good' : 'watch',
          cashCents: state.finance.cashCents,
        },
      }),
    },
  },
  {
    order: 56,
    tool: {
      name: 'get_safety_status',
      domain: 'observe',
      action: 'get_safety',
      phase: '*',
      description: 'Return safety status.',
      invoke: (state) => ({
        state,
        code: 'OK',
        data: { hazards: state.safety?.incidents ?? 0 },
      }),
    },
  },
  {
    order: 58,
    tool: {
      name: 'get_wellbeing_status',
      domain: 'observe',
      action: 'get_wellbeing',
      phase: '*',
      description: 'Return wellbeing status.',
      invoke: (state) => ({
        state,
        code: 'OK',
        data: { fatigue: 0, stress: 0 },
      }),
    },
  },
  {
    order: 60,
    tool: {
      name: 'get_info_network',
      domain: 'observe',
      action: 'get_info_network',
      phase: '*',
      description: 'Return information network status.',
      invoke: (state) => ({
        state,
        code: 'OK',
        data: { rumours: 0 },
      }),
    },
  },
  {
    order: 61,
    tool: {
      name: 'get_coop_status',
      domain: 'observe',
      action: 'get_coop',
      phase: '*',
      description: 'Return co-op status.',
      invoke: (state) => ({
        state,
        code: 'OK',
        data: { equityCents: 0 },
      }),
    },
  },
  {
    order: 70,
    tool: {
      name: 'get_owner_status',
      domain: 'observe',
      action: 'get_owner',
      phase: '*',
      description: 'Return owner status.',
      invoke: (state) => ({
        state,
        code: 'OK',
        data: { fatigue: 0, stress: 0 },
      }),
    },
  },
  {
    order: 71,
    tool: {
      name: 'get_market_offers',
      domain: 'observe',
      action: 'get_market_offers',
      phase: '*',
      description:
        'Return spot/forward prices and buyer delivery slots by crop.',
      invoke: (state, _args, context) => {
        const market = state.market ?? createMarketState();
        const forwardOffers = (context?.catalog?.crops.crops ?? [])
          .filter(
            (crop) =>
              crop.base_price !== null && crop.base_price.unit !== 'acre',
          )
          .map((crop) => {
            const base = crop.base_price;
            if (base === null) {
              throw new TypeError(`crop ${crop.id} is missing a base price`);
            }
            const spotPriceCents =
              marketPrice(market, marketCrop(crop.id)) || base.amount_cents;
            const channels = (context?.catalog?.markets.channels ?? []).filter(
              (channel) =>
                channel.crop_ids.includes(crop.id) ||
                channel.crop_ids.includes('*'),
            );
            return {
              crop: crop.id,
              unit: base.unit,
              spotPriceCents,
              forwardPriceCents: forwardOfferPriceCents(spotPriceCents),
              buyers: channels.map((channel) => channel.id),
              deliverySlotsByBuyer: Object.fromEntries(
                channels.map((channel) => [channel.id, channel.delivery_slots]),
              ),
            };
          });
        return {
          state,
          code: 'OK',
          data: { ...market, forwardOffers },
        };
      },
    },
  },
  {
    order: 75,
    tool: {
      name: 'get_household_status',
      domain: 'observe',
      action: 'get_household',
      phase: '*',
      description: 'Return household status.',
      invoke: (state) => ({
        state,
        code: 'OK',
        data: {
          drawCentsPerDay: householdDrawCentsPerDay(
            state.finance.householdDrawCentsPerMonth,
          ),
        },
      }),
    },
  },
  {
    order: 76,
    tool: {
      name: 'get_tax_status',
      domain: 'observe',
      action: 'get_tax',
      phase: '*',
      description: 'Return tax status.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const income = numberArg(input, 'incomeCents', 0);
        const deductions = numberArg(input, 'deductionsCents', 0);
        const taxable = taxableIncome({
          incomeCents: income,
          deductionsCents: deductions,
          estimatedPaymentsCents: 0,
        });
        const due = estimatedTaxDue(
          {
            incomeCents: income,
            deductionsCents: deductions,
            estimatedPaymentsCents: 0,
          },
          numberArg(input, 'rateBps', 2000),
        );
        return {
          state,
          code: 'OK',
          data: { taxableIncomeCents: taxable, estimatedTaxDueCents: due },
        };
      },
    },
  },
];
