/** Agent tool for sprayer hygiene, rinsate, pollinator notice and storage. */
import {
  boomSpillRecordId,
  cleanSprayer,
  containBoomSpill,
  contaminationFactor,
  disposeRinsate,
  hygieneFor,
  inventoryPesticide,
  isSprayerMachineRegistered,
  notifyPollinators,
  POLLINATOR_NOTICE_VALID_DAYS,
  registerSprayer,
  residueTestFromLot,
  storageEfficacyFactor,
} from '../../engine/sprayer-hygiene.ts';
import type { FarmState } from '../../engine/state/types.ts';
import {
  asRecord,
  numberArg,
  type OrderedToolDefinition,
  stringArgAny,
  type ToolInvocationContext,
  type ToolInvocationResult,
} from '../registry-types.ts';

// @lat: [[compliance-trade#Compliance and trade integrity#Sprayer hygiene and changeover#Spray tools and settlement]]
/** Declared manage_sprayer arguments with no modelled effect on sprayer state. */
const UNMODELLED_SPRAYER_ARG_GROUPS: readonly (readonly string[])[] = [
  ['chemical'],
  ['extraStorageKg', 'extra_storage_kg'],
  ['hailRiskMultiplier', 'hail_risk_multiplier'],
  ['moldRisk', 'mold_risk'],
  ['storageBookedLb', 'storage_booked_lb'],
];

/** Canonical names of supplied args the handler accepts but does not model. */
function unmodelledSprayerArgs(
  input: Record<string, unknown>,
): readonly string[] {
  return UNMODELLED_SPRAYER_ARG_GROUPS.filter((group) =>
    group.some((key) => input[key] !== undefined),
  ).map((group) => group[0] as string);
}

/** Single entry point for the opt-in sprayer hygiene domain. */
const SPRAYER_ACTIONS = [
  'register',
  'clean',
  'rinsate',
  'notify',
  'inventory',
  'contain_spill',
  'residue_test',
  'status',
] as const;

