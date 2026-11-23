/** Water-right acquisition, well testing and status tools. */
import {
  selectWaterSource,
  waterSourceDroughtAvailability,
  waterSourceReliableFlowLpm,
} from '../../catalog/water.ts';
import { postLedgerEntry } from '../../engine/ledger.ts';
import {
  acquireWaterRight,
  DEFAULT_WELL_FLOW_LPM,
  droughtSeverityForState,
  irrigationWindowAdvice,
  type WaterSourceLike,
} from '../../engine/water-rights.ts';
import type { OrderedToolDefinition } from '../registry-types.ts';
import { asRecord, numberArg, stringArgAny } from '../registry-types.ts';

const WELL_TEST_COST_CENTS = 25_000;

/** Source to engine. */
function sourceToEngine(source: {
  readonly id: string;
  readonly source_type: 'well' | 'surface' | 'reclaimed';
  readonly max_flow_lpm: number;
  readonly annual_limit_ml: number;
  readonly energy_kwh_per_ml: number;
  readonly energy_cost_cents_per_kwh: number;
}): WaterSourceLike {
  return {
    id: source.id,
    sourceType: source.source_type,
    maxFlowLpm: source.max_flow_lpm,
    annualLimitMl: source.annual_limit_ml,
    energyKwhPerMl: source.energy_kwh_per_ml,
    energyCostCentsPerKwh: source.energy_cost_cents_per_kwh,
  };
}

