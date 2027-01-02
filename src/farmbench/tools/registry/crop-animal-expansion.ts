/** Tools for post-harvest lines, protected cultivation, VRI/fertigation and animal enterprises. */

import {
  aerateFishPond,
  buildFishPond,
  careForFishPond,
  createFishHarvestWorkOrder,
  digestFishPondResidue,
  disposeUnsoundFishLot,
  FINGERLING_COST_CENTS,
  FISH_FEED_CENTS_PER_FINGERLING,
  FISH_GRADE_HEALTH_THRESHOLDS,
  FISH_GRADE_MULTIPLIER,
  FISH_GROWTH_DAYS,
  FISH_LB_PER_FINGERLING,
  fishPondEconomics,
  fishPondStatus,
  fishProvisionalPrice,
  harvestFishPond,
  MAX_FINGERLINGS_PER_ACRE,
  POND_AERATE_COST_CENTS,
  POND_CAPITAL_CENTS_PER_ACRE,
  POND_REPAIR_CENTS_PER_POINT,
  POND_RESIDUE_DISPOSAL_CENTS_PER_LB,
  POND_TREAT_COST_CENTS,
  POND_WATER_L_PER_ACRE_DAY,
  pondRepairCentsPerPoint,
  repairFishPond,
  sellFish,
  shearWool,
  stockFishPond,
  treatFishPond,
} from '../../engine/animal-enterprises.ts';
import { isFlowerLot } from '../../engine/flower-contract.ts';
import { persistedFlowerSaleGrade } from '../../engine/flower-quality.ts';
import { greenhouseEnergyRateForDay } from '../../engine/greenhouse-climate.ts';
import { fishLienSaleGuard } from '../../engine/lender.ts';
import {
  POND_SEASON_END_DAY,
  POND_SEASON_START_DAY,
} from '../../engine/lifecycle-chains.ts';
import {
  buildPostharvestLine,
  flowerGradingMarginPerBunch,
  isPostharvestLineId,
  POSTHARVEST_LINES,
  postharvestLineCapacityKg,
  postharvestLineCondition,
  postharvestLineRemainingKg,
  processHarvestLot,
} from '../../engine/postharvest.ts';
import {
  buildProtectedStructure,
  FROST_BUFFER_C,
  frostBufferC,
  isProtectedStructure,
  MAX_PROTECTED_STRUCTURES,
  PROTECTED_STRUCTURES,
  protectedCoverAcres,
  protectedCoverShare,
  protectedSeasonExtensionDays,
  protectedStructureAcres,
  protectedStructureNightlyEnergyCents,
  protectedYieldFactor,
} from '../../engine/protected-cultivation.ts';
import { sensorIrrigationAdvice } from '../../engine/sensor-irrigation.ts';
import {
  clearTransplantFieldMarkers,
  isTransplantCrop,
  MAX_TRANSPLANT_CELLS,
  raiseTransplants,
  TRANSPLANT_CROPS,
  transplantBenchCapacityCells,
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
          const bench = stringArgAny(input, 'bench', 'method').toLowerCase();
          const lineId =
            stringArgAny(input, 'lineId', 'line_id') ||
            (bench === 'hand' ? 'hand' : '');
          const result = processHarvestLot(
            state,
            stringArg(input, 'lotId'),
            lineId,
            state.clock,
            stringArgAny(
              input,
              'idempotencyKey',
              'idempotency_key',
              'requestId',
              'request_id',
            ),
            input['packed'] === true,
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
          // Condition and effective capacity come from the shared structure
          // row so the status readout agrees with what `processHarvestLot`
          // will actually accept today.
          const statusLines = lines.map((line) => {
            const structure = state.structures.find(
              (candidate) => candidate.id === line.id,
            );
            return {
              ...line,
              conditionPct: postharvestLineCondition(line, structure),
              capacityKgPerDay: postharvestLineCapacityKg(line, structure),
            };
          });
          return {
            state,
            code: 'OK',
            data: {
              lines: statusLines,
              processedKg,
              profiles: POSTHARVEST_LINES,
              flowerGradingMargin: flowerGradingMarginPerBunch(),
              flowerGradeCounts: state.inventory.reduce<Record<string, number>>(
                (counts, lot) => {
                  if (!isFlowerLot(lot) || !(lot.quantity > 0)) return counts;
                  const bunches = Math.floor(lot.quantity);
                  if (bunches <= 0) return counts;
                  const grade = persistedFlowerSaleGrade(lot);
                  counts[grade] = (counts[grade] ?? 0) + bunches;
                  return counts;
                },
                {},
              ),
              // Remaining daily capacity and graded-lot age are the two facts
              // an agent needs to decide whether to process or sell now.
              capacityRemainingKgByLine: Object.fromEntries(
                lines.map((line) => {
                  const structure = state.structures.find(
                    (candidate) => candidate.id === line.id,
                  );
                  return [
                    line.id,
                    postharvestLineRemainingKg(
                      line,
                      structure,
                      today[line.id] ?? 0,
                    ),
                  ];
                }),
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
          'Build a greenhouse, high tunnel, nursery or cold frame on a field. Structures cost capital and nightly energy and improve field quality. Pass acres to cover a larger block of the field; the legacy one-acre profile is the default and additional blocks accumulate up to the field acreage.',
        invoke: (state, args) => {
          const input = asRecord(args);
          const kind = stringArgAny(input, 'structureKind', 'kind');
          if (!isProtectedStructure(kind)) {
            return { state, code: 'UNKNOWN_PRODUCT', data: { kind } };
          }
          const rawAcres = input['acres'] ?? input['coveredAcres'];
          const requestedAcres =
            typeof rawAcres === 'number' && Number.isFinite(rawAcres)
              ? rawAcres
              : undefined;
          if (
            rawAcres !== undefined &&
            (typeof rawAcres !== 'number' || !Number.isFinite(rawAcres))
          ) {
            return {
              state,
              code: 'INVALID_QUANTITY',
              data: { field: 'acres', acres: rawAcres },
            };
          }
          const result = buildProtectedStructure(
            state,
            stringArgAny(input, 'fieldId', 'field_id'),
            kind,
            state.clock,
            requestedAcres,
          );
          if (!result.ok) {
            return { state, code: result.code, data: { kind } };
          }
          const field = result.state.fields.find(
            (candidate) =>
              candidate.id === stringArgAny(input, 'fieldId', 'field_id'),
          );
          return {
            state: result.state,
            code: 'OK',
            data: {
              costCents: result.costCents,
              coveredAcres:
                field === undefined ? 0 : protectedCoverAcres(field),
              coveredShare:
                field === undefined ? 0 : protectedCoverShare(field),
              protectedYieldFactor:
                field === undefined ? 1 : protectedYieldFactor(field),
              frostBufferC: field === undefined ? 0 : frostBufferC(field),
            },
          };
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
                  protectedStructureNightlyEnergyCents(structure);
                return {
                  ...structure,
                  coveredAcres: protectedStructureAcres(structure),
                  conditionPct: asset?.condition,
                  resaleValueCents: asset?.resaleValueCents,
                  protectedYieldFactor:
                    field === undefined ? 1 : protectedYieldFactor(field),
                  frostBufferC: field === undefined ? 0 : frostBufferC(field),
                  coveredShare:
                    field === undefined ? 0 : protectedCoverShare(field),
                  // Largest buffer the field can carry when the whole field is
                  // covered (a 1-acre block keeps the legacy proportional share).
                  maxFrostBufferC:
                    field === undefined ? 0 : FROST_BUFFER_C[structure.kind],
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
                        ) *
                        Math.max(
                          1,
                          field === undefined ? 1 : protectedCoverAcres(field),
                        ),
                };
              }),
              profiles: PROTECTED_STRUCTURES,
              energyRateNote:
                'profiles.*.energyCentsPerNight is the flat nightly rate charged only while the field has no greenhouse climate seam; once manage_greenhouse enable is active, nightlyEnergyCents and manage_greenhouse action=status energyRateCentsPerNight price the selected mode instead.',
              structureCapacity: {
                max: MAX_PROTECTED_STRUCTURES,
                used: (state.extendedSystems?.protectedStructures ?? []).length,
                oneStructurePerField: false,
                coveredFootprintRule:
                  'acres is optional (legacy one-acre profile default); blocks are non-overlapping and stop at the field acreage',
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
            : {
                state,
                code: result.code,
                data: {
                  fieldId: stringArgAny(input, 'fieldId', 'field_id'),
                  reason:
                    result.code === 'UNKNOWN_FIELD'
                      ? 'unknown field'
                      : 'rates must be 1-6 unique zones on the field with factors between 0.5 and 1.5',
                  enablingTool: 'set_variable_irrigation',
                },
              };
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
          // The advised depth is derived from the sensor-informed reading, so a
          // caller-supplied depth or moisture claim is echoed rather than
          // silently overriding (or being silently overridden by) the advice.
          const ignoredArgs = [
            'mm',
            'soilMoistureMm',
            'soil_moisture_mm',
          ].filter((key) => input[key] !== undefined);
          const ignoredEcho =
            ignoredArgs.length === 0
              ? {}
              : {
                  ignoredArgs,
                  ignoredReason:
                    'schedule_irrigation derives the advised depth from the sensor-informed reading; an explicit depth is ignored',
                };
          const field = state.fields.find(
            (candidate) => candidate.id === fieldId,
          );
          if (field === undefined) {
            return {
              state,
              code: 'UNKNOWN_FIELD',
              data: {
                message: 'unknown field',
                enablingTool: 'get_fields',
                fieldId,
              },
            };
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
              data: { fieldId, advice, ...ignoredEcho },
            };
          }
          const attempt = (mm: number) =>
            assertIrrigationOrderGates(
              state,
              createIrrigateWorkOrder(state, { fieldId, mm }),
              context,
            );
          let appliedMm = advice.advisedMm;
          let created = attempt(appliedMm);
          if (created.code === 'WELL_CAPACITY_EXCEEDED') {
            const suggested = asRecord(created.data)['suggestedMm'];
            if (typeof suggested === 'number' && suggested > 0) {
              appliedMm = Math.min(advice.advisedMm, suggested);
              created = attempt(appliedMm);
            }
          }
          if (created.code !== 'OK') return created;
          return {
            state: created.state,
            code: 'OK',
            data: {
              fieldId,
              advice,
              advisedMm: advice.advisedMm,
              appliedMm,
              ...(appliedMm < advice.advisedMm
                ? { suggestedMm: appliedMm, clamped: true }
                : {}),
              orderId: (created.data as { id?: string }).id,
              ...ignoredEcho,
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
          const fertilizerArgs = {
            fieldId,
            productId: stringArgAny(input, 'productId', 'product_id'),
            rateLbPerAcre:
              input['rateLbPerAcre'] !== undefined
                ? numberArg(input, 'rateLbPerAcre', 0)
                : input['rate_lb_ac'] !== undefined
                  ? numberArg(input, 'rate_lb_ac', 0)
                  : numberArg(input, 'rateLbPerAc', 0),
          };
          // Validate the fertilizer leg before booking the irrigation order so
          // a missing/invalid fertilizer reports its own rejection and leaves
          // no irrigation order behind.
          const fertilizerProbe = createFertilizerWorkOrder(
            state,
            fertilizerArgs,
            context,
          );
          if (
            fertilizerProbe.code !== 'OK' &&
            fertilizerProbe.code !== 'QUEUED'
          ) {
            return {
              state,
              code: fertilizerProbe.code,
              data: {
                ...asRecord(fertilizerProbe.data),
                fieldId,
                irrigationOrderRolledBack: true,
                reason:
                  'fertilizer was not persisted as a work order; irrigation was not committed',
              },
            };
          }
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
            fertilizerArgs,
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
        available: (state) =>
          state.livestock.some((herd) => herd.speciesId === 'sheep'),
        prerequisite: 'livestock',
        description:
          'Take the annual wool clip from a herd, creating a saleable wool lot. Charges the published 2,000c shearing cost (same as husbandry_task task=shear) and returns the minted lot id, grade and value.',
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
                data: {
                  quantityLb: result.quantity,
                  ...(result.lotId === undefined
                    ? {}
                    : { lotId: result.lotId }),
                  ...(result.grade === undefined
                    ? {}
                    : { grade: result.grade }),
                  ...(result.valueCents === undefined
                    ? {}
                    : { valueCents: result.valueCents }),
                  ...(result.costCents === undefined
                    ? {}
                    : { costCents: result.costCents }),
                },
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
        available: (state) =>
          state.clock.day >= POND_SEASON_START_DAY &&
          state.clock.day <= POND_SEASON_END_DAY,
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
        available: (state) =>
          (state.clock.day >= POND_SEASON_START_DAY &&
            state.clock.day <= POND_SEASON_END_DAY) ||
          (state.extendedSystems?.aquaculture?.ponds ?? []).some(
            (pond) =>
              pond.fingerlings !== undefined &&
              pond.stockedYearIndex !== undefined &&
              pond.stockedYearIndex < state.clock.yearIndex &&
              state.clock.day < POND_SEASON_START_DAY,
          ),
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
          const lotId = stringArgAny(input, 'lotId', 'lot_id');
          // Sole-outlet rule: sell_fish is the only fish buyer path; do not
          // route fish through buyerChannelGate. A caller-supplied lot id
          // narrows the collateral check and the consumption to that lot.
          const scopedLots =
            lotId.length === 0
              ? state.inventory
              : state.inventory.filter(
                  (lot) => lot.productId === 'fish' && lot.id === lotId,
                );
          const lien = fishLienSaleGuard(
            state.programsState?.applications ?? [],
            scopedLots,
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
            lotId.length === 0 ? undefined : lotId,
          );
          return result.ok
            ? {
                state: result.state,
                code: 'OK',
                data: { revenueCents: result.revenueCents },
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
      order: 152.1,
      tool: {
        name: 'dispose_unsound_fish_lot',
        domain: 'markets',
        action: 'dispose_unsound_fish_lot',
        phase: 'M/A/E',
        description:
          'Destroy one unsound, quarantined, held or residue-failed fish lot through a paid write-off at book value, removing it from inventory. Sound lots are refused.',
        inputSchema: {
          type: 'object',
          additionalProperties: false,
          properties: {
            lotId: { type: 'string', minLength: 1 },
            lot_id: { type: 'string', minLength: 1 },
          },
          required: [],
        },
        invoke: (state, args) => {
          const input = asRecord(args);
          const lotId = stringArgAny(input, 'lotId', 'lot_id');
          if (lotId.length === 0) {
            return {
              state,
              code: 'VALIDATION_ERROR',
              data: { field: 'lotId' },
            };
          }
          const result = disposeUnsoundFishLot(state, lotId, state.clock);
          return result.ok
            ? {
                state: result.state,
                code: 'OK',
                data: {
                  lotId,
                  writtenOffCents: result.valueCents ?? 0,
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
      order: 152.5,
      tool: {
        name: 'get_fish_pond_status',
        domain: 'livestock',
        action: 'get_fish_pond_status',
        phase: '*',
        description:
          'Report fish ponds with grow-out and late-harvest days, survival, health, condition, harvest readiness and published provisional economics.',
        invoke: (state) => {
          const ponds = state.extendedSystems?.aquaculture?.ponds ?? [];
          const pondRows = ponds.map((pond) => {
            const status = fishPondStatus(pond, state.clock);
            const structure = state.structures.find(
              (entry) => entry.id === pond.id,
            );
            const repairCentsPerPoint =
              structure === undefined
                ? POND_REPAIR_CENTS_PER_POINT
                : pondRepairCentsPerPoint(structure);
            const missingConditionPoints =
              structure === undefined
                ? 0
                : Math.max(0, 100 - structure.condition);
            return {
              ...status,
              repairCentsPerPoint,
              missingConditionPoints,
              repairCostCents: Math.ceil(
                missingConditionPoints * repairCentsPerPoint,
              ),
              pondEconomics: fishPondEconomics(pond),
              harvestedLots: state.inventory
                .filter(
                  (lot) =>
                    lot.productId === 'fish' && lot.sourcePondId === pond.id,
                )
                .map((lot) => ({
                  lotId: lot.id,
                  quantityLb: lot.quantity,
                  valueCents: lot.valueCents,
                  grade: lot.grade ?? null,
                })),
            };
          });
          const repairCentsPerPoint =
            pondRows.length === 0
              ? POND_REPAIR_CENTS_PER_POINT
              : Math.max(...pondRows.map((entry) => entry.repairCentsPerPoint));
          const repairRollup = {
            pondCount: pondRows.length,
            repairCentsPerPoint,
            missingConditionPoints: pondRows.reduce(
              (total, entry) => total + entry.missingConditionPoints,
              0,
            ),
            repairCostCents: pondRows.reduce(
              (total, entry) => total + entry.repairCostCents,
              0,
            ),
          };
          const inSeason =
            state.clock.day >= POND_SEASON_START_DAY &&
            state.clock.day <= POND_SEASON_END_DAY;
          return {
            state,
            code: 'OK',
            data: {
              ponds: pondRows,
              readiness: {
                ownedFieldRequired: true,
                ownedFieldEnablingTool: 'buy_land',
                pondCapitalCentsPerAcre: POND_CAPITAL_CENTS_PER_ACRE,
                capitalEnablingTool: 'borrow_operating_line',
                currentDay: state.clock.day,
                seasonWindow: {
                  startDay: POND_SEASON_START_DAY,
                  endDay: POND_SEASON_END_DAY,
                  inSeason,
                },
                seasonEnablingTool: 'get_lifecycle_chain',
                harvestWorkOrderRequired: true,
                harvestWorkOrderEnablingTools: [
                  'create_fish_harvest_work_order',
                  'activate_work_order',
                ],
              },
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
                gradeHealthThresholds: FISH_GRADE_HEALTH_THRESHOLDS,
                rationOptions: ['plan', 'under', 'over'],
                pondActions: ['care', 'aerate', 'treat', 'repair', 'digest'],
                residueDisposalCentsPerLb: POND_RESIDUE_DISPOSAL_CENTS_PER_LB,
                aerateCostCents: POND_AERATE_COST_CENTS,
                treatCostCents: POND_TREAT_COST_CENTS,
                repairCentsPerPoint,
                repairCentsPerPointFloor: POND_REPAIR_CENTS_PER_POINT,
                repairRollup,
              },
            },
          };
        },
      },
    },
    {
      order: 152.6,
      tool: {
        name: 'manage_fish_pond',
        domain: 'livestock',
        action: 'manage_fish_pond',
        actions: ['care', 'aerate', 'treat', 'repair', 'digest'],
        phase: 'M/A/E',
        inputSchema: {
          type: 'object',
          additionalProperties: false,
          properties: {
            action: { type: 'string' },
            pondId: { type: 'string', minLength: 1 },
            pond_id: { type: 'string', minLength: 1 },
            ration: { type: 'string' },
            points: { type: 'number', minimum: 0 },
          },
          required: [],
        },
        description:
          'Feed, water and inspect a stocked pond (action=care, default). Paid actions: aerate restores oxygen, treat cuts disease pressure, repair restores pond-structure condition, digest clears harvest residue. Care raises recorded health and buffers nightly mortality.',
        invoke: (state, args) => {
          const input = asRecord(args);
          const rawAction = stringArgAny(input, 'action');
          const validActions = [
            'care',
            'aerate',
            'treat',
            'repair',
            'digest',
          ] as const;
          if (
            rawAction.length > 0 &&
            !(validActions as readonly string[]).includes(rawAction)
          ) {
            return {
              state,
              code: 'VALIDATION_ERROR',
              data: {
                reason: `unknown manage_fish_pond action: ${rawAction}`,
                validActions: [...validActions],
              },
            };
          }
          const pondAction = rawAction.length === 0 ? 'care' : rawAction;
          const pondId = stringArgAny(input, 'pondId', 'pond_id');
          const failureData = (enablingTool: string | undefined) =>
            enablingTool === undefined ? {} : { enablingTool };
          if (pondAction === 'digest') {
            const result = digestFishPondResidue(state, pondId, state.clock);
            return result.ok
              ? {
                  state: result.state,
                  code: 'OK',
                  data: {
                    pondId: result.pondId,
                    residueLb: result.quantity,
                    costCents: result.costCents,
                  },
                }
              : {
                  state,
                  code: result.code,
                  data: failureData(result.enablingTool),
                };
          }
          if (pondAction === 'aerate') {
            const result = aerateFishPond(state, pondId, state.clock);
            return result.ok
              ? {
                  state: result.state,
                  code: 'OK',
                  data: { pondId: result.pondId },
                }
              : {
                  state,
                  code: result.code,
                  data: failureData(result.enablingTool),
                };
          }
          if (pondAction === 'treat') {
            const result = treatFishPond(state, pondId, state.clock);
            return result.ok
              ? {
                  state: result.state,
                  code: 'OK',
                  data: { pondId: result.pondId },
                }
              : {
                  state,
                  code: result.code,
                  data: failureData(result.enablingTool),
                };
          }
          if (pondAction === 'repair') {
            const result = repairFishPond(
              state,
              pondId,
              state.clock,
              numberArg(input, 'points', 0),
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
              : {
                  state,
                  code: result.code,
                  data: failureData(result.enablingTool),
                };
          }
          const rawRation = stringArgAny(input, 'ration');
          const ration: 'plan' | 'under' | 'over' =
            rawRation === 'under' || rawRation === 'over' ? rawRation : 'plan';
          const result = careForFishPond(state, pondId, state.clock, ration);
          return result.ok
            ? {
                state: result.state,
                code: 'OK',
                data: { pondId: result.pondId },
              }
            : {
                state,
                code: result.code,
                data: failureData(result.enablingTool),
              };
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
            crop: {
              type: 'string',
              description: 'Alias for cropId.',
            },
            cells: {
              type: 'integer',
              minimum: 1,
              maximum: MAX_TRANSPLANT_CELLS,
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
          const cells = numberArg(input, 'cells', 0);
          const fieldId = stringArgAny(input, 'fieldId', 'field_id');
          const result = raiseTransplants(
            state,
            fieldId,
            cropId,
            cells,
            state.clock,
          );
          const plantsPerAcre = TRANSPLANT_CROPS[cropId].plantsPerAcre;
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
                  cells,
                  plantsPerAcre,
                  effectivePlantableAcres:
                    Math.round((cells / plantsPerAcre) * 10_000) / 10_000,
                },
              }
            : {
                state,
                code: result.code,
                data: {
                  cropId,
                  ...(result.reason === undefined
                    ? {}
                    : { reason: result.reason }),
                  benchCapacityCells: (() => {
                    const field = state.fields.find(
                      (candidate) => candidate.id === fieldId,
                    );
                    return field === undefined
                      ? 0
                      : transplantBenchCapacityCells(field);
                  })(),
                },
              };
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
            zoneId: {
              type: 'string',
              description:
                'Optional destination zone for a zoned field; omitted plants every zone.',
            },
            zone_id: { type: 'string' },
            replant: {
              type: 'boolean',
              description:
                'Replant a failed or replant-recommended stand with the batch.',
            },
            frostOverride: {
              type: 'boolean',
              description:
                'Acknowledge a forecast frost gate; the stand can still come in short.',
            },
            frost_override: { type: 'boolean' },
          },
          required: ['batchId'],
          anyOf: [
            {
              required: ['fieldId'],
              properties: { fieldId: { type: 'string' } },
            },
            {
              required: ['field_id'],
              properties: { field_id: { type: 'string' } },
            },
          ],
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
          const destination = state.fields.find(
            (candidate) => candidate.id === fieldId,
          );
          const failedStand =
            destination?.cropStand?.stage === 'failed' ||
            destination?.cropStand?.replantRecommended === true;
          const replantRequested =
            input['replant'] === true ||
            input['replant'] === 'true' ||
            input['replant'] === 1 ||
            failedStand;
          const zoneId = stringArgAny(input, 'zoneId', 'zone_id');
          const created = createPlantingWorkOrder(
            state,
            {
              fieldId,
              cropId: batch.cropId,
              ...(zoneId.length > 0 ? { zoneId } : {}),
              ...(replantRequested ? { replant: true } : {}),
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
          if (created.code !== 'OK' && created.code !== 'QUEUED') {
            return { ...created, state };
          }
          const createdData = asRecord(created.data);
          const workOrderId =
            typeof createdData['workOrderId'] === 'string'
              ? createdData['workOrderId']
              : null;
          const workOrderStatus =
            typeof createdData['workOrderStatus'] === 'string'
              ? createdData['workOrderStatus']
              : created.code === 'QUEUED'
                ? 'queued'
                : 'unknown';
          const used = useTransplantBatch(
            created.state,
            fieldId,
            batchId,
            state.clock,
            typeof context?.seed === 'string' ? context.seed : 'farmbench',
            context?.catalog?.climate,
          );
          if (!used.ok) return { state, code: used.code, data: { batchId } };
          let plantedState = used.state;
          const destinationField = used.state.fields.find(
            (field) => field.id === fieldId,
          );
          if (destinationField === undefined) {
            return {
              state,
              code: 'UNKNOWN_FIELD',
              data: {
                message: 'unknown field',
                enablingTool: 'get_fields',
                fieldId,
              },
            };
          }
          const establishmentFactorPct =
            destinationField.transplantHealthPct ?? 100;
          const establishmentBonusPct =
            destinationField.transplantBonusPct ?? 0;
          const orderIndex = used.state.workOrders.findIndex(
            (order) => order.id === workOrderId,
          );
          const order = used.state.workOrders[orderIndex];
          if (
            orderIndex >= 0 &&
            order !== undefined &&
            order.effectData?.kind === 'plant_crop'
          ) {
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
            plantedState = { ...used.state, workOrders };
            if ((destinationField.zones?.length ?? 0) > 0) {
              plantedState = clearTransplantFieldMarkers(plantedState, fieldId);
            }
          }
          if (
            created.code === 'QUEUED' ||
            (workOrderStatus !== 'active' && workOrderStatus !== 'reserved')
          ) {
            return {
              // The queued planting order is real work: the batch is consumed
              // and its chill factor is stamped on the order so activation
              // cannot complete the stand un-chilled.
              state: plantedState,
              code: 'PLANTING_NOT_BOUND',
              data: {
                batchId,
                workOrderId,
                workOrderStatus,
                queuedReason: createdData['queuedReason'] ?? null,
                batchConsumed: true,
                enablingTool:
                  createdData['enablingTool'] ?? 'activate_work_order',
              },
            };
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
