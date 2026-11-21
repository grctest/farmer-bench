/** Tools for post-harvest lines, protected cultivation, VRI/fertigation and animal enterprises. */

import {
  buildFishPond,
  harvestFishPond,
  sellFish,
  shearWool,
  stockFishPond,
} from '../../engine/animal-enterprises.ts';
import {
  buildPostharvestLine,
  isPostharvestLineId,
  POSTHARVEST_LINES,
  processHarvestLot,
} from '../../engine/postharvest.ts';
import {
  buildProtectedStructure,
  isProtectedStructure,
  PROTECTED_STRUCTURES,
} from '../../engine/protected-cultivation.ts';
import { sensorIrrigationAdvice } from '../../engine/sensor-irrigation.ts';
import {
  isTransplantCrop,
  raiseTransplants,
  TRANSPLANT_CROPS,
  useTransplantBatch,
} from '../../engine/transplants.ts';
import { setVariableIrrigation } from '../../engine/variable-irrigation.ts';
import {
  asRecord,
  numberArg,
  type OrderedToolDefinition,
  stringArg,
  stringArgAny,
  type ToolInvocationContext,
} from '../registry-types.ts';
import { createPlantingWorkOrder } from '../registry-work-order-planting.ts';
import {
  createFertilizerWorkOrder,
  createIrrigateWorkOrder,
} from '../registry-work-orders.ts';

