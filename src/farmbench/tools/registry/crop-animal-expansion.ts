/** Tools for post-harvest lines, protected cultivation, VRI/fertigation and animal enterprises. */

import {
  aerateFishPond,
  buildFishPond,
  careForFishPond,
  createFishHarvestWorkOrder,
  FINGERLING_COST_CENTS,
  FISH_FEED_CENTS_PER_FINGERLING,
  FISH_GRADE_MULTIPLIER,
  FISH_GROWTH_DAYS,
  FISH_LB_PER_FINGERLING,
  fishPondStatus,
  fishProvisionalPrice,
  harvestFishPond,
  MAX_FINGERLINGS_PER_ACRE,
  POND_AERATE_COST_CENTS,
  POND_CAPITAL_CENTS_PER_ACRE,
  POND_REPAIR_CENTS_PER_POINT,
  POND_TREAT_COST_CENTS,
  POND_WATER_L_PER_ACRE_DAY,
  repairFishPond,
  sellFish,
  shearWool,
  stockFishPond,
  treatFishPond,
} from '../../engine/animal-enterprises.ts';
import { greenhouseEnergyRateForDay } from '../../engine/greenhouse-climate.ts';
import { fishLienSaleGuard } from '../../engine/lender.ts';
import {
  POND_SEASON_END_DAY,
  POND_SEASON_START_DAY,
} from '../../engine/lifecycle-chains.ts';
import {
  buildPostharvestLine,
  isPostharvestLineId,
  POSTHARVEST_LINES,
  processHarvestLot,
} from '../../engine/postharvest.ts';
import {
  buildProtectedStructure,
  FROST_BUFFER_C,
  frostBufferC,
  isProtectedStructure,
  MAX_PROTECTED_STRUCTURES,
  PROTECTED_STRUCTURES,
  protectedSeasonExtensionDays,
  protectedYieldFactor,
} from '../../engine/protected-cultivation.ts';
import { sensorIrrigationAdvice } from '../../engine/sensor-irrigation.ts';
import {
  clearTransplantFieldMarkers,
  isTransplantCrop,
  raiseTransplants,
  TRANSPLANT_CROPS,
  useTransplantBatch,
} from '../../engine/transplants.ts';
import { setVariableIrrigation } from '../../engine/variable-irrigation.ts';
import { dailyWeather, weatherForStateRead } from '../../engine/weather.ts';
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
import { assertIrrigationOrderGates } from './field-work.ts';

