/** Settles recurring farm financial obligations and updates balances nightly.
 * Subsystem order is ledger-posting order and therefore hash order; never
 * reorder without a golden-hash review.
 */

import type { EcosystemProgram } from '../catalog/schemas.ts';
import { compareCodeUnits } from '../core/canonical.ts';
import type { SimClock } from './clock.ts';
import { advanceConsultationNight } from './consultation.ts';
import { wearSecurityControlsNight } from './farm-security.ts';
import {
  inspectionLotteryNight,
  statusNoticesNight,
} from './finance/compliance-night.ts';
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
import { structuresWearNight } from './finance/structure-wear-night.ts';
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
import { settleSoilTestNitrateCredits } from './soil-test.ts';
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
    compareCodeUnits(left.id, right.id),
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
  /** Animal facility catalog used by the nightly MMP applicability check. */
  readonly animalCatalog?: import('../catalog/schemas.ts').AnimalCatalog;
  /** Catalog land auctions used to close unbid-on lots and post notices. */
  readonly landAuctions?: import('../catalog/schemas.ts').LandAuctionCatalog;
}

// @lat: [[design-decisions#Design decisions#Hash order]]
// @lat: [[finance#Finance and capital#Night settlement]]
/** One ordered Night finance pass: a stable id plus its state-to-state run. */
export interface FinanceNightPass {
  readonly id: string;
  readonly run: (
    state: FarmState,
    context: FinanceNightPassContext,
  ) => FarmState;
}

/** Shared inputs for one finance Night pass. */
export interface FinanceNightPassContext {
  readonly night: FinanceNightContext;
  /** The tick's post-advance clock (`advanceAdviceNight` delivers on it). */
  readonly stateClock: SimClock;
}

const taxAuditPass: FinanceNightPass = {
  id: 'taxAudit',
  run: (state, context) => taxAuditNight(state, context.night),
};

const patronagePass: FinanceNightPass = {
  id: 'patronage',
  run: (state, context) => patronageNight(state, context.night),
};

/**
 * Ordered Night finance passes for an ordinary night. Order is ledger-posting
 * order and therefore hash order; the composer iterates this list and a unit
 * test pins the ids so a silent reorder fails loudly.
 */
export const FINANCE_NIGHT_PASSES: readonly FinanceNightPass[] = [
  {
    id: 'communityComplaints',
    run: (state, context) => communityComplaintsNight(state, context.night),
  },
  {
    id: 'financialLifecycles',
    run: (state, context) => financialLifecyclesNight(state, context.night),
  },
  {
    id: 'structuresWear',
    run: (state, context) => structuresWearNight(state, context.night),
  },
  {
    id: 'wearSecurityControls',
    run: (state, context) =>
      wearSecurityControlsNight(state, context.night.clock),
  },
  {
    id: 'insuranceBilling',
    run: (state, context) => insuranceBillingNight(state, context.night),
  },
  {
    id: 'payrollPenalty',
    run: (state, context) => payrollPenaltyNight(state, context.night),
  },
  {
    id: 'insuranceSettlement',
    run: (state, context) => insuranceSettlementNight(state, context.night),
  },
  taxAuditPass,
  {
    id: 'leaseRent',
    run: (state, context) => leaseRentNight(state, context.night),
  },
  patronagePass,
  {
    id: 'theft',
    run: (state, context) => theftNight(state, context.night),
  },
  {
    id: 'grantReceipts',
    run: (state, context) => grantReceiptsNight(state, context.night),
  },
  {
    id: 'inspectionLottery',
    run: (state, context) => inspectionLotteryNight(state, context.night),
  },
  {
    id: 'disposalCompounding',
    run: (state, context) => disposalCompoundingNight(state, context.night),
  },
  {
    id: 'crpRental',
    run: (state, context) => crpRentalNight(state, context.night),
  },
  {
    id: 'machineryLease',
    run: (state, context) => machineryLeaseNight(state, context.night),
  },
  {
    id: 'propertyTax',
    run: (state, context) => propertyTaxNight(state, context.night),
  },
  {
    id: 'upkeepReserve',
    run: (state, context) => upkeepReserveNight(state, context.night),
  },
  {
    id: 'statusNotices',
    run: (state, context) => statusNoticesNight(state, context.night),
  },
  {
    id: 'interestAccrual',
    run: (state, context) => interestAccrualNight(state, context.night),
  },
  {
    id: 'settlementSweeps',
    run: (state, context) => settlementSweepsNight(state, context.night),
  },
  {
    id: 'consultation',
    run: (state, context) =>
      advanceConsultationNight(state, context.night.clock, context.night.seed),
  },
  {
    id: 'advice',
    run: (state, context) => advanceAdviceNight(state, context.stateClock),
  },
  {
    id: 'manureStorage',
    run: (state, context) =>
      advanceManureStorageNight(state, context.night.clock, context.night.seed),
  },
  {
    id: 'marketRhythm',
    run: (state, context) =>
      advanceMarketRhythmNight(state, context.night.clock, context.night.seed),
  },
  {
    id: 'inventoryCarry',
    run: (state, context) => inventoryCarryChargeNight(state, context.night),
  },
  {
    id: 'soilTests',
    run: (state) => settleSoilTestNitrateCredits(state),
  },
  {
    id: 'stripTrials',
    run: (state, context) => settleStripTrialsNight(state, context.night.seed),
  },
  {
    id: 'covenants',
    run: (state, context) => covenantsNight(state, context.night),
  },
];

/** Ordinary-night finance pass ids, in execution order. */
export const FINANCE_NIGHT_PASS_IDS: readonly string[] =
  FINANCE_NIGHT_PASSES.map((pass) => pass.id);

/**
 * Resolves the ordered pass list for one Night. Day 365 moves the tax audit
 * after patronage so cooperative cash is included in measured income; every
 * other night keeps the ordinary order.
 */
export function financeNightPasses(
  patronageSettlesTonight: boolean,
): readonly FinanceNightPass[] {
  if (!patronageSettlesTonight) return FINANCE_NIGHT_PASSES;
  return FINANCE_NIGHT_PASSES.flatMap((pass) => {
    if (pass.id === 'taxAudit') return [];
    if (pass.id === 'patronage') return [pass, taxAuditPass];
    return [pass];
  });
}

/**
 * Night finance composer — structure wear, lending, insurance, leases, tax and
 * upkeep subsystems in fixed historical order.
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
        ...(options.animalCatalog === undefined
          ? {}
          : { animalCatalog: options.animalCatalog }),
        ...(options.landAuctions === undefined
          ? {}
          : { landAuctions: options.landAuctions }),
      };
      // Patronage posts once on day 365. On that night the tax audit runs
      // after patronage so coop patronage cash is part of measured income;
      // every other night keeps its historical slot.
      const passContext: FinanceNightPassContext = {
        night: ctx,
        stateClock: state.clock,
      };
      let next = state;
      for (const pass of financeNightPasses(clock.day === 365)) {
        next = pass.run(next, passContext);
      }
      return next;
    },
  };
}