// @lat: [[tool-catalog#Tool catalog#Crop and animal expansion]]
/** Expansion tool entries. */
export const cropAnimalExpansionToolEntries: readonly OrderedToolDefinition[] =
  [
    {
      order: 141,
      tool: {
        name: 'build_postharvest_line',
        domain: 'field_work',
        action: 'build_postharvest_line',
        phase: 'M/A/E',
        description:
          'Buy a wash/pack, cooling or grading line. Lines add NAV value and have bounded daily capacity.',
        invoke: (state, args) => {
          const input = asRecord(args);
          const kind = stringArgAny(input, 'lineKind', 'kind');
          if (!isPostharvestLineId(kind)) {
            return { state, code: 'UNKNOWN_PRODUCT', data: { kind } };
          }
          const result = buildPostharvestLine(state, kind, state.clock);
          return result.ok
            ? {
                state: result.state,
                code: 'OK',
                data: {
                  lineId:
                    result.state.extendedSystems?.postharvest?.lines.at(-1)?.id,
                  costCents: result.costCents,
                },
              }
            : { state, code: result.code, data: { kind } };
        },
      },
    },
    {
      order: 142,
      tool: {
        name: 'process_harvest_lot',
        domain: 'field_work',
        action: 'process_harvest_lot',
        phase: 'M/A/E',
        description:
          'Run an inventory lot through a post-harvest line: bounded capacity, labour and energy costs, trim loss and a grade premium.',
        invoke: (state, args) => {
          const input = asRecord(args);
          const result = processHarvestLot(
            state,
            stringArg(input, 'lotId'),
            stringArgAny(input, 'lineId'),
            state.clock,
          );
          return result.ok
            ? {
                state: result.state,
                code: 'OK',
                data: {
                  costCents: result.costCents,
                  premiumCents: result.revenueCents,
                },
              }
            : { state, code: result.code, data: {} };
        },
      },
    },
    {
      order: 143,
      tool: {
        name: 'get_postharvest_status',
        domain: 'field_work',
        action: 'get_postharvest_status',
        phase: '*',
        description:
          'Report installed post-harvest lines, published profiles and today’s processed kilograms.',
        invoke: (state) => ({
          state,
          code: 'OK',
          data: {
            lines: state.extendedSystems?.postharvest?.lines ?? [],
            processedKg: state.extendedSystems?.postharvest?.processedKg ?? {},
            profiles: POSTHARVEST_LINES,
          },
        }),
      },
    },
    {
      order: 144,
      tool: {
        name: 'build_protected_structure',
        domain: 'field_work',
        action: 'build_protected_structure',
        phase: 'M/A/E',
        description:
          'Build a greenhouse, high tunnel, nursery or cold frame on a field. Structures cost capital and nightly energy and improve field quality.',
        invoke: (state, args) => {
          const input = asRecord(args);
          const kind = stringArgAny(input, 'structureKind', 'kind');
          if (!isProtectedStructure(kind)) {
            return { state, code: 'UNKNOWN_PRODUCT', data: { kind } };
          }
          const result = buildProtectedStructure(
            state,
            stringArgAny(input, 'fieldId', 'field_id'),
            kind,
            state.clock,
          );
          return result.ok
            ? {
                state: result.state,
                code: 'OK',
                data: { costCents: result.costCents },
              }
            : { state, code: result.code, data: { kind } };
        },
      },
    },
    {
      order: 145,
      tool: {
        name: 'get_protected_structure_status',
        domain: 'field_work',
        action: 'get_protected_structure_status',
        phase: '*',
        description:
          'Report installed protected structures and their published yield and energy effects.',
        invoke: (state) => ({
          state,
          code: 'OK',
          data: {
            structures: state.extendedSystems?.protectedStructures ?? [],
            profiles: PROTECTED_STRUCTURES,
          },
        }),
      },
    },
    {
      order: 146,
      tool: {
        name: 'set_variable_irrigation',
        domain: 'field_work',
        action: 'set_variable_irrigation',
        phase: 'M/A/E',
        description:
          'Record per-zone irrigation multipliers from the agent’s own zone map (0.5–1.5, at most six zones).',
        invoke: (state, args) => {
          const input = asRecord(args);
          const raw = input['rates'];
          const rates = Array.isArray(raw)
            ? raw
                .filter(
                  (entry): entry is Record<string, unknown> =>
                    typeof entry === 'object' && entry !== null,
                )
                .map((entry) => ({
                  zoneId:
                    typeof entry['zoneId'] === 'string' ? entry['zoneId'] : '',
                  factor:
                    typeof entry['factor'] === 'number'
                      ? entry['factor']
                      : Number.NaN,
                }))
            : [];
          const result = setVariableIrrigation(
            state,
            stringArgAny(input, 'fieldId', 'field_id'),
            rates,
          );
          return result.ok
            ? { state: result.state, code: 'OK', data: { rates } }
            : { state, code: result.code, data: {} };
        },
      },
    },
    {
      order: 146.5,
      tool: {
        name: 'schedule_irrigation',
        domain: 'field_work',
        action: 'schedule_irrigation',
        phase: 'M/A/E',
        description:
          'Propose an irrigation pass from a noisy soil-moisture reading. An installed soil probe narrows the error; the exact hidden moisture is never revealed.',
        invoke: (state, args, context) => {
          const input = asRecord(args);
          const fieldId = stringArgAny(input, 'fieldId', 'field_id');
          const field = state.fields.find(
            (candidate) => candidate.id === fieldId,
          );
          if (field === undefined) {
            return { state, code: 'UNKNOWN_FIELD', data: { fieldId } };
          }
          if (field.energyUse !== undefined) {
            return { state, code: 'FIELD_IS_ENERGY_SITE', data: { fieldId } };
          }
          const advice = sensorIrrigationAdvice(
            field,
            state.sensors,
            { yearIndex: state.clock.yearIndex, day: state.clock.day },
            typeof context?.seed === 'string' ? context.seed : 'farmbench',
          );
          if (advice.advisedMm <= 0) {
            return {
              state,
              code: 'NO_IRRIGATION_NEEDED',
              data: { fieldId, advice },
            };
          }
          const created = createIrrigateWorkOrder(state, {
            fieldId,
            mm: advice.advisedMm,
          });
          if (created.code !== 'OK') return created;
          return {
            state: created.state,
            code: 'OK',
            data: {
              fieldId,
              advice,
              orderId: (created.data as { id?: string }).id,
            },
          };
        },
      },
    },
    {
      order: 147,
      tool: {
        name: 'schedule_fertigation',
        domain: 'field_work',
        action: 'schedule_fertigation',
        phase: 'M/A/E',
        description:
          'Book an irrigation and a fertilizer work order together so water and nutrients are applied on the same pass window.',
        invoke: (state, args, context?: ToolInvocationContext) => {
          const input = asRecord(args);
          const fieldId = stringArgAny(input, 'fieldId', 'field_id');
          const irrigated = createIrrigateWorkOrder(state, {
            fieldId,
            mm: numberArg(input, 'mm', 5),
          });
          if (irrigated.code !== 'OK' && irrigated.code !== 'QUEUED')
            return irrigated;
          const fertilized = createFertilizerWorkOrder(
            irrigated.state,
            {
              fieldId,
              productId: stringArgAny(input, 'productId', 'product_id'),
              rateLbPerAcre: numberArg(input, 'rateLbPerAcre', 0),
            },
            context,
          );
          if (fertilized.code !== 'OK' && fertilized.code !== 'QUEUED')
            return fertilized;
          const irrigationId = (irrigated.data as { id?: string }).id;
          const fertilizerId = (fertilized.data as { id?: string }).id;
          return {
            state: fertilized.state,
            code: 'OK',
            data: { irrigationId, fertilizerId },
          };
        },
      },
    },
    {
      order: 148,
      tool: {
        name: 'shear_wool',
        domain: 'livestock',
        action: 'shear_wool',
        phase: 'M/A/E',
        description:
          'Take the annual wool clip from a herd, creating a saleable wool lot.',
        invoke: (state, args) => {
          const input = asRecord(args);
          const result = shearWool(
            state,
            stringArgAny(input, 'herdId', 'herd_id'),
            state.clock,
          );
          return result.ok
            ? {
                state: result.state,
                code: 'OK',
                data: { quantityLb: result.quantity },
              }
            : { state, code: result.code, data: {} };
        },
      },
    },
    {
      order: 149,
      tool: {
        name: 'build_fish_pond',
        domain: 'livestock',
        action: 'build_fish_pond',
        phase: 'M/A/E',
        description: 'Build a fish pond as a capital structure.',
        invoke: (state, args) => {
          const result = buildFishPond(
            state,
            numberArg(asRecord(args), 'acres', 1),
            state.clock,
          );
          return result.ok
            ? {
                state: result.state,
                code: 'OK',
                data: { acres: result.quantity },
              }
            : { state, code: result.code, data: {} };
        },
      },
    },
    {
      order: 150,
      tool: {
        name: 'stock_fish_pond',
        domain: 'livestock',
        action: 'stock_fish_pond',
        phase: 'M/A/E',
        description: 'Stock a pond with fingerlings and feed.',
        invoke: (state, args) => {
          const input = asRecord(args);
          const result = stockFishPond(
            state,
            stringArgAny(input, 'pondId'),
            numberArg(input, 'fingerlings', 0),
            state.clock,
          );
          return result.ok
            ? {
                state: result.state,
                code: 'OK',
                data: { fingerlings: result.quantity },
              }
            : { state, code: result.code, data: {} };
        },
      },
    },
    {
      order: 151,
      tool: {
        name: 'harvest_fish_pond',
        domain: 'livestock',
        action: 'harvest_fish_pond',
        phase: 'M/A/E',
        description: 'Harvest a mature pond into a saleable fish lot.',
        invoke: (state, args) => {
          const result = harvestFishPond(
            state,
            stringArgAny(asRecord(args), 'pondId'),
            state.clock,
          );
          return result.ok
            ? {
                state: result.state,
                code: 'OK',
                data: { quantityLb: result.quantity },
              }
            : { state, code: result.code, data: {} };
        },
      },
    },
    {
      order: 152,
      tool: {
        name: 'sell_fish',
        domain: 'markets',
        action: 'sell_fish',
        phase: 'M/A/E',
        description: 'Sell fish lots at the published provisional price.',
        invoke: (state, args) => {
          const result = sellFish(
            state,
            numberArg(asRecord(args), 'quantityLb', 0),
            state.clock,
          );
          return result.ok
            ? {
                state: result.state,
                code: 'OK',
                data: { revenueCents: result.revenueCents },
              }
            : { state, code: result.code, data: {} };
        },
      },
    },
    {
      order: 153,
      tool: {
        name: 'raise_transplants',
        domain: 'field_work',
        action: 'raise_transplants',
        phase: 'M/A/E',
        description:
          'Raise a bounded batch of seedlings in a nursery or greenhouse. Cells cost cash and become ready after the crop-specific window.',
        invoke: (state, args) => {
          const input = asRecord(args);
          const cropId = stringArgAny(input, 'cropId', 'crop_id', 'crop');
          if (!isTransplantCrop(cropId)) {
            return { state, code: 'UNKNOWN_CROP', data: { cropId } };
          }
          const result = raiseTransplants(
            state,
            stringArgAny(input, 'fieldId', 'field_id'),
            cropId,
            numberArg(input, 'cells', 0),
            state.clock,
          );
          return result.ok
            ? {
                state: result.state,
                code: 'OK',
                data: {
                  batchId: result.batch?.id,
                  costCents: result.costCents,
                },
              }
            : { state, code: result.code, data: { cropId } };
        },
      },
    },
    {
      order: 154,
      tool: {
        name: 'plant_transplants',
        domain: 'field_work',
        action: 'plant_transplants',
        phase: 'M/A/E',
        description:
          'Plant a ready transplant batch into its nursery field, booking a bounded establishment bonus through the normal planting work order.',
        invoke: (state, args, context) => {
          const input = asRecord(args);
          const fieldId = stringArgAny(input, 'fieldId', 'field_id');
          const batchId = stringArgAny(input, 'batchId');
          const batch = (
            state.extendedSystems?.transplants?.batches ?? []
          ).find((entry) => entry.id === batchId && entry.fieldId === fieldId);
          if (batch === undefined) {
            return { state, code: 'UNKNOWN_ID', data: { batchId } };
          }
          const created = createPlantingWorkOrder(
            state,
            {
              fieldId,
              cropId: batch.cropId,
              ...(batch.cells > 0 ? { seedUnits: batch.cells } : {}),
            },
            context,
          );
          if (created.code !== 'OK') return created;
          const used = useTransplantBatch(
            created.state,
            fieldId,
            batchId,
            state.clock,
          );
          if (!used.ok) return { state, code: used.code, data: { batchId } };
          return {
            state: used.state,
            code: 'OK',
            data: {
              batchId,
              cropId: batch.cropId,
              profiles: TRANSPLANT_CROPS,
            },
          };
        },
      },
    },
  ];
