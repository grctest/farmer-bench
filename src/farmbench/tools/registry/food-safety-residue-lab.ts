/** Agent-invocable food-safety residue-lab service (test, cancel, clear). */

import { recordViolation } from '../../engine/compliance.ts';
import {
  clearApiaryResidueViolation,
  matchingWithdrawalActive,
  RESIDUE_TEST_FEE_CENTS,
  type ResidueLotTestOutcome,
  type ResidueTestResult,
  residueTestOutcome,
  residueTestRequired,
  traceabilityComplete,
  withPersistedResidueResults,
} from '../../engine/food-safety.ts';
import { accountBalanceCents, postLedgerEntry } from '../../engine/ledger.ts';
import type { FarmState } from '../../engine/state/types.ts';
import {
  asRecord,
  type OrderedToolDefinition,
  stringArg,
} from '../registry-types.ts';

/** Keys a caller must not be able to self-certify on a lab screen. */
const FORBIDDEN_RESULT_ARGS = [
  'passed',
  'result',
  'outcome',
  'feeCents',
  'fineCents',
] as const;

/** Reports caller-supplied result arguments that the handler never trusts. */
function ignoredResultArgs(input: Record<string, unknown>): string[] {
  return FORBIDDEN_RESULT_ARGS.filter((key) => input[key] !== undefined);
}

/** Source-herd ids carried by a lot's own lineage, for processed goods. */
function sourceHerdIdsOf(
  lot: FarmState['inventory'][number],
): readonly string[] {
  const originHerdId = lot.origin?.herdId;
  return [originHerdId, lot.sourceHerdId].filter(
    (id): id is string => typeof id === 'string' && id.length > 0,
  );
}

/**
 * Buys one state-derived residue screen for an existing lot. The fee is the
 * rule-owned constant; withdrawal, seed and lineage all come from state, never
 * from caller arguments. Purpose: make the advertised lab service invocable.
 */
const runResidueTest: OrderedToolDefinition = {
  order: 63.71,
  tool: {
    name: 'run_residue_test',
    domain: 'observe',
    action: 'run_residue_test',
    phase: 'M/A/E',
    description:
      'Buy one residue-lab screen (antibiotic-screen or foreign-matter) for a lot. Fee is rule-derived and charged once; withdrawal, seed and lineage come from persisted state. Replaying the same lot returns the persisted result without a second charge.',
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        lotId: { type: 'string', minLength: 1 },
        productId: { type: 'string' },
        testKind: {
          type: 'string',
          enum: ['antibiotic-screen', 'foreign-matter'],
        },
        sampleId: { type: 'string' },
      },
      required: ['lotId', 'testKind'],
    },
    invoke: (state, args, context) => {
      const input = asRecord(args);
      const lotId = stringArg(input, 'lotId');
      const testKind = stringArg(input, 'testKind');
      if (
        lotId === '' ||
        (testKind !== 'antibiotic-screen' && testKind !== 'foreign-matter')
      ) {
        return {
          state,
          code: 'VALIDATION_ERROR',
          data: { field: lotId === '' ? 'lotId' : 'testKind' },
        };
      }
      const lot = state.inventory.find((candidate) => candidate.id === lotId);
      if (lot === undefined) {
        return { state, code: 'UNKNOWN_LOT', data: { lotId } };
      }
      const productId = stringArg(input, 'productId') || lot.productId;
      if (!residueTestRequired(productId)) {
        return {
          state,
          code: 'VALIDATION_ERROR',
          data: { productId, reason: 'product is not residue-tested' },
        };
      }
      const sampleId = stringArg(input, 'sampleId') || `${testKind}:${lotId}`;
      const ignoredArgs = ignoredResultArgs(input);
      const withdrawalActive = matchingWithdrawalActive(
        state.livestock,
        productId,
        state.clock.ticks,
        sourceHerdIdsOf(lot),
      );
      const persisted = (lot as { residueTestResult?: ResidueTestResult })
        .residueTestResult;
      if (persisted?.tested === true) {
        return {
          state,
          code: 'OK',
          data: {
            lotId,
            productId,
            testKind,
            sampleId,
            result: persisted,
            alreadyTested: true,
            feeCents: 0,
            feePosted: false,
            ...(ignoredArgs.length === 0 ? {} : { ignoredArgs }),
          },
        };
      }
      const result = residueTestOutcome({
        seed: typeof context?.seed === 'string' ? context.seed : 'farmbench',
        productId,
        lotId,
        clock: state.clock,
        withdrawalActive,
        traceable: traceabilityComplete(lot),
      });
      const outcome: ResidueLotTestOutcome = {
        tested: true,
        passed: result.passed,
        testedLotIds: [lotId],
        failedLotIds: result.passed ? [] : [lotId],
        reason: result.reason,
        fineCents: result.fineCents,
        results: [{ lotId, result }],
      };
      const feeCents = RESIDUE_TEST_FEE_CENTS;
      const persistedState = withPersistedResidueResults(state, outcome);
      const feeLedger = postLedgerEntry(
        persistedState.ledger,
        persistedState.clock,
        `Residue lab screen: ${productId} (${testKind})`,
        [
          {
            accountId: 'professional_fees',
            direction: 'debit',
            amountCents: feeCents,
          },
          { accountId: 'cash', direction: 'credit', amountCents: feeCents },
        ],
      );
      const feeState: FarmState = {
        ...persistedState,
        ledger: feeLedger,
        finance: {
          ...persistedState.finance,
          cashCents: accountBalanceCents(feeLedger, 'cash'),
        },
      };
      const rawFineCents = result.fineCents;
      const fineCents = Number.isSafeInteger(rawFineCents)
        ? Math.max(0, rawFineCents)
        : 0;
      const fineKey = `${productId}:${lotId}:${feeState.clock.yearIndex}`;
      const prior = feeState.extendedSystems?.marketSalePaths;
      const shouldFine = fineCents > 0;
      const alreadyFined = prior?.residueFinePosted?.[fineKey] === true;
      const violationState =
        alreadyFined || !shouldFine
          ? feeState
          : recordViolation(feeState, { kind: 'residue_test' });
      const fineLedger =
        !alreadyFined &&
        shouldFine &&
        violationState.finance.cashCents >= fineCents
          ? postLedgerEntry(
              violationState.ledger,
              violationState.clock,
              `Residue test fine: ${productId}`,
              [
                {
                  accountId: 'fines',
                  direction: 'debit',
                  amountCents: fineCents,
                },
                {
                  accountId: 'cash',
                  direction: 'credit',
                  amountCents: fineCents,
                },
              ],
            )
          : null;
      const next: FarmState = {
        ...violationState,
        ledger: fineLedger ?? violationState.ledger,
        finance: {
          ...violationState.finance,
          cashCents:
            fineLedger === null
              ? violationState.finance.cashCents
              : accountBalanceCents(fineLedger, 'cash'),
        },
        ...(fineLedger === null
          ? {}
          : {
              extendedSystems: {
                ...violationState.extendedSystems,
                marketSalePaths: {
                  contracts: prior?.contracts ?? 0,
                  ...prior,
                  residueFinePosted: {
                    ...(prior?.residueFinePosted ?? {}),
                    [fineKey]: true as const,
                  },
                },
              },
            }),
      };
      return {
        state: next,
        code: 'OK',
        data: {
          lotId,
          productId,
          testKind,
          sampleId,
          result,
          alreadyTested: false,
          feeCents,
          feePosted: true,
          fineCents,
          finePosted: fineLedger !== null,
          fineKey,
          enablingTool: 'get_residue_status',
          outcome,
          ...(ignoredArgs.length === 0 ? {} : { ignoredArgs }),
        },
      };
    },
  },
};

