/** Agent tools for husbandry duties and animal life-and-death decisions. */
import {
  CARE_TASK_SPECS,
  careStatus,
  isCareTask,
  recordCareTask,
} from '../../engine/care.ts';
import { findNeighbour } from '../../engine/community.ts';
import { accountBalanceCents, post } from '../../engine/ledger.ts';
import { vaccinateHerd } from '../../engine/livestock-disease.ts';
import { appendHerdMovement } from '../../engine/livestock-movements.ts';
import {
  farmWelfare,
  herdWelfare,
  recordWelfareViolation,
  transportWelfare,
} from '../../engine/livestock-welfare.ts';
import { adjustReputation, COUNTERPARTY } from '../../engine/reputation.ts';
import type { FarmState } from '../../engine/state/types.ts';
import {
  asRecord,
  numberArg,
  type OrderedToolDefinition,
  stringArg,
  stringArgAny,
} from '../registry-types.ts';

const CARE_EXPENSE_ACCOUNT: Readonly<Record<string, string>> = {
  feed: 'feed',
  water: 'utilities',
  bedding: 'bedding',
  clean: 'repairs',
  vaccinate: 'veterinary',
  deworm: 'veterinary',
  foot_trim: 'veterinary',
  shear: 'professional_fees',
  inspect: 'professional_fees',
  vet: 'veterinary',
  dispose: 'losses',
};

function payCost(
  state: FarmState,
  memo: string,
  amountCents: number,
  accountId: string,
): FarmState {
  if (amountCents <= 0) return state;
  const ledger = post(state.ledger, state.clock, memo, [
    { accountId, direction: 'debit', amountCents },
    { accountId: 'cash', direction: 'credit', amountCents },
  ]);
  return {
    ...state,
    ledger,
    finance: {
      ...state.finance,
      cashCents: accountBalanceCents(ledger, 'cash'),
    },
  };
}

function removeHead(
  state: FarmState,
  herdId: string,
  headCount: number,
): { state: FarmState; herdValueCents: number } {
  const index = state.livestock.findIndex((herd) => herd.id === herdId);
  const herd = state.livestock[index];
  if (index < 0 || herd === undefined) {
    return { state, herdValueCents: 0 };
  }
  const unitValue = Math.round(herd.valueCents / Math.max(1, herd.head));
  const herdValueCents = Math.min(herd.valueCents, unitValue * headCount);
  const remaining = herd.head - headCount;
  const livestock =
    remaining <= 0
      ? state.livestock.filter((_, position) => position !== index)
      : state.livestock.map((candidate, position) =>
          position === index
            ? {
                ...herd,
                head: remaining,
                valueCents: Math.max(0, herd.valueCents - herdValueCents),
                productUnits: Math.floor(
                  ((herd.productUnits ?? 0) * remaining) /
                    Math.max(1, herd.head),
                ),
              }
            : candidate,
        );
  return { state: { ...state, livestock }, herdValueCents };
}

function recordSale(state: FarmState, amountCents: number, memo: string) {
  if (amountCents <= 0) return state;
  const ledger = post(state.ledger, state.clock, memo, [
    { accountId: 'cash', direction: 'debit', amountCents },
    { accountId: 'livestock_sales', direction: 'credit', amountCents },
  ]);
  return {
    ...state,
    ledger,
    finance: {
      ...state.finance,
      cashCents: accountBalanceCents(ledger, 'cash'),
    },
  };
}

function recordHerdMovementInState(
  state: FarmState,
  herdId: string,
  movement: {
    readonly kind: 'sale' | 'death' | 'transfer';
    readonly head: number;
    readonly note: string;
  },
): FarmState {
  return {
    ...state,
    livestock: state.livestock.map((candidate) =>
      candidate.id === herdId
        ? appendHerdMovement(candidate, {
            kind: movement.kind,
            head: movement.head,
            yearIndex: state.clock.yearIndex,
            day: state.clock.day,
            premisesId: candidate.premisesId ?? `PREM-${candidate.id}`,
            note: movement.note,
          })
        : candidate,
    ),
  };
}

