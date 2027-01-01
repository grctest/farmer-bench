/** Agent-invocable food-safety residue-lab service (test, cancel, clear). */

import { recordPaidViolation } from '../../engine/compliance.ts';
import {
  clearApiaryResidueViolation,
  honeyLotColonyId,
  lotGradeHoldQuarantineBlock,
  lotSourceHerdIds,
  lotWithdrawalProbe,
  matchingWithdrawalActive,
  RESIDUE_TEST_FEE_CENTS,
  type ResidueLotTestOutcome,
  type ResidueTestKind,
  type ResidueTestResult,
  residueTestOutcome,
  residueTestRequired,
  traceabilityComplete,
  withPersistedResidueResults,
  withResidueRetestResult,
} from '../../engine/food-safety.ts';
import {
  accountBalanceCents,
  hasLedgerOnceKey,
  payOrAccrue,
  postLedgerEntry,
  postOnceKeyedLedgerEntry,
} from '../../engine/ledger.ts';
import { lienSaleStatusForLot } from '../../engine/lender.ts';
import { saleGateForHerd } from '../../engine/livestock-cohorts.ts';
import { livestockSaleEnablingTool } from '../../engine/livestock-sale-gate.ts';
import type { FarmState } from '../../engine/state/types.ts';
import {
  asRecord,
  type OrderedToolDefinition,
  stringArg,
} from '../registry-types.ts';

// @lat: [[scheduler#Work scheduling#Contractor service contracts]]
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

/**
 * Shared quarantine refusal for a lab screen, or null when clear.
 * Reads the herd sale gate for a persisted quarantine and the shared lot
 * grade/hold/quarantine gate; no caller argument decides any of it. An active
 * treatment withdrawal does NOT refuse the screen: the lab is how an agent
 * discovers residue while a treated herd's product is still inside its
 * withdrawal window, and `residueTestOutcome` prices that withdrawal risk.
 */
