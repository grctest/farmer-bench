/** Agent-invocable food-safety residue-lab service (test, cancel, clear). */

import { recordViolation } from '../../engine/compliance.ts';
import {
  clearApiaryResidueViolation,
  lotGradeHoldQuarantineBlock,
  lotSourceHerdIds,
  lotWithdrawalClock,
  RESIDUE_TEST_FEE_CENTS,
  type ResidueLotTestOutcome,
  type ResidueTestResult,
  residueTestOutcome,
  residueTestRequired,
  traceabilityComplete,
  withPersistedResidueResults,
  withResidueRetestResult,
} from '../../engine/food-safety.ts';
import { accountBalanceCents, postLedgerEntry } from '../../engine/ledger.ts';
import { lienSaleStatusForLot } from '../../engine/lender.ts';
import { saleGateForHerd } from '../../engine/livestock-cohorts.ts';
import { withdrawalDaysRemaining } from '../../engine/livestock-health.ts';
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
 * Shared withdrawal/quarantine refusal for a lab screen, or null when clear.
 * Reads the herd sale gate for a persisted quarantine, the shared lot
 * grade/hold/quarantine gate, then the treatment clock behind the lot; no
 * caller argument decides any of it.
 */
function residueLabGate(
  state: FarmState,
  lot: FarmState['inventory'][number],
  ignoredArgs: readonly string[],
): { readonly code: string; readonly data: Record<string, unknown> } | null {
  const echoed = ignoredArgs.length === 0 ? {} : { ignoredArgs };
  const sourceHerdIds = lotSourceHerdIds(lot, state.inventory);
  const ordinal = state.clock.yearIndex * 365 + state.clock.day;
  let blocking: {
    herdId: string;
    treatmentId: string | null;
    product: string | null;
    ticksRemaining: number;
  } | null = null;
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
    const treatment = (herd.treatments ?? []).find(
      (record) => record.id === gate.blockingTreatmentId,
    );
    if (
      gate.code.includes('WITHDRAWAL') &&
      gate.withdrawalTicksRemaining > (blocking?.ticksRemaining ?? 0)
    ) {
      blocking = {
        herdId: herd.id,
        treatmentId: gate.blockingTreatmentId,
        product: treatment?.product ?? null,
        ticksRemaining: gate.withdrawalTicksRemaining,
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
  const clock = lotWithdrawalClock(
    state.livestock,
    lot,
    state.clock.ticks,
    state.inventory,
  );
  if (clock !== null) {
    if (blocking === null || clock.ticksRemaining >= blocking.ticksRemaining) {
      blocking = {
        herdId: clock.herdId,
        treatmentId: clock.treatmentId,
        product: clock.product,
        ticksRemaining: clock.ticksRemaining,
      };
    } else if (blocking.product === null && clock.herdId === blocking.herdId) {
      blocking = { ...blocking, product: clock.product };
    }
  }
  if (blocking === null) return null;
  const daysRemaining = withdrawalDaysRemaining(blocking.ticksRemaining);
  return {
    code: 'WITHDRAWAL_ACTIVE',
    data: {
      lotId: lot.id,
      productId: lot.productId,
      lotIds: [lot.id],
      herdId: blocking.herdId,
      treatmentId: blocking.treatmentId,
      treatmentProduct: blocking.product,
      withdrawalTicksRemaining: blocking.ticksRemaining,
      daysRemaining,
      withdrawalCause: {
        treatmentId: blocking.treatmentId,
        product: blocking.product,
        ticksRemaining: blocking.ticksRemaining,
        daysRemaining,
      },
      enablingTool: livestockSaleEnablingTool('WITHDRAWAL_ACTIVE'),
      feeCents: 0,
      feePosted: false,
      ...echoed,
    },
  };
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
      // failure leaves disposal as the only lawful exit.
      const retest =
        persisted?.tested === true &&
        persisted.passed === false &&
        retestCount < 1;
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
            reTestExhausted: persisted.passed === false,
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
        withdrawalActive: false,
        traceable: traceabilityComplete(lot),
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
          reTest: retest,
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
      'Clear an unresolved honey chemical-residue violation. Clearance is state-derived: dispose of the colony honey (manage_bees action:harvest or dispose_residue_failed_lot), pass a dated residue_test chain-audit row, or pass a lot residue re-sample. A verified:true caller flag is only echoed, and an active withdrawal cannot be cleared this way.',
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
          enablingTool: 'honeyTradeBlocked',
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
      return {
        state: {
          ...state,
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