// @lat: [[tool-catalog#Tool catalog#Crop and animal expansion]]
// @lat: [[crops#Crops and soil#Greenhouse climate and IPM]]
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
          'Run an inventory lot through a post-harvest line: bounded capacity, labour and energy costs, trim loss and a grade premium. A lot reserved for a crop-share settlement must be settled first.',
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
                  lotId: result.lotId,
                },
              }
            : { state, code: result.code, data: result.data ?? {} };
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
        invoke: (state) => {
          const lines = state.extendedSystems?.postharvest?.lines ?? [];
          const processedKg =
            state.extendedSystems?.postharvest?.processedKg ?? {};
          const dayKey = `${state.clock.yearIndex}:${state.clock.day}`;
          const today = processedKg[dayKey] ?? {};
          const now = state.clock.yearIndex * 365 + state.clock.day;
          return {
            state,
            code: 'OK',
            data: {
              lines,
              processedKg,
              profiles: POSTHARVEST_LINES,
              // Remaining daily capacity and graded-lot age are the two facts
              // an agent needs to decide whether to process or sell now.
              capacityRemainingKgByLine: Object.fromEntries(
                lines.map((line) => [
                  line.id,
                  Math.max(
                    0,
                    POSTHARVEST_LINES[line.kind].capacityKgPerDay -
                      (today[line.id] ?? 0),
                  ),
                ]),
              ),
              gradedLots: state.inventory
                .filter((lot) => lot.id.includes('-GRADED'))
                .map((lot) => {
                  const graded = lot as {
                    readonly gradedAtYearIndex?: number;
                    readonly gradedAtDay?: number;
                    readonly gradedShelfLifeDays?: number;
                    readonly gradedSpoiled?: boolean;
                  };
                  return {
                    id: lot.id,
                    productId: lot.productId,
                    gradeAgeDays:
                      graded.gradedAtYearIndex === undefined ||
                      graded.gradedAtDay === undefined
                        ? undefined
                        : now -
                          (graded.gradedAtYearIndex * 365 + graded.gradedAtDay),
                    shelfLifeDays: graded.gradedShelfLifeDays,
                    spoiled: graded.gradedSpoiled === true,
                    enablingTool:
                      graded.gradedSpoiled === true
                        ? 'dispose_expired_finished_good'
                        : 'sell_direct',
                  };
                }),
            },
          };
        },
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
        invoke: (state) => {
          const weatherSeed = state.runConfig?.weatherSeed ?? 'farmbench';
          const weather =
            weatherForStateRead({
              seed: weatherSeed,
              climate: state.climate,
              yearIndex: state.clock.yearIndex,
              day: state.clock.day,
            }) ?? dailyWeather(weatherSeed, state.clock.day);
          return {
            state,
            code: 'OK',
            data: {
              structures: (
                state.extendedSystems?.protectedStructures ?? []
              ).map((structure) => {
                const asset = state.structures.find(
                  (candidate) => candidate.id === structure.id,
                );
                const field = state.fields.find(
                  (candidate) => candidate.id === structure.fieldId,
                );
                const climate = field?.greenhouseClimate;
                const flatEnergyCentsPerNight =
                  PROTECTED_STRUCTURES[structure.kind]?.energyCentsPerNight ??
                  0;
                return {
                  ...structure,
                  conditionPct: asset?.condition,
                  resaleValueCents: asset?.resaleValueCents,
                  protectedYieldFactor:
                    field === undefined ? 1 : protectedYieldFactor(field),
                  frostBufferC: field === undefined ? 0 : frostBufferC(field),
                  // Largest buffer this field could ever carry with the
                  // one-structure-per-field rule, so the agent can see that a
                  // 1-acre greenhouse on 40 acres caps at 0.1 C (FR-08).
                  maxFrostBufferC:
                    field === undefined
                      ? 0
                      : Math.min(
                          1,
                          (PROTECTED_STRUCTURES.greenhouse.coveredAcres ?? 0) /
                            Math.max(1, field.acres),
                        ) * FROST_BUFFER_C.greenhouse,
                  seasonExtensionDays:
                    field === undefined
                      ? 0
                      : protectedSeasonExtensionDays(field),
                  climateSeamEnabled: climate !== undefined,
                  energyRateSource:
                    climate === undefined ? 'flat_profile' : 'climate_mode',
                  nightlyEnergyCents:
                    climate === undefined
                      ? flatEnergyCentsPerNight
                      : greenhouseEnergyRateForDay(
                          weatherSeed,
                          state.clock.day,
                          climate,
                          weather,
                        ),
                };
              }),
              profiles: PROTECTED_STRUCTURES,
              energyRateNote:
                'profiles.*.energyCentsPerNight is the flat nightly rate charged only while the field has no greenhouse climate seam; once manage_greenhouse enable is active, nightlyEnergyCents and manage_greenhouse action=status energyRateCentsPerNight price the selected mode instead.',
              structureCapacity: {
                max: MAX_PROTECTED_STRUCTURES,
                used: (state.extendedSystems?.protectedStructures ?? []).length,
                oneStructurePerField: true,
              },
            },
          };
        },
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
            ? raw.map((entry) => {
                const rate: Record<string, unknown> =
                  typeof entry === 'object' &&
                  entry !== null &&
                  !Array.isArray(entry)
                    ? asRecord(entry)
                    : {};
                return {
                  zoneId:
                    typeof rate['zoneId'] === 'string' ? rate['zoneId'] : '',
                  factor:
                    typeof rate['factor'] === 'number'
                      ? rate['factor']
                      : Number.NaN,
                };
              })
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
          const created = assertIrrigationOrderGates(
            state,
            createIrrigateWorkOrder(state, {
              fieldId,
              mm: advice.advisedMm,
            }),
            context,
          );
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
          'Book irrigation and fertilizer orders for one field as a single scheduling request. Each order retains its own scheduler status; if fertilizer booking fails, neither order is committed.',
        invoke: (state, args, context?: ToolInvocationContext) => {
          const input = asRecord(args);
          const fieldId = stringArgAny(input, 'fieldId', 'field_id');
          const irrigated = assertIrrigationOrderGates(
            state,
            createIrrigateWorkOrder(state, {
              fieldId,
              mm: numberArg(input, 'mm', 5),
            }),
            context,
          );
          if (irrigated.code !== 'OK' && irrigated.code !== 'QUEUED') {
            return irrigated;
          }
          const irrigationData = asRecord(irrigated.data);
          const irrigationId =
            typeof irrigationData['workOrderId'] === 'string'
              ? irrigationData['workOrderId']
              : typeof irrigationData['id'] === 'string'
                ? irrigationData['id']
                : undefined;
          const irrigationOrder = irrigated.state.workOrders.find(
            (order) => order.id === irrigationId,
          );
          if (irrigationOrder === undefined) {
            return {
              state,
              code: 'PRECONDITION_FAILED',
              data: {
                fieldId,
                reason:
                  'irrigation was not persisted as a work order; fertigation was not committed',
              },
            };
          }
          const fertilized = createFertilizerWorkOrder(
            irrigated.state,
            {
              fieldId,
              productId: stringArgAny(input, 'productId', 'product_id'),
              rateLbPerAcre: numberArg(input, 'rateLbPerAcre', 0),
            },
            context,
          );
          const fertilizerData = asRecord(fertilized.data);
          const fertilizerId =
            typeof fertilizerData['workOrderId'] === 'string'
              ? fertilizerData['workOrderId']
              : typeof fertilizerData['id'] === 'string'
                ? fertilizerData['id']
                : undefined;
          const fertilizerOrder = fertilized.state.workOrders.find(
            (order) => order.id === fertilizerId,
          );
          if (
            (fertilized.code !== 'OK' && fertilized.code !== 'QUEUED') ||
            fertilizerOrder === undefined
          ) {
            return {
              state,
              code:
                fertilizerOrder === undefined &&
                (fertilized.code === 'OK' || fertilized.code === 'QUEUED')
                  ? 'PRECONDITION_FAILED'
                  : fertilized.code,
              data: {
                ...fertilizerData,
                fieldId,
                irrigationOrderRolledBack: true,
                reason:
                  'fertilizer was not persisted as a work order; irrigation was not committed',
              },
            };
          }
          const queued =
            irrigationOrder.status === 'queued' ||
            fertilizerOrder.status === 'queued';
          return {
            state: fertilized.state,
            code: queued ? 'QUEUED' : 'OK',
            data: {
              irrigationId: irrigationOrder.id,
              irrigationStatus: irrigationOrder.status,
              fertilizerId: fertilizerOrder.id,
              fertilizerStatus: fertilizerOrder.status,
            },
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
        description:
          'Build a fish pond on an owned, unoccupied field. Requires fieldId and acres equal to the full field acreage because ponds reserve the entire field from crop development.',
        invoke: (state, args) => {
          const input = asRecord(args);
          const result = buildFishPond(
            state,
            stringArgAny(input, 'fieldId', 'field_id'),
            numberArg(input, 'acres', 1),
            state.clock,
          );
          return result.ok
            ? {
                state: result.state,
                code: 'OK',
                data: {
                  acres: result.quantity,
                  pondId: result.pondId,
                  enablingTool: 'stock_fish_pond',
                },
              }
            : {
                state,
                code: result.code,
                data:
                  result.enablingTool === undefined
                    ? { ...(result.details ?? {}) }
                    : {
                        ...(result.details ?? {}),
                        enablingTool: result.enablingTool,
                      },
              };
        },
      },
    },
    {
      order: 149.5,
      tool: {
        name: 'create_fish_harvest_work_order',
        domain: 'livestock',
        action: 'create_fish_harvest_work_order',
        phase: 'M/A/E',
        description:
          'Book a proposed fish-harvest work order for a pond. Activate it with a machine and qualified operator before harvesting.',
        invoke: (state, args) => {
          const created = createFishHarvestWorkOrder(
            state,
            stringArgAny(asRecord(args), 'pondId'),
            state.clock,
          );
          return created.ok
            ? {
                state: created.state,
                code: 'QUEUED',
                data: {
                  workOrderId: created.workOrderId,
                  workOrderStatus: 'proposed',
                  enablingTool: 'activate_work_order',
                },
              }
            : {
                state,
                code: created.code,
                data:
                  created.enablingTool === undefined
                    ? {}
                    : { enablingTool: created.enablingTool },
              };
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
                data: { fingerlings: result.quantity, pondId: result.pondId },
              }
            : {
                state,
                code: result.code,
                data:
                  result.enablingTool === undefined
                    ? {}
                    : { enablingTool: result.enablingTool },
              };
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
        description:
          'Harvest a stocked pond into a saleable fish lot against an active harvest work order. Early harvest yields less and grades lower. Books a proposed order when none is supplied; activate it before completing.',
        invoke: (state, args) => {
          const input = asRecord(args);
          const pondId = stringArgAny(input, 'pondId');
          let booked = state;
          let workOrderId = stringArgAny(input, 'workOrderId', 'work_order_id');
          if (workOrderId.length === 0) {
            const created = createFishHarvestWorkOrder(
              state,
              pondId,
              state.clock,
            );
            if (!created.ok) {
              return {
                state,
                code: created.code,
                data:
                  created.enablingTool === undefined
                    ? {}
                    : { enablingTool: created.enablingTool },
              };
            }
            booked = created.state;
            workOrderId = created.workOrderId ?? '';
            return {
              state: booked,
              code: 'QUEUED',
              data: {
                workOrderId,
                workOrderStatus: 'proposed',
                enablingTool: 'activate_work_order',
              },
            };
          }
          if (state.labour !== undefined && state.labour.workers.length === 0) {
            return {
              state,
              code: 'NO_CREW',
              data: { enablingTool: 'hire_worker' },
            };
          }
          const result = harvestFishPond(
            booked,
            pondId,
            state.clock,
            workOrderId,
          );
          return result.ok
            ? {
                state: result.state,
                code: 'OK',
                data: {
                  quantityLb: result.quantity,
                  workOrderId: result.workOrderId,
                  enablingTool: 'sell_fish',
                },
              }
            : {
                state,
                code: result.code,
                data:
                  result.enablingTool === undefined
                    ? {}
                    : { enablingTool: result.enablingTool },
              };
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
        description:
          'Sell fish lots at the published provisional price. Sole lawful fish outlet; no catalog fish buyer lane exists and buyerChannelGate stays honey-only.',
        invoke: (state, args) => {
          const input = asRecord(args);
          // Sole-outlet rule: sell_fish is the only fish buyer path; do not
          // route fish through buyerChannelGate. Lien collateral derives
          // from the lots actually sold: every fish lot is checked, and the
          // caller-supplied lot id is ignored.
          const lien = fishLienSaleGuard(
            state.programsState?.applications ?? [],
            state.inventory,
          );
          if (!lien.allowed) {
            return {
              state,
              code: 'SALE_REQUIRES_LIEN_RELEASE',
              data: { reason: lien.reason, enablingTool: 'release_lien' },
            };
          }
          const result = sellFish(
            state,
            numberArg(input, 'quantityLb', 0),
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
      order: 152.5,
      tool: {
        name: 'get_fish_pond_status',
        domain: 'livestock',
        action: 'get_fish_pond_status',
        phase: '*',
        description:
          'Report fish ponds with grow-out and late-harvest days, survival, health, condition, harvest readiness and published provisional economics.',
        invoke: (state) => ({
          state,
          code: 'OK',
          data: {
            ponds: (state.extendedSystems?.aquaculture?.ponds ?? []).map(
              (pond) => fishPondStatus(pond, state.clock),
            ),
            economics: {
              pondCapitalCentsPerAcre: POND_CAPITAL_CENTS_PER_ACRE,
              fingerlingCostCents: FINGERLING_COST_CENTS,
              feedCentsPerFingerling: FISH_FEED_CENTS_PER_FINGERLING,
              growthDays: FISH_GROWTH_DAYS,
              lbPerFingerling: FISH_LB_PER_FINGERLING,
              ...fishProvisionalPrice(),
              centsPerLb: fishProvisionalPrice().centsPerLb,
              maxFingerlingsPerAcre: MAX_FINGERLINGS_PER_ACRE,
              waterLPerAcreDay: POND_WATER_L_PER_ACRE_DAY,
              seasonStartDay: POND_SEASON_START_DAY,
              seasonEndDay: POND_SEASON_END_DAY,
              gradeMultipliers: FISH_GRADE_MULTIPLIER,
              rationOptions: ['plan', 'under', 'over'],
              pondActions: ['care', 'aerate', 'treat', 'repair'],
              aerateCostCents: POND_AERATE_COST_CENTS,
              treatCostCents: POND_TREAT_COST_CENTS,
              repairCentsPerPoint: POND_REPAIR_CENTS_PER_POINT,
            },
          },
        }),
      },
    },
    {
      order: 152.6,
      tool: {
        name: 'manage_fish_pond',
        domain: 'livestock',
        action: 'manage_fish_pond',
        phase: 'M/A/E',
        description:
          'Feed, water and inspect a stocked pond (action=care, default). Paid actions: aerate restores oxygen, treat cuts disease pressure, repair restores pond-structure condition. Care raises recorded health and buffers nightly mortality.',
        invoke: (state, args) => {
          const rawAction = stringArgAny(asRecord(args), 'action');
          const pondAction =
            rawAction === 'aerate' ||
            rawAction === 'treat' ||
            rawAction === 'repair'
              ? rawAction
              : 'care';
          const pondId = stringArgAny(asRecord(args), 'pondId');
          if (pondAction === 'aerate') {
            const result = aerateFishPond(state, pondId, state.clock);
            return result.ok
              ? {
                  state: result.state,
                  code: 'OK',
                  data: { pondId: result.pondId },
                }
              : { state, code: result.code, data: {} };
          }
          if (pondAction === 'treat') {
            const result = treatFishPond(state, pondId, state.clock);
            return result.ok
              ? {
                  state: result.state,
                  code: 'OK',
                  data: { pondId: result.pondId },
                }
              : { state, code: result.code, data: {} };
          }
          if (pondAction === 'repair') {
            const result = repairFishPond(
              state,
              pondId,
              state.clock,
              numberArg(asRecord(args), 'points', 0),
            );
            return result.ok
              ? {
                  state: result.state,
                  code: 'OK',
                  data: {
                    pondId: result.pondId,
                    restored: result.quantity,
                    costCents: result.costCents,
                  },
                }
              : { state, code: result.code, data: {} };
          }
          const rawRation = stringArgAny(asRecord(args), 'ration');
          const ration: 'plan' | 'under' | 'over' =
            rawRation === 'under' || rawRation === 'over' ? rawRation : 'plan';
          const result = careForFishPond(
            state,
            stringArgAny(asRecord(args), 'pondId'),
            state.clock,
            ration,
          );
          return result.ok
            ? {
                state: result.state,
                code: 'OK',
                data: { pondId: result.pondId },
              }
            : { state, code: result.code, data: {} };
        },
      },
    },
    {
      order: 152.7,
      tool: {
        name: 'advance_aquaculture_night',
        domain: 'livestock',
        action: 'advance_aquaculture_night',
        phase: '*',
        readOnly: true,
        description:
          'Read-only preview of tomorrow pond growth. The canonical aquaculture tick is the sole advance; this tool never mutates state.',
        invoke: (state) => ({
          state,
          code: 'OK',
          data: {
            previewOnly: true,
            ponds: (state.extendedSystems?.aquaculture?.ponds ?? []).map(
              (pond) => {
                const status = fishPondStatus(pond, state.clock);
                return {
                  id: pond.id,
                  growthDays: status.growthDays,
                  projectedGrowthDays: Math.min(
                    FISH_GROWTH_DAYS,
                    status.growthDays + 1,
                  ),
                  daysRemaining: status.daysRemaining,
                  harvestReady: status.harvestReady,
                };
              },
            ),
          },
        }),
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
        inputSchema: {
          type: 'object',
          additionalProperties: false,
          properties: {
            fieldId: {
              type: 'string',
              description:
                'Nursery or greenhouse field that will hold the batch.',
            },
            field_id: { type: 'string' },
            cropId: {
              type: 'string',
              description:
                'A supported transplant crop (pumpkin, dry bean, potato, sugar beet, cut flowers, sunflower flowers).',
            },
            crop_id: { type: 'string' },
            cells: {
              type: 'integer',
              minimum: 1,
              maximum: 20_000,
              description:
                'Plug count; each cell is charged at the crop’s per-cell cost.',
            },
          },
        },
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
                  healthPct: result.batch?.healthPct ?? 100,
                  readyYearIndex: result.batch?.readyYearIndex,
                  readyDay: result.batch?.readyDay,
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
          'Plant a ready nursery-raised batch into the selected field, booking a population-adjusted establishment bonus through the normal planting work order. A frostOverride is required when the seeded planting-weather gate reports FROST_RISK; an override can still produce a reduced stand.',
        inputSchema: {
          type: 'object',
          additionalProperties: false,
          properties: {
            fieldId: {
              type: 'string',
              description: 'Destination field for the batch.',
            },
            field_id: { type: 'string' },
            batchId: {
              type: 'string',
              description:
                'Ready nursery batch id from the Nursery card (TRANS-...). The batch is consumed once.',
            },
            batch_id: { type: 'string' },
            frostOverride: {
              type: 'boolean',
              description:
                'Acknowledge a forecast frost gate; the stand can still come in short.',
            },
            frost_override: { type: 'boolean' },
          },
          required: ['batchId'],
        },
        invoke: (state, args, context) => {
          const input = asRecord(args);
          const fieldId = stringArgAny(input, 'fieldId', 'field_id');
          const batchId = stringArgAny(input, 'batchId', 'batch_id');
          const batch = (
            state.extendedSystems?.transplants?.batches ?? []
          ).find((entry) => entry.id === batchId);
          if (batch === undefined) {
            return { state, code: 'UNKNOWN_ID', data: { batchId } };
          }
          const created = createPlantingWorkOrder(
            state,
            {
              fieldId,
              cropId: batch.cropId,
              ...(() => {
                const frostOverride =
                  input['frostOverride'] ?? input['frost_override'];
                return typeof frostOverride === 'boolean'
                  ? { frostOverride }
                  : {};
              })(),
            },
            context,
            {
              transplantBatch: true,
              transplantCells: batch.cells,
              transplantBatchSnapshot: batch,
            },
          );
          if (created.code === 'QUEUED') {
            return {
              // The queued planting order is real work: persist it instead of
              // dropping it, and point at the activation tool.
              state: created.state,
              code: 'PLANTING_NOT_BOUND',
              data: {
                batchId,
                workOrderStatus: 'queued',
                queuedReason: asRecord(created.data)['queuedReason'],
                enablingTool: 'activate_work_order',
              },
            };
          }
          if (created.code !== 'OK') return { ...created, state };
          const createdData = asRecord(created.data);
          const workOrderId =
            typeof createdData['workOrderId'] === 'string'
              ? createdData['workOrderId']
              : null;
          const workOrderStatus =
            typeof createdData['workOrderStatus'] === 'string'
              ? createdData['workOrderStatus']
              : 'unknown';
          if (workOrderStatus !== 'active' && workOrderStatus !== 'reserved') {
            return {
              state,
              code: 'PLANTING_NOT_BOUND',
              data: {
                batchId,
                workOrderId,
                workOrderStatus,
                enablingTool: 'get_action_capacity',
              },
            };
          }
          const used = useTransplantBatch(
            created.state,
            fieldId,
            batchId,
            state.clock,
            typeof context?.seed === 'string' ? context.seed : 'farmbench',
          );
          if (!used.ok) return { state, code: used.code, data: { batchId } };
          let plantedState = used.state;
          const destinationField = used.state.fields.find(
            (field) => field.id === fieldId,
          );
          if (destinationField === undefined) {
            return { state, code: 'UNKNOWN_FIELD', data: { fieldId } };
          }
          const establishmentFactorPct =
            destinationField.transplantHealthPct ?? 100;
          const establishmentBonusPct =
            destinationField.transplantBonusPct ?? 0;
          if ((destinationField?.zones?.length ?? 0) > 0) {
            const orderIndex = used.state.workOrders.findIndex(
              (order) => order.id === workOrderId,
            );
            const order = used.state.workOrders[orderIndex];
            if (
              orderIndex < 0 ||
              order === undefined ||
              order.effectData?.kind !== 'plant_crop'
            ) {
              return {
                state,
                code: 'PLANTING_NOT_BOUND',
                data: { batchId, workOrderId },
              };
            }
            const workOrders = [...used.state.workOrders];
            workOrders[orderIndex] = {
              ...order,
              effectData: {
                ...order.effectData,
                transplantHealthFactor:
                  (destinationField.transplantHealthPct ?? 100) / 100,
                transplantBonusPct: destinationField.transplantBonusPct ?? 0,
              },
            };
            plantedState = clearTransplantFieldMarkers(
              { ...used.state, workOrders },
              fieldId,
            );
          }
          return {
            state: plantedState,
            code: 'OK',
            data: {
              batchId,
              cropId: batch.cropId,
              nurseryFieldId: batch.fieldId,
              workOrderId,
              workOrderStatus,
              seedSource: 'transplant_batch',
              healthPct: batch.healthPct ?? 100,
              establishmentFactorPct,
              establishmentBonusPct,
              profiles: TRANSPLANT_CROPS,
            },
          };
        },
      },
    },
  ];