/**
 * Non-destructive cancellation of a pending lab screen. A completed result is
 * never erased: the only codes are UNKNOWN_LOT and ALREADY_TESTED.
 */
const cancelResidueTest: OrderedToolDefinition = {
  order: 63.72,
  tool: {
    name: 'cancel_residue_test',
    domain: 'observe',
    action: 'cancel_residue_test',
    phase: 'M/A/E',
    description:
      'Cancel a residue-lab request without destroying any recorded result. An unknown lot returns UNKNOWN_LOT; a lot with a persisted screen returns ALREADY_TESTED and the unchanged result.',
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        lotId: { type: 'string', minLength: 1 },
        sampleId: { type: 'string' },
      },
      required: ['lotId'],
    },
    invoke: (state, args) => {
      const input = asRecord(args);
      const lotId = stringArg(input, 'lotId');
      const lot = state.inventory.find((candidate) => candidate.id === lotId);
      if (lotId === '' || lot === undefined) {
        return { state, code: 'UNKNOWN_LOT', data: { lotId } };
      }
      const result = (lot as { residueTestResult?: ResidueTestResult })
        .residueTestResult;
      if (result === undefined || result.tested !== true) {
        return { state, code: 'UNKNOWN_LOT', data: { lotId } };
      }
      return {
        state,
        code: 'ALREADY_TESTED',
        data: {
          lotId,
          sampleId: stringArg(input, 'sampleId'),
          result,
          reason: 'completed residue screens are kept; nothing was cancelled',
        },
      };
    },
  },
};

/**
 * Recovery path for a forced-treatment honey residue block. Clears the colony
 * flag only after disposal or a verified re-sample, leaving withdrawal holds
 * untouched.
 */
const clearHoneyResidue: OrderedToolDefinition = {
  order: 63.73,
  tool: {
    name: 'clear_honey_residue',
    domain: 'apiary',
    action: 'clear_honey_residue',
    phase: 'M/A/E',
    description:
      'Clear an unresolved honey chemical-residue violation by disposing of contaminated honey or passing a verified re-sample (verified:true). A clean colony or an active withdrawal cannot be cleared this way.',
    inputSchema: {
      type: 'object',
      additionalProperties: false,
      properties: {
        colonyId: { type: 'string', minLength: 1 },
        verified: { type: 'boolean' },
      },
      required: ['colonyId'],
    },
    invoke: (state, args) => {
      const input = asRecord(args);
      const colonyId = stringArg(input, 'colonyId');
      if (colonyId === '') {
        return { state, code: 'VALIDATION_ERROR', data: { field: 'colonyId' } };
      }
      const cleared = clearApiaryResidueViolation(
        state,
        colonyId,
        input['verified'] === true,
      );
      if (!cleared.cleared) {
        return {
          state,
          code: 'VALIDATION_ERROR',
          data: {
            colonyId,
            reason:
              'no unresolved violation, or clearance requires disposal and a verified re-sample',
          },
        };
      }
      return {
        state: cleared.state,
        code: 'OK',
        data: {
          colonyId,
          cleared: true,
          chemicalResidueViolation: false,
          enablingTool: 'honeyTradeBlocked',
        },
      };
    },
  },
};

/** Residue-lab tool entries wired once into the canonical tool registry. */
// @lat: [[entity-readiness-implementation#Contractor service contract fixes]]
export const foodSafetyResidueLabToolEntries: readonly OrderedToolDefinition[] =
  [runResidueTest, cancelResidueTest, clearHoneyResidue];