export const sprayerHygieneToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 93.1,
    tool: {
      name: 'manage_sprayer',
      domain: 'field_work',
      action: 'manage_sprayer',
      actions: SPRAYER_ACTIONS,
      phase: 'M/A/E',
      description:
        'Sprayer hygiene: register a machine, triple-rinse between chemical classes, dispose of rinsate legally or at detection risk, notify beekeepers, and track pesticide storage with expiry.',
      invoke: (
        state: FarmState,
        args: unknown,
        context?: ToolInvocationContext,
      ): ToolInvocationResult => {
        const input = asRecord(args);
        // Accepted-but-unmodelled keys are echoed, never silently dropped: the
        // caller sees that no cleanout/storage control acted on them.
        const ignoredArgs = unmodelledSprayerArgs(input);
        const data = <T extends Record<string, unknown>>(
          payload: T,
        ): T & { ignoredArgs?: readonly string[] } =>
          ignoredArgs.length === 0 ? payload : { ...payload, ignoredArgs };
        const seed =
          typeof context?.seed === 'string' ? context.seed : 'farmbench';
        const action = stringArgAny(input, 'action', 'verb');
        switch (action) {
          case 'register': {
            const machineId = stringArgAny(input, 'machineId', 'machine_id');
            const result = registerSprayer(state, machineId, state.clock);
            return result.ok
              ? {
                  state: result.state,
                  code: 'OK' as const,
                  data: data({ machineId }),
                }
              : {
                  state,
                  code: result.code,
                  data: {
                    machineId,
                    ...(result.code === 'NOT_FOUND'
                      ? { enablingTool: 'manage_sprayer register' }
                      : {}),
                  },
                };
          }
          case 'clean': {
            const machineId = stringArgAny(input, 'machineId', 'machine_id');
            const result = cleanSprayer(state, machineId, state.clock);
            return result.ok
              ? {
                  state: result.state,
                  code: 'OK' as const,
                  data: data({ machineId, costCents: result.data.costCents }),
                }
              : {
                  state,
                  code: result.code,
                  data: {
                    machineId,
                    ...(result.code === 'NOT_FOUND'
                      ? { enablingTool: 'manage_sprayer register' }
                      : {}),
                  },
                };
          }
          case 'rinsate': {
            const machineId = stringArgAny(input, 'machineId', 'machine_id');
            const legal = input['legal'] !== false;
            const result = disposeRinsate(
              state,
              machineId,
              legal,
              state.clock,
              seed,
            );
            return result.ok
              ? {
                  state: result.state,
                  code: 'OK' as const,
                  data: data({
                    id: result.data.id,
                    legal,
                    costCents: result.data.costCents,
                  }),
                }
              : {
                  state,
                  code: result.code,
                  data: {
                    machineId,
                    ...(result.code === 'NOT_FOUND'
                      ? { enablingTool: 'manage_sprayer register' }
                      : {}),
                  },
                };
          }
          case 'notify': {
            const fieldId = stringArgAny(input, 'fieldId', 'field_id');
            const apiaryId = stringArgAny(
              input,
              'apiaryId',
              'apiary_id',
              'siteId',
            );
            const sprayOrderId = stringArgAny(
              input,
              'sprayOrderId',
              'spray_order_id',
              'orderId',
              'order_id',
            );
            const result = notifyPollinators(
              state,
              fieldId,
              apiaryId,
              state.clock,
              sprayOrderId.length === 0 ? undefined : sprayOrderId,
            );
            return result.ok
              ? {
                  state: result.state,
                  code: 'OK' as const,
                  data: data({
                    id: result.data.id,
                    fieldId,
                    apiaryId,
                    ...(sprayOrderId.length === 0 ? {} : { sprayOrderId }),
                  }),
                }
              : {
                  state,
                  code: result.code,
                  data: {
                    fieldId,
                    apiaryId,
                    ...(result.code === 'NOT_FOUND'
                      ? { enablingTool: 'manage_sprayer register' }
                      : result.code === 'UNKNOWN_ID'
                        ? { enablingTool: 'manage_bees action=establish' }
                        : {}),
                  },
                };
          }
          case 'inventory': {
            const productId = stringArgAny(input, 'productId', 'product_id');
            const quantityL = numberArg(input, 'quantityL', 0);
            const shelfLifeDays = numberArg(input, 'shelfLifeDays', 365);
            const unitCostCentsPerL = context?.catalog?.products.products.find(
              (product) => product.id === productId,
            )?.base_price.amount_cents;
            const lotId = stringArgAny(input, 'lotId', 'lot_id');
            const result = inventoryPesticide(
              state,
              productId,
              quantityL,
              shelfLifeDays,
              state.clock,
              unitCostCentsPerL,
              lotId,
            );
            return result.ok
              ? {
                  state: result.state,
                  code: 'OK' as const,
                  data: data({
                    productId,
                    lotId,
                    quantityL,
                    costCents: result.data.costCents,
                  }),
                }
              : {
                  state,
                  code: result.code,
                  data: {
                    productId,
                    lotId,
                    ...(result.code === 'NOT_FOUND'
                      ? { enablingTool: 'manage_sprayer register' }
                      : result.code === 'UNKNOWN_LOT'
                        ? { enablingTool: 'get_inventory' }
                        : {}),
                  },
                };
          }
          case 'contain_spill': {
            const machineId = stringArgAny(input, 'machineId', 'machine_id');
            const fieldId = stringArgAny(input, 'fieldId', 'field_id');
            const spillId = boomSpillRecordId(state.clock, machineId, fieldId);
            const spill = (hygieneFor(state)?.boomSpills ?? []).find(
              (candidate) => candidate.id === spillId,
            );
            if (spill === undefined) {
              return {
                state,
                code: 'NOT_FOUND' as const,
                data: {
                  machineId,
                  fieldId,
                  spillId,
                  enablingTool: 'manage_sprayer status',
                },
              };
            }
            if (spill.contained) {
              return {
                state,
                code: 'OK' as const,
                data: data({
                  machineId,
                  fieldId,
                  spillId,
                  contained: true,
                  alreadyContained: true,
                }),
              };
            }
            return {
              state: containBoomSpill(state, machineId, fieldId, state.clock),
              code: 'OK' as const,
              data: data({ machineId, fieldId, spillId, contained: true }),
            };
          }
          case 'residue_test': {
            const lotId = stringArgAny(input, 'lotId', 'lot_id');
            const result = residueTestFromLot(lotId, seed, state.clock.day);
            return {
              state,
              code: 'OK' as const,
              data: data({
                lotId,
                detected: result.detected,
                probability: result.probability,
                key: `residue-test:${lotId}:${seed}:${state.clock.day}`,
                advisoryOnly: true,
              }),
            };
          }
          case 'status': {
            const machineId = stringArgAny(input, 'machineId', 'machine_id');
            const hygiene = hygieneFor(state);
            return {
              state,
              code: 'OK' as const,
              data: data({
                enabled: hygiene !== undefined,
                registered:
                  machineId.length === 0
                    ? undefined
                    : isSprayerMachineRegistered(state, machineId),
                machines: (hygiene?.machines ?? []).map((machine) => ({
                  machineId: machine.machineId,
                  residueProductId: machine.residueProductId ?? null,
                  lastCleanoutDay: machine.lastCleanoutDay ?? null,
                })),
                rinsateRecords: hygiene?.rinsate.length ?? 0,
                pollinatorNotices: hygiene?.notices.length ?? 0,
                notices: (hygiene?.notices ?? []).map((notice) => {
                  const validUntilOrdinal =
                    notice.yearIndex * 365 +
                    notice.day +
                    POLLINATOR_NOTICE_VALID_DAYS;
                  return {
                    id: notice.id,
                    fieldId: notice.fieldId,
                    apiaryId: notice.apiaryId,
                    yearIndex: notice.yearIndex,
                    day: notice.day,
                    validUntilYearIndex: Math.floor(
                      (validUntilOrdinal - 1) / 365,
                    ),
                    validUntilDay: ((validUntilOrdinal - 1) % 365) + 1,
                    ...(notice.sprayOrderId === undefined
                      ? {}
                      : { sprayOrderId: notice.sprayOrderId }),
                  };
                }),
                contaminationByField: Object.fromEntries(
                  Object.keys(hygiene?.contaminationByField ?? {}).map(
                    (fieldId) => [fieldId, contaminationFactor(state, fieldId)],
                  ),
                ),
                contaminationByMachine: Object.fromEntries(
                  Object.keys(hygiene?.contaminationByMachine ?? {}).map(
                    (registeredId) => [
                      registeredId,
                      Object.fromEntries(
                        Object.keys(
                          hygiene?.contaminationByMachine?.[registeredId] ?? {},
                        ).map((fieldId) => [
                          fieldId,
                          contaminationFactor(state, fieldId, registeredId),
                        ]),
                      ),
                    ],
                  ),
                ),
                storage: (hygiene?.storage ?? []).map((item) => ({
                  productId: item.productId,
                  lotId: item.lotId,
                  quantityL: item.quantityL,
                  expiryYearIndex: item.expiryYearIndex,
                  expiryDay: item.expiryDay,
                  efficacy: storageEfficacyFactor(
                    state,
                    item.productId,
                    state.clock,
                  ),
                })),
                boomSpills: (hygiene?.boomSpills ?? []).map((spill) => ({
                  id: spill.id,
                  machineId: spill.machineId,
                  fieldId: spill.fieldId,
                  yearIndex: spill.yearIndex,
                  day: spill.day,
                  contained: spill.contained,
                })),
              }),
            };
          }
          default:
            return { state, code: 'VALIDATION_ERROR', data: { action } };
        }
      },
    },
  },
];
