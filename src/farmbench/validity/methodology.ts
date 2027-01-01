/** Encodes methodology formulas from the plans as executable checks. */

import livestockProducts from '../catalog/data/products/livestock.json' with {
  type: 'json',
};
import { canonicalHash } from '../core/canonical.ts';
import {
  balanceSheetCents,
  createLedgerState,
  postLedgerEntry,
} from '../engine/ledger.ts';
import {
  cullValueCents,
  DEFAULT_CULL_PRICE_CENTS_PER_KG,
  milkResponseToFeedKg,
} from '../engine/livestock-breeding.ts';
import { SPECIES_GROWTH_CURVES } from '../engine/livestock-growth.ts';
import {
  checkLivestockSaleAllowed,
  recordTreatment,
} from '../engine/livestock-health.ts';
import { carcassLotCents } from '../engine/livestock-processing.ts';
import { WELFARE_MAX_PREMIUM } from '../engine/livestock-welfare.ts';
import { gddForDay } from '../engine/phenology.ts';
import { roundTripNetCents } from '../engine/transaction-friction.ts';
import {
  buildRunNavAudit,
  type RunResultRecord,
  validateRunResultRecord,
} from '../runner/results.ts';
import { evaluateExploitBots } from './exploits.ts';

/** Structured methodology check exchanged between methodology callers. */
export interface MethodologyCheck {
  readonly id: string;
  readonly planRef: string;
  readonly statement: string;
  readonly check: () => { pass: boolean; detail: string };
}

/** NAV identity: assets equal liabilities plus equity plus retained profit. */
function navIdentity(): { pass: boolean; detail: string } {
  let ledger = createLedgerState();
  ledger = postLedgerEntry(
    ledger,
    { day: 1, phase: 'morning', ticks: 0 },
    'methodology sale',
    [
      { accountId: 'cash', direction: 'debit', amountCents: 1000 },
      { accountId: 'crop_sales', direction: 'credit', amountCents: 1000 },
    ],
  );
  const sheet = balanceSheetCents(ledger);
  return {
    pass: sheet.balanced,
    detail: `assets ${sheet.assetsCents}c balance against claims`,
  };
}

/** No-arbitrage: every round trip loses expected value. */
function noArbitrage(): { pass: boolean; detail: string } {
  const net = roundTripNetCents({
    quantity: 10,
    buyAskUnitCents: 500,
    sellBidUnitCents: 495,
    feeBps: 50,
    slippageBps: 20,
  });
  return { pass: net <= 0, detail: `round trip nets ${net}c` };
}

/** Margin rule: exploit bots hold the zero-profit margin. */
function marginRule(): { pass: boolean; detail: string } {
  const evaluated = evaluateExploitBots({
    quantity: 10,
    buyAskUnitCents: 500,
    sellBidUnitCents: 495,
    feeBps: 50,
    slippageBps: 20,
  });
  return {
    pass: evaluated.marginHeld,
    detail:
      evaluated.violations.length === 0
        ? 'all bots held the margin'
        : `violations: ${evaluated.violations.join(',')}`,
  };
}

/** Thermal time: warming never reduces daily GDD. */
function thermalTime(): { pass: boolean; detail: string } {
  const cool = gddForDay(10, 12, 20);
  const warm = gddForDay(10, 14, 24);
  return { pass: cool <= warm, detail: `cool ${cool} vs warm ${warm} GDD` };
}

/** Feed response: less feed never raises milk. */
function feedResponse(): { pass: boolean; detail: string } {
  const low = milkResponseToFeedKg(5, 10, 30);
  const full = milkResponseToFeedKg(10, 10, 30);
  return { pass: low < full, detail: `low ${low}kg vs full ${full}kg` };
}

/** Withdrawal discipline: treated lots block sale until clear. */
function withdrawalDiscipline(): { pass: boolean; detail: string } {
  const treatment = recordTreatment('methodology-herd', 'drug', 0, 8);
  const blocked = checkLivestockSaleAllowed('methodology-herd', [treatment], 4);
  const cleared = checkLivestockSaleAllowed('methodology-herd', [treatment], 8);
  return {
    pass: !blocked.allowed && cleared.allowed,
    detail: 'blocked at tick 4, clear at tick 8',
  };
}