// @lat: [[tool-catalog#Tool catalog#Info, compliance, and systems]]
/** Shared water tool entries constant used across water calculations. */
export const waterToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 103,
    tool: {
      name: 'get_water_status',
      domain: 'water',
      action: 'get_status',
      phase: '*',
      description:
        'Return water rights, well capacity, annual use and recent irrigation energy.',
      invoke: (state, _args, context) => {
        const requiredMl =
          (state.water?.rights ?? []).reduce(
            (sum, right) => sum + right.annualLimitMl,
            0,
          ) || 25;
        return {
          state,
          code: 'OK',
          data: {
            water: state.water ?? {
              rights: [],
              wells: [],
              irrigationEvents: [],
            },
            ...(context?.catalog === undefined
              ? {}
              : {
                  recommendedSourceId:
                    selectWaterSource({
                      catalog: context.catalog.water,
                      requiredMl,
                      droughtSeverity: droughtSeverityForState(state),
                    })?.id ?? null,
                }),
            fields: state.fields.map((field) => ({
              fieldId: field.id,
              ...(field.cropStand === undefined
                ? {}
                : {
                    windowAdvice: irrigationWindowAdvice(
                      field.cropStand.cropId,
                      field.cropStand.stage,
                    ),
                  }),
            })),
          },
        };
      },
    },
  },
  {
    order: 104,
    tool: {
      name: 'buy_water_right',
      domain: 'water',
      action: 'buy_water_right',
      phase: 'M/A/E',
      description:
        'Acquire a catalog water right/allocation for a field. sourceId, fieldId and optional years; posts the purchase cost.',
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const fieldId = stringArgAny(input, 'fieldId', 'field_id');
        const sourceId = stringArgAny(input, 'sourceId', 'source_id', 'source');
        const field = state.fields.find((item) => item.id === fieldId);
        if (field === undefined) {
          return { state, code: 'UNKNOWN_FIELD', data: { fieldId } };
        }
        const source = context?.catalog?.water.sources.find(
          (candidate) => candidate.id === sourceId,
        );
        if (source === undefined) {
          return { state, code: 'UNKNOWN_SOURCE', data: { sourceId } };
        }
        const acres = numberArg(input, 'acres', field.acres);
        if (!Number.isFinite(acres) || acres <= 0 || acres > field.acres) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { field: 'acres', fieldAcres: field.acres, acres },
          };
        }
        const years = Math.max(1, Math.floor(numberArg(input, 'years', 1)));
        const costCents = Math.round(
          source.annual_limit_ml * 2_500 * years +
            source.max_flow_lpm * 100 * years +
            acres * 1_000,
        );
        if (state.finance.cashCents < costCents) {
          return {
            state,
            code: 'INSUFFICIENT_FUNDS',
            data: {
              requiredCents: costCents,
              cashCents: state.finance.cashCents,
            },
          };
        }
        const severity = droughtSeverityForState(state);
        const reliableFlowLpm = waterSourceReliableFlowLpm(
          source,
          source.reliability_pct / 100,
        );
        const capacityLpm = Math.round(
          reliableFlowLpm * waterSourceDroughtAvailability(source, severity),
        );
        const priorCapacityLpm =
          (state.water?.wells ?? []).find(
            (well) => well.id === `WELL-${fieldId}`,
          )?.capacityLpm ?? DEFAULT_WELL_FLOW_LPM;
        const capacityRegression = capacityLpm < priorCapacityLpm;
        if (capacityRegression && input['allowCapacityRegression'] === false) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              fieldId,
              sourceId,
              reason:
                'well capacity would regress; buy a higher-flow source or omit allowCapacityRegression:false',
              priorCapacityLpm,
              capacityLpm,
              enablingArg: 'allowCapacityRegression',
            },
          };
        }
        const acquired = acquireWaterRight(
          state.water,
          field,
          sourceToEngine(source),
          state.clock.yearIndex,
          years,
          state.clock.day,
          capacityLpm,
        );
        const ledger = postLedgerEntry(
          state.ledger,
          state.clock,
          'Buy water right',
          [
            { accountId: 'land', direction: 'debit', amountCents: costCents },
            { accountId: 'cash', direction: 'credit', amountCents: costCents },
          ],
        );
        return {
          state: {
            ...state,
            water: acquired.water,
            ledger,
            finance: {
              ...state.finance,
              cashCents: state.finance.cashCents - costCents,
            },
          },
          code: 'OK',
          data: {
            fieldId,
            rightId: acquired.right.id,
            wellId: acquired.well.id,
            years,
            costCents,
            annualLimitMl: acquired.right.annualLimitMl,
            capacityLpm: acquired.well.capacityLpm,
            reliableFlowLpm,
            droughtSeverity: severity,
            ...(capacityRegression && input['allowCapacityRegression'] !== true
              ? {
                  warnings: [
                    `capacity_regression:${priorCapacityLpm}->${capacityLpm} LPM; pass allowCapacityRegression to accept`,
                  ],
                }
              : {}),
          },
        };
      },
    },
  },
  {
    order: 105,
    tool: {
      name: 'test_well',
      domain: 'water',
      action: 'test_well',
      phase: 'M/A/E',
      description:
        'Test a well/pump, record the test date and improve condition. wellId or fieldId; posts a service fee.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const wellId = stringArgAny(input, 'wellId', 'well_id');
        const fieldId = stringArgAny(input, 'fieldId', 'field_id');
        const targetId =
          wellId.length > 0
            ? wellId
            : fieldId.length > 0
              ? `WELL-${fieldId}`
              : '';
        const wells = state.water?.wells ?? [];
        const well = wells.find((candidate) => candidate.id === targetId);
        if (well === undefined) {
          return { state, code: 'UNKNOWN_WELL', data: { wellId: targetId } };
        }
        if (state.finance.cashCents < WELL_TEST_COST_CENTS) {
          return {
            state,
            code: 'INSUFFICIENT_FUNDS',
            data: {
              requiredCents: WELL_TEST_COST_CENTS,
              cashCents: state.finance.cashCents,
            },
          };
        }
        const ledger = postLedgerEntry(state.ledger, state.clock, 'Well test', [
          {
            accountId: 'professional_fees',
            direction: 'debit',
            amountCents: WELL_TEST_COST_CENTS,
          },
          {
            accountId: 'cash',
            direction: 'credit',
            amountCents: WELL_TEST_COST_CENTS,
          },
        ]);
        const updated = {
          ...well,
          condition: Math.min(100, (well.condition ?? 100) + 5),
          lastTestYearIndex: state.clock.yearIndex,
          lastTestDay: state.clock.day,
        };
        return {
          state: {
            ...state,
            water: {
              ...(state.water ?? {}),
              wells: wells.map((candidate) =>
                candidate.id === well.id ? updated : candidate,
              ),
            },
            ledger,
            finance: {
              ...state.finance,
              cashCents: state.finance.cashCents - WELL_TEST_COST_CENTS,
            },
          },
          code: 'OK',
          data: { well: updated, costCents: WELL_TEST_COST_CENTS },
        };
      },
    },
  },
];