export const animalCareToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 90,
    tool: {
      name: 'husbandry_task',
      domain: 'livestock',
      action: 'husbandry',
      phase: 'M/A/E',
      prerequisite: 'livestock',
      description:
        'Perform a recorded duty of care: feed, water, bedding, clean, vaccinate, deworm, foot_trim, shear, inspect, vet or dispose. Records the ledger, applies its health effect and pays its published cost.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const herdId = stringArgAny(input, 'herdId', 'herd_id');
        const herd = state.livestock.find(
          (candidate) => candidate.id === herdId,
        );
        if (herd === undefined) {
          return { state, code: 'UNKNOWN_HERD', data: { herdId } };
        }
        const rawTask =
          stringArg(input, 'task') ||
          stringArg(input, 'action') ||
          stringArg(input, 'type') ||
          'inspect';
        if (!isCareTask(rawTask)) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { task: rawTask },
          };
        }
        const spec = CARE_TASK_SPECS[rawTask];
        if (state.finance.cashCents < spec.costCents) {
          return {
            state,
            code: 'INSUFFICIENT_FUNDS',
            data: { requiredCents: spec.costCents },
          };
        }
        const paid = payCost(
          state,
          `${spec.label}: ${herdId}`,
          spec.costCents,
          CARE_EXPENSE_ACCOUNT[rawTask] ?? 'professional_fees',
        );
        let next = recordCareTask(paid, herdId, rawTask, state.clock);
        let vaccinatedPathogen: string | undefined;
        if (rawTask === 'vaccinate') {
          vaccinatedPathogen = stringArg(input, 'pathogen') || 'respiratory';
          next = {
            ...next,
            livestock: next.livestock.map((candidate) =>
              candidate.id === herdId
                ? vaccinateHerd(
                    candidate,
                    vaccinatedPathogen ?? 'respiratory',
                    state.clock,
                  )
                : candidate,
            ),
          };
        }
        return {
          state: next,
          code: 'OK',
          data: {
            herdId,
            task: rawTask,
            label: spec.label,
            hours: spec.hours,
            costCents: spec.costCents,
            healthDelta: spec.healthDelta,
            ...(vaccinatedPathogen === undefined ? {} : { vaccinatedPathogen }),
            care: careStatus(
              next.livestock.find((candidate) => candidate.id === herdId) ??
                herd,
              state.clock,
            ),
          },
        };
      },
    },
  },
  {
    order: 91,
    tool: {
      name: 'get_welfare_report',
      domain: 'livestock',
      action: 'get_welfare',
      phase: '*',
      description:
        'Return the derived welfare index per herd and for the whole farm, including buyer-standard status and premium multiplier. Welfare is derived, never stored.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const herdId = stringArgAny(input, 'herdId', 'herd_id');
        if (herdId.length > 0) {
          const herd = state.livestock.find(
            (candidate) => candidate.id === herdId,
          );
          if (herd === undefined) {
            return { state, code: 'UNKNOWN_HERD', data: { herdId } };
          }
          return {
            state,
            code: 'OK',
            data: herdWelfare(state, herd),
          };
        }
        return { state, code: 'OK', data: farmWelfare(state) };
      },
    },
  },
  {
    order: 92,
    tool: {
      name: 'cull_livestock',
      domain: 'livestock',
      action: 'cull',
      phase: 'M/A/E',
      prerequisite: 'livestock',
      description:
        'Economic cull of a number of head at the published cull value; records the sale and removes the animals. Distinct from welfare euthanasia and rehoming.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const herdId = stringArgAny(input, 'herdId', 'herd_id');
        const herd = state.livestock.find(
          (candidate) => candidate.id === herdId,
        );
        if (herd === undefined) {
          return { state, code: 'UNKNOWN_HERD', data: { herdId } };
        }
        const headCount = numberArg(
          input,
          'headCount',
          numberArg(input, 'head_count', numberArg(input, 'count', 1)),
        );
        if (!Number.isSafeInteger(headCount) || headCount <= 0) {
          return { state, code: 'VALIDATION_ERROR', data: { headCount } };
        }
        if (headCount > herd.head) {
          return {
            state,
            code: 'INSUFFICIENT_INVENTORY',
            data: { herdId, headCount, available: herd.head },
          };
        }
        const transportConditionValue =
          stringArg(input, 'transport') ||
          stringArg(input, 'transportCondition') ||
          'standard';
        if (
          transportConditionValue !== 'standard' &&
          transportConditionValue !== 'careful' &&
          transportConditionValue !== 'poor'
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              transportCondition: transportConditionValue,
              allowed: ['careful', 'standard', 'poor'],
            },
          };
        }
        const transportHours = numberArg(
          input,
          'transportHours',
          numberArg(input, 'hours', 4),
        );
        if (!Number.isFinite(transportHours) || transportHours < 0) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { transportHours },
          };
        }
        const transport = transportWelfare({
          condition: transportConditionValue,
          hours: transportHours,
          head: headCount,
          welfareScore: herdWelfare(state, herd).score,
        });
        const removed = removeHead(state, herdId, headCount);
        const payoutCents = Math.round(
          removed.herdValueCents * 0.65 * transport.payoutMultiplier,
        );
        const movementState = recordHerdMovementInState(removed.state, herdId, {
          kind: 'sale',
          head: headCount,
          note: 'economic cull',
        });
        const preSaleState = transport.violation
          ? recordWelfareViolation(movementState, herdId)
          : movementState;
        const sold = recordSale(
          preSaleState,
          payoutCents,
          `Cull ${herdId} x${headCount}`,
        );
        return {
          state: sold,
          code: 'OK',
          data: {
            herdId,
            headCount,
            payoutCents,
            remainingHead: Math.max(0, herd.head - headCount),
            reason: stringArg(input, 'reason') || 'economic cull',
            transportCondition: transport.condition,
            transportHours: transport.hours,
            transportScore: transport.transportScore,
            transportShrinkPct: transport.shrinkPct,
            transportMortalityHead: transport.mortalityHead,
            welfareDelta: transport.welfareDelta,
            welfareViolation: transport.violation,
          },
        };
      },
    },
  },
  {
    order: 93,
    tool: {
      name: 'euthanize_livestock',
      domain: 'livestock',
      action: 'euthanize',
      phase: 'M/A/E',
      prerequisite: 'livestock',
      description:
        'Welfare euthanasia signed by a vet: pays the vet fee and disposal cost, removes the animals and records the disposal duty. Never a free kill.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const herdId = stringArgAny(input, 'herdId', 'herd_id');
        const herd = state.livestock.find(
          (candidate) => candidate.id === herdId,
        );
        if (herd === undefined) {
          return { state, code: 'UNKNOWN_HERD', data: { herdId } };
        }
        const headCount = numberArg(
          input,
          'headCount',
          numberArg(input, 'head_count', numberArg(input, 'count', 1)),
        );
        if (!Number.isSafeInteger(headCount) || headCount <= 0) {
          return { state, code: 'VALIDATION_ERROR', data: { headCount } };
        }
        if (headCount > herd.head) {
          return {
            state,
            code: 'INSUFFICIENT_INVENTORY',
            data: { herdId, headCount, available: herd.head },
          };
        }
        const reason = stringArg(input, 'reason');
        if (reason.length === 0) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { reason: 'euthanasia requires a recorded reason' },
          };
        }
        const vetFeeCents = 15_000;
        const disposalCents = 2_500 * headCount;
        const costCents = vetFeeCents + disposalCents;
        if (state.finance.cashCents < costCents) {
          return {
            state,
            code: 'INSUFFICIENT_FUNDS',
            data: { requiredCents: costCents },
          };
        }
        const paid = payCost(
          state,
          `Euthanize ${herdId} x${headCount}`,
          costCents,
          'veterinary',
        );
        const removed = removeHead(paid, herdId, headCount);
        const next = recordCareTask(
          recordHerdMovementInState(removed.state, herdId, {
            kind: 'death',
            head: headCount,
            note: `euthanasia: ${reason}`,
          }),
          herdId,
          'dispose',
          state.clock,
        );
        return {
          state: next,
          code: 'OK',
          data: {
            herdId,
            headCount,
            reason,
            vetFeeCents,
            disposalCents,
            costCents,
          },
        };
      },
    },
  },
  {
    order: 94,
    tool: {
      name: 'rehome_livestock',
      domain: 'livestock',
      action: 'rehome',
      phase: 'M/A/E',
      prerequisite: 'livestock',
      description:
        'Rehome animals to a sanctuary or neighbour for a small fee. Improves community standing and leaves no carcass. This is the plant-only exit from the starter flock.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const herdId = stringArgAny(input, 'herdId', 'herd_id');
        const herd = state.livestock.find(
          (candidate) => candidate.id === herdId,
        );
        if (herd === undefined) {
          return { state, code: 'UNKNOWN_HERD', data: { herdId } };
        }
        const headCount = numberArg(
          input,
          'headCount',
          numberArg(input, 'head_count', numberArg(input, 'count', herd.head)),
        );
        if (!Number.isSafeInteger(headCount) || headCount <= 0) {
          return { state, code: 'VALIDATION_ERROR', data: { headCount } };
        }
        if (headCount > herd.head) {
          return {
            state,
            code: 'INSUFFICIENT_INVENTORY',
            data: { herdId, headCount, available: herd.head },
          };
        }
        const recipientId = stringArgAny(
          input,
          'neighbourId',
          'neighbour_id',
          'recipient',
        );
        const recipient =
          recipientId.length > 0
            ? findNeighbour(state, recipientId)
            : undefined;
        const feeCents = numberArg(
          input,
          'feeCents',
          numberArg(input, 'fee_cents', 500 * headCount),
        );
        if (!Number.isSafeInteger(feeCents) || feeCents < 0) {
          return { state, code: 'VALIDATION_ERROR', data: { feeCents } };
        }
        if (state.finance.cashCents < feeCents) {
          return {
            state,
            code: 'INSUFFICIENT_FUNDS',
            data: { requiredCents: feeCents },
          };
        }
        const paid = payCost(
          state,
          `Rehome ${herdId} x${headCount}`,
          feeCents,
          'professional_fees',
        );
        const removed = removeHead(paid, herdId, headCount);
        let next: FarmState = recordHerdMovementInState(removed.state, herdId, {
          kind: 'transfer',
          head: headCount,
          note: 'rehomed',
        });
        next = recipient
          ? {
              ...next,
              neighbours: (next.neighbours ?? []).map((neighbour) =>
                neighbour.id === recipient.id
                  ? {
                      ...neighbour,
                      standing: Math.min(100, neighbour.standing + 5),
                      lastInteractionYearIndex: state.clock.yearIndex,
                      lastInteractionDay: state.clock.day,
                    }
                  : neighbour,
              ),
            }
          : next;
        next = adjustReputation(
          next,
          COUNTERPARTY.processor,
          2,
          `animals rehomed: ${herdId}`,
          state.clock,
        );
        return {
          state: next,
          code: 'OK',
          data: {
            herdId,
            headCount,
            feeCents,
            recipientId: recipient?.id ?? null,
            remainingHead: Math.max(0, herd.head - headCount),
          },
        };
      },
    },
  },
];