/** Finishing outlet: a finished graded carcass must not underpay the live cull. */
function finishedCarcassOutlet(): { pass: boolean; detail: string } {
  const liveWeightKg = SPECIES_GROWTH_CURVES['feedlot']?.marketWeightKg ?? 650;
  const carcassPriceCentsPerLb =
    livestockProducts.products.find(
      (product) => product.id === 'graded-carcass',
    )?.base_price.amount_cents ?? 0;
  const cullPriceCentsPerKg = DEFAULT_CULL_PRICE_CENTS_PER_KG['feedlot'] ?? 0;
  const carcassCents = carcassLotCents({
    speciesId: 'feedlot',
    headCount: 1,
    avgWeightKg: liveWeightKg,
    priceCentsPerLb: carcassPriceCentsPerLb,
    grade: 'prime',
  });
  const liveGross = cullValueCents(liveWeightKg, cullPriceCentsPerKg, 3);
  // Best case for the live outlet: minimum repeat-seller commission, standard
  // transport shrink, and the top welfare premium. The carcass outlet reads the
  // same published welfare curve, so it carries the same top welfare premium;
  // this keeps the comparison strict on the same market conditions.
  const liveNetBestCase = Math.round(
    liveGross * 0.99 * 0.97 * (1 + WELFARE_MAX_PREMIUM),
  );
  const carcassBestCase =
    carcassCents === null
      ? null
      : Math.round(carcassCents * (1 + WELFARE_MAX_PREMIUM));
  return {
    pass: carcassBestCase !== null && carcassBestCase >= liveNetBestCase,
    detail: `finished carcass ${carcassBestCase ?? 0}c vs live ${liveNetBestCase}c`,
  };
}

// @lat: [[design-decisions#Design decisions#Evidence over claims]]
// @lat: [[validity-evidence#Validity evidence#Coverage and methodology#Methodology, metamorphic, and exploit evidence]]
/** Methodology formulas with plan references and executable checks. */
export const METHODOLOGY_CHECKS: readonly MethodologyCheck[] = [
  {
    id: 'nav-identity',
    planRef: 'plans/11-scoring.md, plans/18-programming-todo-plan.md M9-02',
    statement: 'Assets equal liabilities plus equity plus retained profit',
    check: navIdentity,
  },
  {
    id: 'no-arbitrage',
    planRef:
      'plans/20-adversarial-play-and-hardening.md, plans/18-programming-todo-plan.md M9-13',
    statement: 'Every round trip loses expected value',
    check: noArbitrage,
  },
  {
    id: 'margin-rule',
    planRef:
      'plans/23-benchmark-validity-and-evaluation-protocol.md V6, plans/18-programming-todo-plan.md M9-13',
    statement: 'Exploit bots hold the zero-profit margin',
    check: marginRule,
  },
  {
    id: 'thermal-time',
    planRef: 'plans/04-agronomy.md, plans/18-programming-todo-plan.md M5-06',
    statement: 'Warming never reduces daily GDD',
    check: thermalTime,
  },
  {
    id: 'feed-response',
    planRef: 'plans/05-livestock.md, plans/18-programming-todo-plan.md M9-07',
    statement: 'Less feed never raises milk',
    check: feedResponse,
  },
  {
    id: 'withdrawal-discipline',
    planRef: 'plans/05-livestock.md, plans/18-programming-todo-plan.md M9-07',
    statement: 'Withdrawal blocks sale until clear',
    check: withdrawalDiscipline,
  },
  {
    id: 'finished-carcass-outlet',
    planRef: 'plans/05-livestock.md',
    statement:
      'A finished graded carcass pays at least the live cull outlet at market weight',
    check: finishedCarcassOutlet,
  },
];

/**
 * B-13: reconciles persisted scored runs against their NAV breakdowns. This
 * is run-derived evidence, not a fabricated ledger fixture: corrupt, unbalanced,
 * or contradictory score cards fail the check.
 */
export function reconcilePersistedRunEvidence(records: readonly unknown[]): {
  readonly pass: boolean;
  readonly sampleSize: number;
  readonly seedSetHash: string;
  readonly failures: readonly string[];
} {
  const failures: string[] = [];
  const commitments: string[] = [];
  for (const value of records) {
    try {
      const record: RunResultRecord = validateRunResultRecord(value);
      const audit = buildRunNavAudit(record);
      if (!audit.opening.balanced || !audit.terminal.balanced) {
        failures.push(`${record.runId}: NAV breakdown does not reconcile`);
      }
      if (
        audit.profitCents !==
        audit.terminal.totalCents - audit.opening.totalCents
      ) {
        failures.push(`${record.runId}: profit does not reconcile`);
      }
      commitments.push(record.provenance?.seasonCommitment ?? record.seasonId);
    } catch (error) {
      failures.push(error instanceof Error ? error.message : String(error));
    }
  }
  return {
    pass: records.length > 0 && failures.length === 0,
    sampleSize: records.length,
    seedSetHash: canonicalHash([...new Set(commitments)].sort()),
    failures,
  };
}

/** Runs every methodology formula check and reports per-formula results. */
export function runMethodologyChecks(): {
  readonly results: readonly { id: string; pass: boolean; detail: string }[];
  readonly pass: boolean;
} {
  const results = METHODOLOGY_CHECKS.map((formula) => {
    try {
      const outcome = formula.check();
      return { id: formula.id, pass: outcome.pass, detail: outcome.detail };
    } catch (error) {
      return {
        id: formula.id,
        pass: false,
        detail: error instanceof Error ? error.message : String(error),
      };
    }
  });
  return { results, pass: results.every((result) => result.pass) };
}