function residueLabGate(
  state: FarmState,
  lot: FarmState['inventory'][number],
  ignoredArgs: readonly string[],
): { readonly code: string; readonly data: Record<string, unknown> } | null {
  const echoed = ignoredArgs.length === 0 ? {} : { ignoredArgs };
  const sourceHerdIds = lotSourceHerdIds(lot, state.inventory);
  const ordinal = state.clock.yearIndex * 365 + state.clock.day;
  for (const herd of state.livestock) {
    if (!sourceHerdIds.includes(herd.id)) continue;
    const gate = saleGateForHerd(
      herd,
      herd.treatments ?? [],
      state.clock.ticks,
    );
    if (gate.code === 'QUARANTINE_BLOCK') {
      return {
        code: 'QUARANTINE_BLOCK',
        data: {
          lotId: lot.id,
          productId: lot.productId,
          herdId: herd.id,
          enablingTool: livestockSaleEnablingTool('QUARANTINE_BLOCK'),
          daysRemaining: 0,
          feeCents: 0,
          feePosted: false,
          ...echoed,
        },
      };
    }
    const quarantineUntilDay = herd.quarantineUntilDay;
    if (
      Number.isSafeInteger(quarantineUntilDay) &&
      (quarantineUntilDay as number) > ordinal
    ) {
      return {
        code: 'QUARANTINE_BLOCK',
        data: {
          lotId: lot.id,
          productId: lot.productId,
          herdId: herd.id,
          enablingTool: livestockSaleEnablingTool('QUARANTINE_BLOCK'),
          daysRemaining: (quarantineUntilDay as number) - ordinal,
          feeCents: 0,
          feePosted: false,
          ...echoed,
        },
      };
    }
  }
  const lotBlock = lotGradeHoldQuarantineBlock(lot, state.clock);
  if (lotBlock !== null) {
    return {
      code: lotBlock.code,
      data: {
        lotId: lot.id,
        productId: lot.productId,
        enablingTool: lotBlock.enablingTool,
        daysRemaining: 0,
        feeCents: 0,
        feePosted: false,
        ...echoed,
      },
    };
  }
  return null;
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
      'Buy one residue-lab screen (antibiotic-screen or foreign-matter) for a lot. Fee is rule-derived and charged once; withdrawal, seed and lineage come from persisted state. Replaying the same lot returns the persisted result without a second charge; a failed lot may be re-screened once with retest:true.',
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
        retest: { type: 'boolean' },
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
      const productId = lot.productId;
      if (!residueTestRequired(productId)) {
        return {
          state,
          code: 'VALIDATION_ERROR',
          data: { productId, reason: 'product is not residue-tested' },
        };
      }
      const requestedProductId = stringArg(input, 'productId');
      const ignoredArgs = [
        ...ignoredResultArgs(input),
        ...(requestedProductId !== '' && requestedProductId !== productId
          ? ['productId']
          : []),
      ];
      const gate = residueLabGate(state, lot, ignoredArgs);
      if (gate !== null) {
        return { state, code: gate.code, data: gate.data };
      }
      const sampleId = stringArg(input, 'sampleId') || `${testKind}:${lotId}`;
      const persisted = (lot as { residueTestResult?: ResidueTestResult })
        .residueTestResult;
      const retestCount =
        (lot as { residueTestRetests?: number }).residueTestRetests ?? 0;
      // H-01 decision: a persisted failure may be re-screened once after the
      // withdrawal clears (the gate above blocks while it is active). A second
      // failure leaves disposal as the only lawful exit. Only an explicit
      // `retest:true` consumes the retest budget; a plain replay returns the
      // persisted result free of charge.
      const retestRequested = input['retest'] === true;
      const retestEligible =
        persisted?.tested === true &&
        persisted.passed === false &&
        retestCount < 1;
      const retest = retestRequested && retestEligible;
      if (persisted?.tested === true && !retest) {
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
            reTestExhausted: persisted.passed === false && retestCount >= 1,
            retestAvailable: retestEligible,
            feeCents: 0,
            feePosted: false,
            ...(ignoredArgs.length === 0 ? {} : { ignoredArgs }),
          },
        };
      }
      // Withdrawal truth comes from the persisted herd treatment clock, the
      // same per-lot probe the sale gate reads. A treated herd's product can
      // therefore actually fail a paid lab screen instead of the screen
      // hardcoding a zero-risk result.
      const withdrawalProbe = lotWithdrawalProbe(
        state.livestock,
        lot,
        state.clock.ticks,
        state.inventory,
      );
      const aggregateWithdrawal = matchingWithdrawalActive(
        state.livestock,
        productId,
        state.clock.ticks,
      );
      const withdrawalActive = withdrawalProbe.lineageComplete
        ? withdrawalProbe.withdrawalActive
        : aggregateWithdrawal;
      const result = residueTestOutcome({
        seed: typeof context?.seed === 'string' ? context.seed : 'farmbench',
        productId,
        lotId,
        clock: state.clock,
        withdrawalActive,
        traceable: traceabilityComplete(lot),
        testKind: testKind as ResidueTestKind,
        ...(retest ? { retestAttempt: retestCount + 1 } : {}),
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
      const persistedState = retest
        ? withResidueRetestResult(state, lotId, result)
        : withPersistedResidueResults(state, outcome);
      const feeOnceKey = `residue-fee:${productId}:${lotId}:${testKind}:${retest ? retestCount + 1 : 0}`;
      const feePost = postOnceKeyedLedgerEntry(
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
        feeOnceKey,
      );
      const feeLedger = feePost.ledger;
      const feePosted = feePost.posted;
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
      const fineOnceKey = `settlement:residue-fine:${fineKey}`;
      const prior = feeState.extendedSystems?.marketSalePaths;
      const shouldFine = fineCents > 0;
      const alreadyFined =
        prior?.residueFinePosted?.[fineKey] === true ||
        hasLedgerOnceKey(feeState.ledger, fineOnceKey);
      const fineOpens = !alreadyFined && shouldFine;
      const violationState = fineOpens
        ? recordPaidViolation(feeState, { kind: 'residue_test' }, fineCents)
        : feeState;
      const cashBeforeFine = Math.max(
        0,
        accountBalanceCents(violationState.ledger, 'cash'),
      );
      const fineLedger = fineOpens
        ? payOrAccrue(
            violationState.ledger,
            violationState.clock,
            `Residue test fine: ${productId}`,
            'fines',
            fineCents,
            { onceKey: fineOnceKey },
          )
        : violationState.ledger;
      const fineDeferredCents = fineOpens
        ? Math.max(0, fineCents - cashBeforeFine)
        : 0;
      const finePosted = fineOpens;
      const next: FarmState = {
        ...violationState,
        ledger: fineLedger,
        finance: {
          ...violationState.finance,
          cashCents: accountBalanceCents(fineLedger, 'cash'),
        },
        ...(fineOpens
          ? {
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
            }
          : {}),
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
          reTest: retest,
          withdrawalActive,
          feeCents,
          feePosted,
          fineCents,
          finePosted,
          fineDeferredCents,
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
 * Non-destructive cancellation of a pending lab screen. The lab is
 * synchronous, so a lot with no persisted screen has nothing queued and
 * returns OK; a completed result is never erased (ALREADY_TESTED).
 */
const cancelResidueTest: OrderedToolDefinition = {
  order: 63.72,
  tool: {
    name: 'cancel_residue_test',
    domain: 'observe',
    action: 'cancel_residue_test',
    phase: 'M/A/E',
    description:
      'Cancel a residue-lab request without destroying any recorded result. An unknown lot returns UNKNOWN_LOT; a lot with no queued screen returns OK (nothing pending); a lot with a persisted screen returns ALREADY_TESTED and the unchanged result.',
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
        return {
          state,
          code: 'OK',
          data: {
            lotId,
            sampleId: stringArg(input, 'sampleId'),
            cancelled: false,
            pendingScreen: false,
            reason:
              'the residue lab is synchronous; no pending screen was queued',
          },
        };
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
      'Clear an unresolved honey chemical-residue violation. Clearance is state-derived: dispose of the colony honey (manage_bees action:harvest or dispose_residue_failed_lot), pass a dated residue_test chain-audit row, or pass a same-colony lot residue re-sample. A verified:true caller flag is only echoed, and an active withdrawal cannot be cleared this way.',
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
      // The engine decides from persisted state (disposed honey, the colony's
      // own re-sample or a dated audit row), so a caller `verified` flag is not
      // authority - but it must be echoed, never silently dropped.
      const ignoredArgs =
        input['verified'] === undefined ? {} : { ignoredArgs: ['verified'] };
      if (!cleared.cleared) {
        return {
          state,
          code: 'VALIDATION_ERROR',
          data: {
            colonyId,
            reason:
              'no unresolved violation, or clearance requires disposal and a verified re-sample',
            ...ignoredArgs,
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
          enablingTool: 'sell_product',
          ...ignoredArgs,
        },
      };
    },
  },
};

const disposeResidueFailedLot: OrderedToolDefinition = {
  order: 63.74,
  tool: {
    name: 'dispose_residue_failed_lot',
    domain: 'markets',
    action: 'dispose_residue_failed_lot',
    phase: 'M/A/E',
    description:
      'Destroy one inventory lot whose persisted residue screen failed, writing its book value off to losses and removing it from inventory. A passed or untested lot, or a pledged lot, is refused.',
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
      const lotId = stringArg(input, 'lotId') || stringArg(input, 'lot_id');
      if (lotId === '') {
        return { state, code: 'VALIDATION_ERROR', data: { field: 'lotId' } };
      }
      const lot = state.inventory.find((candidate) => candidate.id === lotId);
      if (lot === undefined) {
        return { state, code: 'UNKNOWN_LOT', data: { lotId } };
      }
      const result = (lot as { residueTestResult?: ResidueTestResult })
        .residueTestResult;
      if (result?.tested !== true || result.passed === true) {
        return {
          state,
          code: 'VALIDATION_ERROR',
          data: {
            lotId,
            reason: 'only a residue-failed lot can be disposed here',
          },
        };
      }
      if (lienSaleStatusForLot(state, lot.id).saleBlocked) {
        return {
          state,
          code: 'SALE_REQUIRES_LIEN_RELEASE',
          data: { lotId, enablingTool: 'release_lien' },
        };
      }
      // Balanced write-off at book value; no invented disposal fee.
      const writtenOffCents = Math.max(0, Math.round(lot.valueCents));
      const ledger =
        writtenOffCents > 0
          ? postLedgerEntry(
              state.ledger,
              state.clock,
              `Residue disposal ${lotId}`,
              [
                {
                  accountId: 'losses',
                  direction: 'debit',
                  amountCents: writtenOffCents,
                },
                {
                  accountId: 'inventory',
                  direction: 'credit',
                  amountCents: writtenOffCents,
                },
              ],
            )
          : state.ledger;
      // A disposed honey lot records the colony's disposal, which is the only
      // lawful path (besides a passing colony re-sample) to clear a
      // chemical-residue violation.
      const disposedColonyId =
        lot.productId === 'honey_extracted' ? honeyLotColonyId(lot) : undefined;
      const apiary =
        disposedColonyId === undefined
          ? state.apiary
          : state.apiary.map((entry) =>
              entry.colony.id === disposedColonyId &&
              entry.colony.chemicalResidueViolation === true
                ? { ...entry, residueDisposalTick: state.clock.ticks }
                : entry,
            );
      return {
        state: {
          ...state,
          apiary,
          inventory: state.inventory.filter(
            (candidate) => candidate.id !== lotId,
          ),
          ledger,
        },
        code: 'OK',
        data: { lotId, disposedQuantity: lot.quantity, writtenOffCents },
      };
    },
  },
};

/** Residue-lab tool entries wired once into the canonical tool registry. */
export const foodSafetyResidueLabToolEntries: readonly OrderedToolDefinition[] =
  [
    runResidueTest,
    cancelResidueTest,
    clearHoneyResidue,
    disposeResidueFailedLot,
  ];
