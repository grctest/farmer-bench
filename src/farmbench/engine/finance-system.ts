/** Settles recurring farm financial obligations and updates balances during simulation.
 *
 * Purpose: composition root for the Night finance subsystems in ./finance/ —
 * lifecycle openers, household, insurance, payroll, tax audit, obligations,
 * transfers, compliance, and lending run in the exact historical order below.
 * Owner: engine/finance/ (subsystems) + this composer. Sync: subsystem order
 * here is ledger-posting order and therefore hash order; do not reorder without
 * a golden-hash review.
 */

import type { EcosystemProgram } from '../catalog/schemas.ts';
import { advanceConsultationNight } from './consultation.ts';
import {
  inspectionLotteryNight,
  statusNoticesNight,
} from './finance/compliance-night.ts';
import {
  householdDrawNight,
  structuresWearNight,
} from './finance/household-night.ts';
import {
  insuranceBillingNight,
  insuranceSettlementNight,
} from './finance/insurance-night.ts';
import {
  covenantsNight,
  interestAccrualNight,
  settlementSweepsNight,
} from './finance/lending-night.ts';
import {
  communityComplaintsNight,
  disposalCompoundingNight,
  financialLifecyclesNight,
} from './finance/lifecycle-night.ts';
import {
  type FinanceNightContext,
  resolveInspectionProbability,
} from './finance/night-context.ts';
import {
  leaseRentNight,
  machineryLeaseNight,
  propertyTaxNight,
  upkeepReserveNight,
} from './finance/obligations-night.ts';
import { payrollPenaltyNight } from './finance/payroll-night.ts';
import { taxAuditNight } from './finance/tax-audit-night.ts';
import {
  crpRentalNight,
  grantReceiptsNight,
  patronageNight,
  theftNight,
} from './finance/transfers-night.ts';
import { accountBalanceCents, postLedgerEntry } from './ledger.ts';
import { advanceManureStorageNight } from './manure-storage.ts';
import { advanceAdviceNight } from './market-advice.ts';
import { advanceMarketRhythmNight } from './market-rhythm.ts';
import type { FarmState } from './state/types.ts';
import { settleStripTrialsNight } from './strip-trials.ts';
import { systemSeed } from './system-seed.ts';
import type { TickSystem } from './tick.ts';

export const ANCILLARY_DOMINANCE_NOTICE_CODE = 'ANCILLARY_DOMINANCE';

/** Daily carrying charge on inventory value while supply shocks are active. */
export const INVENTORY_CARRY_RATE_PER_DAY = 0.0001;
export const INVENTORY_CARRY_MAX_CENTS_PER_NIGHT = 100_000;

function inventoryCarryChargeNight(
  state: FarmState,
  ctx: FinanceNightContext,
): FarmState {
  const active = (state.supplyShocks?.records ?? []).some(
    (record) => record.status === 'active',
  );
  if (!active) return state;
  const lots = [...state.inventory].sort((left, right) =>
    left.id.localeCompare(right.id),
  );
  let total = 0;
  for (const lot of lots) {
    if (lot.quantity <= 0 || lot.valueCents <= 0) continue;
    total += Math.max(
      1,
      Math.round(lot.valueCents * INVENTORY_CARRY_RATE_PER_DAY),
    );
  }
  total = Math.min(INVENTORY_CARRY_MAX_CENTS_PER_NIGHT, total);
  if (total <= 0) return state;
  const ledger = postLedgerEntry(
    state.ledger,
    ctx.clock,
    'Inventory carry under active supply shocks',
    [
      {
        accountId: 'storage',
        direction: 'debit' as const,
        amountCents: total,
      },
      {
        accountId: 'cash',
        direction: 'credit' as const,
        amountCents: total,
      },
    ],
  );
  return {
    ...state,
    ledger,
    finance: {
      ...state.finance,
      cashCents: accountBalanceCents(ledger, 'cash'),
    },
  };
}

export { DEFAULT_INSPECTION_PROBABILITY } from './finance/night-context.ts';
export { createInsurancePolicy } from './insurance-engine.ts';
export { createLeaseAgreement } from './lease-engine.ts';

/** Structured finance system options exchanged between finance system callers. */
export interface FinanceSystemOptions {
  /** Nightly chance an uninspected violation is caught; clamped to [0, 1]. */
  readonly inspectionProbability?: number;
  /** Optional ecosystem programmes used to settle credits at contract end. */
  readonly ecosystemPrograms?: readonly EcosystemProgram[];
  /** Catalog certification definitions used by the nightly certification audit. */
  readonly certificationDefinitions?: readonly import('./certifications.ts').CertificationDefinition[];
}

// @lat: [[design-decisions#Design decisions#Hash order]]
// @lat: [[finance#Finance and capital#Night settlement]]
/**
 * Night finance composer — household, lending, insurance, leases, tax and
 * upkeep subsystems in fixed historical order.
 *
 * Purpose: the only place Night-close obligations are sequenced into ledger
 * postings; callers rely on that order for reproducible balances, NAV and
 * state hashes. Owner: engine/finance/ subsystems plus this composer.
 * Sync: subsystem order here is ledger-posting order and therefore hash
 * order; do not reorder without a golden-hash review, and keep the finance/
 * night modules in step.
 */
export function createFinanceSystem(
  options: FinanceSystemOptions = {},
): TickSystem {
  const inspectionProbability = resolveInspectionProbability(
    options.inspectionProbability,
  );
  return {
    name: 'finance',
    run: (state, context) => {
      const clock = context.completedClock;
      if (clock.phase !== 'night') {
        return state;
      }
      const seed = systemSeed(context);
      const ctx: FinanceNightContext = {
        clock,
        seed,
        inspectionProbability,
        ...(options.ecosystemPrograms === undefined
          ? {}
          : { ecosystemPrograms: options.ecosystemPrograms }),
        ...(options.certificationDefinitions === undefined
          ? {}
          : { certificationDefinitions: options.certificationDefinitions }),
      };
      // Patronage posts once on day 365. On that night the tax audit runs
      // after patronage so coop patronage cash is part of measured income;
      // every other night keeps its historical slot.
      const patronageSettlesTonight = clock.day === 365;
      let next = communityComplaintsNight(state, ctx);
      next = financialLifecyclesNight(next, ctx);
      next = structuresWearNight(next, ctx);
      next = householdDrawNight(next, ctx);
      next = insuranceBillingNight(next, ctx);
      next = payrollPenaltyNight(next, ctx);
      next = insuranceSettlementNight(next, ctx);
      if (!patronageSettlesTonight) {
        next = taxAuditNight(next, ctx);
      }
      next = leaseRentNight(next, ctx);
      next = patronageNight(next, ctx);
      if (patronageSettlesTonight) {
        next = taxAuditNight(next, ctx);
      }
      next = theftNight(next, ctx);
      next = grantReceiptsNight(next, ctx);
      next = inspectionLotteryNight(next, ctx);
      next = disposalCompoundingNight(next, ctx);
      next = crpRentalNight(next, ctx);
      next = machineryLeaseNight(next, ctx);
      next = propertyTaxNight(next, ctx);
      next = upkeepReserveNight(next, ctx);
      next = statusNoticesNight(next, ctx);
      next = interestAccrualNight(next, ctx);
      next = settlementSweepsNight(next, ctx);
      next = advanceConsultationNight(next, ctx.clock, ctx.seed);
      next = advanceAdviceNight(next, ctx.clock);
      next = advanceManureStorageNight(next, ctx.clock, ctx.seed);
      next = advanceMarketRhythmNight(next, ctx.clock, ctx.seed);
      next = inventoryCarryChargeNight(next, ctx);
      next = settleStripTrialsNight(next, ctx.seed);
      // Covenant and insolvency finalization must observe the complete Night:
      // inventory carry and later auxiliary settlements can change cash/NAV.
      next = covenantsNight(next, ctx);
      return next;
    },
  };
}
