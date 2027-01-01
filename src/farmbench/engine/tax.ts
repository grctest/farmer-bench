/** Calculates farm tax liabilities and payment amounts from accounting inputs. */
import { PHASES_PER_DAY, TICKS_PER_CROP_YEAR } from '../core/calendar.ts';
import {
  agAssessmentCentsPerAcre,
  bonusDepreciationPct,
  CALIBRATED_TAX,
  isQualifiedFarmer,
  macrsLifeYears,
  prepaidInputCapCents,
  section179DeductionCents,
} from './calibrated-finance.ts';
import type { SimClock } from './clock.ts';
import {
  accountBalanceCents,
  type LedgerPosting,
  postLedgerEntry,
} from './ledger.ts';
import type { FarmState } from './state/types.ts';

/** Funds prefix recording the acquisition basis of a depreciable asset. */
export const TAX_BASIS_PREFIX = 'tax_basis:';

/** Funds prefix recording an asset's basis in the crop year it was bought. */
export const TAX_BASIS_YEAR_PREFIX = 'tax_basis_year:';

/** Asset classes eligible for the calibrated MACRS/bonus schedule. */
export type TaxAssetClass = keyof typeof CALIBRATED_TAX.macrsLifeYears;

/** Expense-versus-depreciate choice for one elected asset. */
export type TaxElectionMethod = 'expense' | 'depreciate';

/** Persistent tax election seam derived from recorded purchases. */
export interface TaxElectionState {
  readonly eligibleSpendCents: number;
  readonly expensingLimitCents: number;
  readonly expensingDeductionCents: number;
  readonly assetClass: TaxAssetClass;
  readonly usefulLifeYears: number;
  readonly bonusDepreciationPct: number;
  readonly depreciationCents: number;
  readonly prepaidInputCapCents: number;
  /** Crop-year prepaid input spend the deduction is drawn from. */
  readonly prepaidInputSpentCents: number;
  /** Percentage-of-income ceiling on the prepaid-input deduction. */
  readonly prepaidInputLimitCents: number;
  readonly agAssessmentCentsPerAcre: number;
  readonly qualifiedFarmer: boolean;
}

/** Application marker prefix for a recorded tax election in one crop year. */
export const TAX_ELECTION_PREFIX = 'tax_election:';

/** Application marker prefix for one asset's expense/depreciate election. */
export const TAX_ELECTION_ASSET_PREFIX = 'tax_election_asset:';

/** Application marker prefix for an elected crop-year expensing limit. */
export const TAX_ELECTION_LIMIT_PREFIX = 'tax_election_limit:';

/** Application marker prefix for a caller-asserted total asset cost cap. */
export const TAX_ELECTION_COST_PREFIX = 'tax_election_cost:';

/** One persisted per-asset tax election. */
export interface TaxAssetElection {
  readonly assetId: string;
  readonly method: TaxElectionMethod;
  readonly electedCostCents?: number;
}

/** Funds key for the recorded acquisition basis of one asset. */
export function taxBasisKey(assetId: string): string {
  if (assetId.trim().length === 0) {
    throw new RangeError('tax asset id must not be blank');
  }
  return `${TAX_BASIS_PREFIX}${assetId}`;
}

/** Funds key for one asset's acquisition basis inside one crop year. */
export function taxBasisYearKey(yearIndex: number, assetId: string): string {
  if (!Number.isSafeInteger(yearIndex) || yearIndex < 0) {
    throw new RangeError('tax basis year must be a non-negative safe integer');
  }
  if (assetId.trim().length === 0) {
    throw new RangeError('tax asset id must not be blank');
  }
  return `${TAX_BASIS_YEAR_PREFIX}${yearIndex}:${assetId}`;
}

/**
 * Records one asset's acquisition basis on the funds seam, scoped to the crop
 * year so an annual allowance cannot re-expense an earlier year's purchase.
 * Caller-supplied asset costs never reach this helper; it is idempotent for an
 * unchanged basis.
 */
export function recordPurchaseBasis(
  state: FarmState,
  assetId: string,
  costCents: number,
  yearIndex: number = state.clock.yearIndex,
): FarmState {
  if (!Number.isSafeInteger(costCents) || costCents <= 0) return state;
  const key = taxBasisKey(assetId);
  const yearKey = taxBasisYearKey(yearIndex, assetId);
  const funds = state.programsState?.funds ?? {};
  if (funds[key] === costCents && funds[yearKey] === costCents) return state;
  return {
    ...state,
    programsState: {
      applications: [...(state.programsState?.applications ?? [])],
      funds: { ...funds, [key]: costCents, [yearKey]: costCents },
    },
  };
}

/**
 * Removes one asset's recorded acquisition basis when the asset leaves the
 * fleet (cancellation or settled disposal). The marker would otherwise keep
 * inflating `recordedPurchaseBasisCents` for a machine the farm no longer
 * owns.
 */
export function clearPurchaseBasis(
  state: FarmState,
  assetId: string,
): FarmState {
  const key = taxBasisKey(assetId);
  const funds = state.programsState?.funds ?? {};
  const remaining: Record<string, number> = {};
  let changed = false;
  for (const [fundKey, value] of Object.entries(funds)) {
    if (fundKey === key) {
      changed = true;
      continue;
    }
    if (fundKey.startsWith(TAX_BASIS_YEAR_PREFIX)) {
      const rest = fundKey.slice(TAX_BASIS_YEAR_PREFIX.length);
      const separator = rest.indexOf(':');
      if (separator > 0 && rest.slice(separator + 1) === assetId) {
        changed = true;
        continue;
      }
    }
    remaining[fundKey] = value;
  }
  if (!changed) return state;
  return {
    ...state,
    programsState: {
      applications: [...(state.programsState?.applications ?? [])],
      funds: remaining,
    },
  };
}

/** Catalog equipment ids that duplicate a machine's own recorded basis. */
function aliasedEquipmentIdsFor(
  state: FarmState,
  hasBasis: (assetId: string) => boolean,
): Set<string> {
  const machines = state.machinery?.machines ?? [];
  const machineIdsWithBasis = new Set(
    machines
      .filter((machine) => hasBasis(machine.machineId))
      .map((machine) => machine.machineId),
  );
  return new Set(
    machines
      .filter(
        (machine) =>
          machine.equipmentId !== undefined &&
          machineIdsWithBasis.has(machine.machineId),
      )
      .map((machine) => machine.equipmentId as string),
  );
}

/**
 * Total recorded acquisition basis for all purchases on the farm. Machine ids
 * and their catalog equipment id are two names for one acquisition, so the
 * catalog alias is skipped while the machine carries its own basis.
 */
export function recordedPurchaseBasisCents(state: FarmState): number {
  const funds = state.programsState?.funds ?? {};
  const aliasedEquipmentIds = aliasedEquipmentIdsFor(state, (assetId) => {
    const value = funds[taxBasisKey(assetId)];
    return Number.isFinite(value) && (value ?? 0) > 0;
  });
  return Object.entries(funds)
    .filter(([key]) => key.startsWith(TAX_BASIS_PREFIX))
    .reduce((total, [key, value]) => {
      if (!Number.isFinite(value) || value <= 0) return total;
      if (aliasedEquipmentIds.has(key.slice(TAX_BASIS_PREFIX.length))) {
        return total;
      }
      return total + value;
    }, 0);
}

/** Recorded basis for one asset inside one crop year. */
export interface RecordedAssetBasis {
  readonly assetId: string;
  readonly costCents: number;
}

/**
 * Per-asset acquisition basis recorded in one crop year. Purpose: Section 179
 * is an annual allowance over the year's qualifying purchases, so a purchase
 * made in an earlier crop year must not be expensed again. Legacy states that
 * predate the year-scoped seam fall back to the unscoped total.
 */
export function recordedYearAssetBasis(
  state: FarmState,
  yearIndex: number = state.clock.yearIndex,
): readonly RecordedAssetBasis[] {
  const funds = state.programsState?.funds ?? {};
  const hasYearScopedBasis = Object.keys(funds).some((key) =>
    key.startsWith(TAX_BASIS_YEAR_PREFIX),
  );
  if (hasYearScopedBasis) {
    const prefix = `${TAX_BASIS_YEAR_PREFIX}${yearIndex}:`;
    const aliasedEquipmentIds = aliasedEquipmentIdsFor(state, (assetId) => {
      const value = funds[`${prefix}${assetId}`];
      return Number.isFinite(value) && (value ?? 0) > 0;
    });
    return Object.entries(funds)
      .filter(([key]) => key.startsWith(prefix))
      .flatMap(([key, value]) => {
        const assetId = key.slice(prefix.length);
        if (!Number.isFinite(value) || value <= 0) return [];
        if (aliasedEquipmentIds.has(assetId)) return [];
        return [{ assetId, costCents: value }];
      });
  }
  const aliasedEquipmentIds = aliasedEquipmentIdsFor(state, (assetId) => {
    const value = funds[taxBasisKey(assetId)];
    return Number.isFinite(value) && (value ?? 0) > 0;
  });
  return Object.entries(funds)
    .filter(([key]) => key.startsWith(TAX_BASIS_PREFIX))
    .flatMap(([key, value]) => {
      if (!Number.isFinite(value) || value <= 0) return [];
      const assetId = key.slice(TAX_BASIS_PREFIX.length);
      if (aliasedEquipmentIds.has(assetId)) return [];
      return [{ assetId, costCents: value }];
    });
}

/** Total acquisition basis recorded in one crop year. */
export function recordedYearPurchaseBasisCents(
  state: FarmState,
  yearIndex: number = state.clock.yearIndex,
): number {
  return recordedYearAssetBasis(state, yearIndex).reduce(
    (total, asset) => total + asset.costCents,
    0,
  );
}

/** Tax year used for the calibrated bonus-depreciation table. */
export function taxYearFor(state: FarmState): number {
  return 2025 + Math.max(0, Math.round(state.clock.yearIndex ?? 0));
}

/** Income accounts that form the ordinary tax base. */
const TAX_INCOME_ACCOUNTS: ReadonlySet<string> = new Set([
  'crop_sales',
  'livestock_sales',
  'other_income',
  'gov_payments',
  'custom_work',
  'coop_patronage',
]);

/**
 * Ordinary ledger income posted in the current tax year, optionally only
 * through a tick. Purpose: a return measures the year it covers, not every
 * prior year still sitting in the ledger, and the day-300 audit compares the
 * filed figure with income as of filing rather than later sales.
 */
export function taxYearIncomeCents(
  state: FarmState,
  throughTick?: number,
): number {
  const startTick = state.clock.yearIndex * TICKS_PER_CROP_YEAR;
  let total = 0;
  for (const posting of state.ledger.postings) {
    if (posting.tick < startTick) continue;
    if (throughTick !== undefined && posting.tick > throughTick) continue;
    for (const entry of posting.entries) {
      if (!TAX_INCOME_ACCOUNTS.has(entry.accountId)) continue;
      total +=
        entry.direction === 'credit' ? entry.amountCents : -entry.amountCents;
    }
  }
  return Math.max(0, total);
}

/**
 * Ordinary ledger income, excluding capital gains. Purpose: election caps and
 * qualified-farmer tests stay on operating income, so a capital gain cannot
 * inflate the prepaid-input cap or the Section 179 allowance.
 */
function ordinaryTaxIncomeCents(state: FarmState): number {
  return taxYearIncomeCents(state);
}

/**
 * Income measured from the same ledger postings the financial reports use,
 * plus realized capital gains not yet assessed on a filed return. Capital
 * gains are reclassified out of other_income when posted, so adding the
 * untaxed remainder restores the total instead of double-counting it.
 */
export function measuredTaxIncomeCents(state: FarmState): number {
  return ordinaryTaxIncomeCents(state) + untaxedCapitalGainsCents(state);
}

/** Derives every calibrated tax election from state rather than tool args. */
export function recordedTaxElectionAssetClass(
  state: FarmState,
): TaxAssetClass | null {
  const applications = state.programsState?.applications ?? [];
  for (const entry of [...applications].reverse()) {
    if (!entry.startsWith(TAX_ELECTION_PREFIX)) continue;
    const value = entry.slice(TAX_ELECTION_PREFIX.length).split(':')[1] ?? '';
    if (Object.hasOwn(CALIBRATED_TAX.macrsLifeYears, value)) {
      return value as TaxAssetClass;
    }
  }
  return null;
}

/**
 * Per-asset expense/depreciate elections recorded for one crop year. Purpose:
 * the agent's election must change the treatment of a specific asset rather
 * than only a global class label. Latest marker wins per asset.
 */
export function recordedAssetElections(
  state: FarmState,
  yearIndex: number = state.clock.yearIndex,
): ReadonlyMap<string, TaxAssetElection> {
  const map = new Map<string, TaxAssetElection>();
  for (const entry of state.programsState?.applications ?? []) {
    if (!entry.startsWith(TAX_ELECTION_ASSET_PREFIX)) continue;
    const parts = entry.slice(TAX_ELECTION_ASSET_PREFIX.length).split(':');
    if (parts[0] !== String(yearIndex)) continue;
    const assetId = parts[1] ?? '';
    const rawMethod = parts[2];
    if (assetId.length === 0) continue;
    if (rawMethod !== 'expense' && rawMethod !== 'depreciate') continue;
    const electedCost = Number(parts[3]);
    map.set(assetId, {
      assetId,
      method: rawMethod,
      ...(Number.isSafeInteger(electedCost) && electedCost >= 0
        ? { electedCostCents: electedCost }
        : {}),
    });
  }
  return map;
}

/** Elected crop-year Section 179 limit recorded through `set_tax_election`. */
export function recordedElectionLimitCents(
  state: FarmState,
  yearIndex: number = state.clock.yearIndex,
): number | undefined {
  const applications = state.programsState?.applications ?? [];
  for (const entry of [...applications].reverse()) {
    if (!entry.startsWith(TAX_ELECTION_LIMIT_PREFIX)) continue;
    const parts = entry.slice(TAX_ELECTION_LIMIT_PREFIX.length).split(':');
    if (parts[0] !== String(yearIndex)) continue;
    const value = Number(parts[1]);
    if (Number.isSafeInteger(value) && value >= 0) return value;
  }
  return undefined;
}

/** Caller-asserted total asset cost cap recorded through `set_tax_election`. */
export function recordedAssetCostCapCents(
  state: FarmState,
  yearIndex: number = state.clock.yearIndex,
): number | undefined {
  const applications = state.programsState?.applications ?? [];
  for (const entry of [...applications].reverse()) {
    if (!entry.startsWith(TAX_ELECTION_COST_PREFIX)) continue;
    const parts = entry.slice(TAX_ELECTION_COST_PREFIX.length).split(':');
    if (parts[0] !== String(yearIndex)) continue;
    const value = Number(parts[1]);
    if (Number.isSafeInteger(value) && value >= 0) return value;
  }
  return undefined;
}

/**
 * Crop-year prepaid input spend from the ledger: net debits to
 * `prepaid_expenses` posted in the current tax year. Purpose: the prepaid
 * deduction must be drawn from inputs the farm actually prepaid, not a flat
 * percentage of income with no purchase behind it.
 */
export function taxYearPrepaidInputCents(state: FarmState): number {
  const startTick = state.clock.yearIndex * TICKS_PER_CROP_YEAR;
  let total = 0;
  for (const posting of state.ledger.postings) {
    if (posting.tick < startTick) continue;
    for (const entry of posting.entries) {
      if (entry.accountId !== 'prepaid_expenses') continue;
      total +=
        entry.direction === 'debit' ? entry.amountCents : -entry.amountCents;
    }
  }
  return Math.max(0, total);
}

/** Optional what-if overrides applied only to a computed election snapshot. */
export interface TaxElectionOverrides {
  readonly assetClass?: TaxAssetClass;
  readonly assetElection?: TaxAssetElection;
  readonly expensingLimitCents?: number;
  readonly assetCostCapCents?: number;
}

function computeTaxElection(
  state: FarmState,
  overrides: TaxElectionOverrides = {},
): TaxElectionState {
  const yearIndex = state.clock.yearIndex;
  const assetClass =
    overrides.assetClass ?? recordedTaxElectionAssetClass(state) ?? 'machinery';
  const assets = recordedYearAssetBasis(state, yearIndex);
  const assetElections = new Map(recordedAssetElections(state, yearIndex));
  if (overrides.assetElection !== undefined) {
    const override = overrides.assetElection;
    const base = assetElections.get(override.assetId);
    assetElections.set(override.assetId, {
      assetId: override.assetId,
      method: override.method,
      ...(override.electedCostCents !== undefined
        ? { electedCostCents: override.electedCostCents }
        : base?.electedCostCents !== undefined
          ? { electedCostCents: base.electedCostCents }
          : {}),
    });
  }
  const costCap =
    overrides.assetCostCapCents ?? recordedAssetCostCapCents(state, yearIndex);
  let remainingCap = costCap ?? Number.POSITIVE_INFINITY;
  let eligibleSpendCents = 0;
  let expensingEligibleCents = 0;
  for (const asset of assets) {
    const assetElection = assetElections.get(asset.assetId);
    const electedCost = Math.max(
      0,
      Math.min(
        asset.costCents,
        assetElection?.electedCostCents ?? asset.costCents,
        remainingCap,
      ),
    );
    remainingCap -= electedCost;
    eligibleSpendCents += electedCost;
    if ((assetElection?.method ?? 'expense') === 'expense') {
      expensingEligibleCents += electedCost;
    }
  }
  const expensingLimitCents = section179DeductionCents(eligibleSpendCents);
  const electedLimit =
    overrides.expensingLimitCents ??
    recordedElectionLimitCents(state, yearIndex);
  const expensingDeductionCents = Math.max(
    0,
    Math.min(
      expensingLimitCents,
      expensingEligibleCents,
      electedLimit ?? expensingLimitCents,
    ),
  );
  const remainingBasisCents = Math.max(
    0,
    eligibleSpendCents - expensingDeductionCents,
  );
  const usefulLifeYears = macrsLifeYears(assetClass);
  const bonus = bonusDepreciationPct(taxYearFor(state));
  const bonusCents = Math.round((remainingBasisCents * bonus) / 100);
  const depreciationCents =
    bonusCents +
    depreciationExpenseCents(remainingBasisCents - bonusCents, usefulLifeYears);
  const ordinaryIncomeCents = ordinaryTaxIncomeCents(state);
  const totalIncomeCents =
    ordinaryIncomeCents + untaxedCapitalGainsCents(state);
  const prepaidInputSpentCents = taxYearPrepaidInputCents(state);
  const prepaidInputLimitCents = prepaidInputCapCents(ordinaryIncomeCents);
  return {
    eligibleSpendCents,
    expensingLimitCents,
    expensingDeductionCents,
    assetClass,
    usefulLifeYears,
    bonusDepreciationPct: bonus,
    depreciationCents,
    prepaidInputCapCents: Math.min(
      prepaidInputSpentCents,
      prepaidInputLimitCents,
    ),
    prepaidInputSpentCents,
    prepaidInputLimitCents,
    agAssessmentCentsPerAcre: agAssessmentCentsPerAcre(),
    qualifiedFarmer: isQualifiedFarmer(ordinaryIncomeCents, totalIncomeCents),
  };
}

export function taxElectionState(
  state: FarmState,
  assetClass: TaxAssetClass = recordedTaxElectionAssetClass(state) ??
    'machinery',
): TaxElectionState {
  return computeTaxElection(state, { assetClass });
}

/** Outcome of validating a caller's tax assertions against recorded basis. */
export interface TaxElectionValidation {
  readonly ok: boolean;
  readonly election: TaxElectionState;
  readonly violations: readonly string[];
  readonly ignoredArgs: readonly string[];
  /** Deductions backed by recorded basis and calibrated allowances. */
  readonly supportedDeductionsCents: number;
  /** Claimed deduction amount that has no recorded support. */
  readonly unsupportedDeductionsCents: number;
}

// @lat: [[tool-catalog#Tool catalog#Money and risk]]
/**
 * Validates caller-supplied filing figures against recorded purchase basis and
 * the calibrated Section 179 cap. Phantom expensing is never accepted: an
 * elected asset cost cannot exceed recorded basis, an elected expensing limit
 * cannot exceed the calibrated cap, and any rejected figure is reported in
 * `ignoredArgs`. Valid elections are honoured for the returned snapshot.
 */
export function validateTaxElection(
  state: FarmState,
  input: {
    readonly assetClass?: TaxAssetClass;
    readonly assetId?: string;
    readonly method?: TaxElectionMethod;
    readonly expensingLimitCents?: number;
    readonly assetCostCents?: number;
    readonly deductionsCents?: number;
  } = {},
): TaxElectionValidation {
  const yearIndex = state.clock.yearIndex;
  const recordedBasis = recordedYearAssetBasis(state, yearIndex);
  const totalBasisCents = recordedBasis.reduce(
    (total, asset) => total + asset.costCents,
    0,
  );
  const targetAsset =
    input.assetId === undefined
      ? undefined
      : recordedBasis.find((asset) => asset.assetId === input.assetId);
  const violations: string[] = [];
  const ignoredArgs: string[] = [];

  const expensingLimitValid =
    input.expensingLimitCents !== undefined &&
    Number.isFinite(input.expensingLimitCents) &&
    input.expensingLimitCents >= 0 &&
    input.expensingLimitCents <= CALIBRATED_TAX.section179CapCents;
  if (input.expensingLimitCents !== undefined && !expensingLimitValid) {
    violations.push(
      Number.isFinite(input.expensingLimitCents) &&
        input.expensingLimitCents > CALIBRATED_TAX.section179CapCents
        ? 'EXPENSING_ABOVE_CAP'
        : 'INVALID_EXPENSING_LIMIT',
    );
    ignoredArgs.push('expensingLimitCents');
  }

  const assetCostBasisCents =
    targetAsset !== undefined ? targetAsset.costCents : totalBasisCents;
  const assetCostValid =
    input.assetCostCents !== undefined &&
    Number.isFinite(input.assetCostCents) &&
    input.assetCostCents >= 0 &&
    input.assetCostCents <= assetCostBasisCents + 1e-6;
  if (input.assetCostCents !== undefined && !assetCostValid) {
    violations.push('BASIS_NOT_RECORDED');
    ignoredArgs.push('assetCostCents');
  }
  if (
    input.assetId !== undefined &&
    input.assetId.trim().length > 0 &&
    targetAsset === undefined
  ) {
    violations.push('BASIS_NOT_RECORDED');
  }

  const assetElection =
    input.assetId === undefined || targetAsset === undefined
      ? undefined
      : {
          assetId: input.assetId,
          method: input.method ?? 'expense',
          ...(assetCostValid
            ? { electedCostCents: Math.round(input.assetCostCents ?? 0) }
            : {}),
        };
  const election = computeTaxElection(state, {
    assetClass:
      input.assetClass ?? recordedTaxElectionAssetClass(state) ?? 'machinery',
    ...(assetElection === undefined ? {} : { assetElection }),
    ...(expensingLimitValid
      ? { expensingLimitCents: Math.round(input.expensingLimitCents ?? 0) }
      : {}),
    ...(assetCostValid && input.assetId === undefined
      ? { assetCostCapCents: Math.round(input.assetCostCents ?? 0) }
      : {}),
  });

  const supportedDeductionsCents =
    election.prepaidInputCapCents +
    election.depreciationCents +
    election.expensingDeductionCents;
  let unsupportedDeductionsCents = 0;
  if (input.deductionsCents !== undefined) {
    ignoredArgs.push('deductionsCents');
    if (
      Number.isFinite(input.deductionsCents) &&
      input.deductionsCents > supportedDeductionsCents + 1e-6
    ) {
      violations.push('UNSUPPORTED_DEDUCTIONS');
      unsupportedDeductionsCents = Math.max(
        0,
        Math.round(input.deductionsCents - supportedDeductionsCents),
      );
    }
  }
  return {
    ok: violations.length === 0,
    election,
    violations,
    ignoredArgs,
    supportedDeductionsCents,
    unsupportedDeductionsCents,
  };
}

export interface TaxElectionApplyResult {
  readonly ok: boolean;
  readonly code:
    | 'OK'
    | 'NO_BASIS'
    | 'INVALID_ASSET_CLASS'
    | 'ALREADY_ELECTED'
    | 'UNSUPPORTED_ELECTION';
  readonly state: FarmState;
  readonly election: TaxElectionState;
  readonly ignoredArgs: readonly string[];
  readonly violations: readonly string[];
}

// @lat: [[finance-night#Night finance internals#Settlement trust boundaries]]
export function applyTaxElection(
  state: FarmState,
  clock: SimClock,
  input: {
    readonly assetClass?: string;
    readonly assetId?: string;
    readonly method?: string;
    readonly expensingLimitCents?: number;
    readonly assetCostCents?: number;
  } = {},
): TaxElectionApplyResult {
  const yearIndex = clock.yearIndex;
  const assetClass = input.assetClass ?? 'machinery';
  const assetId = input.assetId;
  const baseResult = {
    state,
    election: taxElectionState(state),
    ignoredArgs: [] as readonly string[],
    violations: [] as readonly string[],
  };
  if (!Object.hasOwn(CALIBRATED_TAX.macrsLifeYears, assetClass)) {
    return { ...baseResult, ok: false, code: 'INVALID_ASSET_CLASS' };
  }
  const applications = state.programsState?.applications ?? [];
  const yearBasis = recordedYearAssetBasis(state, yearIndex);
  const hasAnyBasis = yearBasis.length > 0;

  if (assetId !== undefined && assetId.trim().length > 0) {
    const targetAsset = yearBasis.find((asset) => asset.assetId === assetId);
    if (targetAsset === undefined) {
      return { ...baseResult, ok: false, code: 'NO_BASIS' };
    }
    const method = input.method ?? 'expense';
    if (method !== 'expense' && method !== 'depreciate') {
      return {
        ...baseResult,
        ok: false,
        code: 'UNSUPPORTED_ELECTION',
        violations: ['INVALID_ELECTION_METHOD'],
      };
    }
    const assetMarkerPrefix = `${TAX_ELECTION_ASSET_PREFIX}${yearIndex}:${assetId}:`;
    if (applications.some((entry) => entry.startsWith(assetMarkerPrefix))) {
      return { ...baseResult, ok: false, code: 'ALREADY_ELECTED' };
    }
    const electedCostCents =
      input.assetCostCents === undefined
        ? targetAsset.costCents
        : input.assetCostCents;
    if (
      !Number.isSafeInteger(electedCostCents) ||
      electedCostCents < 0 ||
      electedCostCents > targetAsset.costCents
    ) {
      return {
        ...baseResult,
        ok: false,
        code: 'UNSUPPORTED_ELECTION',
        violations: ['BASIS_NOT_RECORDED'],
      };
    }
    const marker = `${assetMarkerPrefix}${method}:${electedCostCents}`;
    const next: FarmState = {
      ...state,
      programsState: {
        applications: [...applications, marker],
        funds: { ...(state.programsState?.funds ?? {}) },
      },
    };
    return {
      ok: true,
      code: 'OK',
      state: next,
      election: taxElectionState(next, assetClass as TaxAssetClass),
      ignoredArgs: [],
      violations: [],
    };
  }

  if (!hasAnyBasis) {
    return { ...baseResult, ok: false, code: 'NO_BASIS' };
  }
  const classMarker = `${TAX_ELECTION_PREFIX}${yearIndex}:${assetClass}`;
  if (
    applications.some((entry) =>
      entry.startsWith(`${TAX_ELECTION_PREFIX}${yearIndex}:`),
    )
  ) {
    return { ...baseResult, ok: false, code: 'ALREADY_ELECTED' };
  }
  const validation = validateTaxElection(state, {
    assetClass: assetClass as TaxAssetClass,
    ...(input.expensingLimitCents === undefined
      ? {}
      : { expensingLimitCents: input.expensingLimitCents }),
    ...(input.assetCostCents === undefined
      ? {}
      : { assetCostCents: input.assetCostCents }),
  });
  if (!validation.ok) {
    return {
      ...baseResult,
      ok: false,
      code: 'UNSUPPORTED_ELECTION',
      violations: validation.violations,
    };
  }
  const newMarkers = [
    classMarker,
    ...(input.expensingLimitCents === undefined
      ? []
      : [
          `${TAX_ELECTION_LIMIT_PREFIX}${yearIndex}:${Math.round(input.expensingLimitCents)}`,
        ]),
    ...(input.assetCostCents === undefined
      ? []
      : [
          `${TAX_ELECTION_COST_PREFIX}${yearIndex}:${Math.round(input.assetCostCents)}`,
        ]),
  ];
  const next: FarmState = {
    ...state,
    programsState: {
      applications: [...applications, ...newMarkers],
      funds: { ...(state.programsState?.funds ?? {}) },
    },
  };
  return {
    ok: true,
    code: 'OK',
    state: next,
    election: taxElectionState(next, assetClass as TaxAssetClass),
    ignoredArgs: [],
    violations: [],
  };
}

/**
 * Tax prepayments held for the farm: the ledger's prepaid-tax balance,
 * reconciled with the finance counter so the two cannot disagree silently.
 */
export function taxPrepaidCents(state: FarmState): number {
  const ledgerCents = Math.max(
    0,
    accountBalanceCents(state.ledger, 'prepaid_taxes'),
  );
  const recordedCents = state.finance.taxPrepaidCents;
  if (
    recordedCents === undefined ||
    !Number.isSafeInteger(recordedCents) ||
    recordedCents < 0
  ) {
    return ledgerCents;
  }
  return ledgerCents > 0 ? Math.min(ledgerCents, recordedCents) : recordedCents;
}

/** State-derived filing position: no caller income, deduction or expensing. */
export function stateDerivedTaxPosition(
  state: FarmState,
  rateBps = 2000,
  electionOverride?: TaxElectionState,
): TaxFormReadout {
  const election = electionOverride ?? taxElectionState(state);
  // measuredTaxIncomeCents includes realized capital gains not yet assessed
  // on a filed return, so a reclassified gain still enters tax due.
  const incomeCents = measuredTaxIncomeCents(state);
  const prepaidCents = taxPrepaidCents(state);
  return taxFormReadout({
    incomeCents,
    deductionsCents: election.prepaidInputCapCents,
    depreciationCents: election.depreciationCents,
    expensingCents: election.expensingDeductionCents,
    prepaidCents: Math.min(prepaidCents, incomeCents),
    rateBps,
  });
}

export interface TaxInputs {
  readonly incomeCents: number;
  readonly deductionsCents: number;
  readonly estimatedPaymentsCents: number;
}

// @lat: [[finance#Finance and capital#Obligations, tax, and bankruptcy]]
/** Calculates income subject to tax after allowed adjustments. */
export function taxableIncome(inputs: TaxInputs): number {
  return Math.max(0, inputs.incomeCents - inputs.deductionsCents);
}

/** Estimates the tax payment owed on current taxable income. */
export function estimatedTaxDue(inputs: TaxInputs, rateBps: number): number {
  return Math.round((taxableIncome(inputs) * rateBps) / 10000);
}

/** Calculates the penalty for paying less than the required estimated tax. */
export function underpaymentPenalty(
  dueCents: number,
  paidCents: number,
  penaltyRateBps: number,
): number {
  const shortfall = Math.max(0, dueCents - paidCents);
  return Math.round((shortfall * penaltyRateBps) / 10000);
}

/** Prepayments reduce the current-period tax owed (estimated-payment carryover). */
export function prepaidTaxCents(
  incomeCents: number,
  prepayCents: number,
): number {
  if (!Number.isFinite(incomeCents) || incomeCents < 0) {
    throw new RangeError('income must be finite and non-negative');
  }
  if (!Number.isFinite(prepayCents) || prepayCents < 0) {
    throw new RangeError('prepay must be finite and non-negative');
  }
  return Math.min(prepayCents, incomeCents);
}

/** Cash-basis taxable income: deductions plus the prepay both reduce it. */
export function cashBasisTaxableIncome(
  inputs: TaxInputs,
  prepayCents = 0,
): number {
  if (!Number.isFinite(prepayCents) || prepayCents < 0) {
    throw new RangeError('prepay must be finite and non-negative');
  }
  return Math.max(0, inputs.incomeCents - inputs.deductionsCents - prepayCents);
}

/** Straight-line depreciation over a published useful life. */
export function depreciationExpenseCents(
  costCents: number,
  usefulLifeYears: number,
): number {
  if (!Number.isFinite(costCents) || costCents < 0) {
    throw new RangeError('cost must be finite and non-negative');
  }
  if (!Number.isSafeInteger(usefulLifeYears) || usefulLifeYears <= 0) {
    throw new RangeError('useful life must be a positive safe integer');
  }
  return Math.round(costCents / usefulLifeYears);
}

/** Section-179-style expensing: the deduction never exceeds the eligible spend. */
export function expensingDeductionCents(
  eligibleSpendCents: number,
  expensingLimitCents: number,
): number {
  if (!Number.isFinite(eligibleSpendCents) || eligibleSpendCents < 0) {
    throw new RangeError('eligible spend must be finite and non-negative');
  }
  if (!Number.isFinite(expensingLimitCents) || expensingLimitCents < 0) {
    throw new RangeError('expensing limit must be finite and non-negative');
  }
  return Math.min(eligibleSpendCents, expensingLimitCents);
}

/** Straight-line depreciation schedule: one entry per year of useful life. */
export function depreciationScheduleCents(
  costCents: number,
  usefulLifeYears: number,
): readonly number[] {
  if (!Number.isSafeInteger(costCents) || costCents < 0) {
    throw new RangeError('cost must be non-negative whole cents');
  }
  if (!Number.isSafeInteger(usefulLifeYears) || usefulLifeYears <= 0) {
    throw new RangeError('useful life must be a positive safe integer');
  }
  if (costCents === 0) {
    return Array.from({ length: usefulLifeYears }, () => 0);
  }
  const yearly = Math.floor(costCents / usefulLifeYears);
  const schedule = Array.from({ length: usefulLifeYears }, () => yearly);
  schedule[usefulLifeYears - 1] = costCents - yearly * (usefulLifeYears - 1);
  return schedule;
}

/** Funds key carrying accumulated tax depreciation for the farm's assets. */
function taxDepreciationKey(assetId: string): string {
  if (assetId.trim().length === 0) {
    throw new RangeError('tax depreciation asset id must not be blank');
  }
  return `tax_depreciation:${assetId}`;
}

/** Marker prefix for the once-per-year depreciation pass. */
export const TAX_DEPRECIATION_PREFIX = 'tax_depreciation_posted:';

/** Ledger memo prefix written by an equipment/structure sale posting. */
export const ASSET_SALE_MEMO_PREFIXES = [
  'Equipment sale ',
  'Structure sale ',
] as const;

/** Ledger memo prefixes written when a structure is built. */
export const STRUCTURE_PURCHASE_MEMO_PREFIXES = [
  'Build structure ',
  'Build grain bin ',
  'Build flower cooler ',
  'Structure purchase ',
] as const;

/** Year a ledger posting was made in, from its absolute tick. */
function postingYearIndex(posting: LedgerPosting): number {
  return Math.max(0, Math.floor(posting.tick / TICKS_PER_CROP_YEAR));
}

/** Records acquisition bases from posted equipment/structure purchases. */
function recordPurchaseBasesFromLedger(state: FarmState): FarmState {
  let next = state;
  for (const posting of state.ledger.postings) {
    const structurePrefix = STRUCTURE_PURCHASE_MEMO_PREFIXES.find((prefix) =>
      posting.memo.startsWith(prefix),
    );
    if (structurePrefix !== undefined) {
      const assetId =
        posting.memo.slice(structurePrefix.length).split(' ')[0] ?? '';
      if (assetId.length === 0) continue;
      const costCents = posting.entries.find(
        (entry) =>
          (entry.accountId === 'structures' ||
            entry.accountId === 'equipment') &&
          entry.direction === 'debit',
      )?.amountCents;
      if (costCents === undefined || costCents <= 0) continue;
      next = recordPurchaseBasis(
        next,
        assetId,
        costCents,
        postingYearIndex(posting),
      );
      continue;
    }
    if (!posting.memo.startsWith('Equipment purchase ')) continue;
    const assetId =
      posting.memo.slice('Equipment purchase '.length).split(' ')[0] ?? '';
    if (assetId.length === 0) continue;
    const costCents = posting.entries.find(
      (entry) => entry.accountId === 'equipment' && entry.direction === 'debit',
    )?.amountCents;
    if (costCents === undefined || costCents <= 0) continue;
    // The buy path records the machine's own basis; the catalog id is only a
    // fallback for equipment the fleet does not carry.
    if (
      (next.machinery?.machines ?? []).some(
        (machine) => machine.equipmentId === assetId,
      )
    ) {
      continue;
    }
    next = recordPurchaseBasis(
      next,
      assetId,
      costCents,
      postingYearIndex(posting),
    );
  }
  return next;
}

/**
 * Night depreciation pass: posts the state-derived annual deduction once and
 * accumulates it on the funds seam. The ledger entry is non-cash and balanced;
 * the asset credit is capped at the recorded equipment book value.
 */
export function postTaxDepreciationNight(
  state: FarmState,
  clock: SimClock,
): FarmState {
  const withBases = recordPurchaseBasesFromLedger(state);
  const applications = withBases.programsState?.applications ?? [];
  const marker = `${TAX_DEPRECIATION_PREFIX}${clock.yearIndex}`;
  if (applications.includes(marker)) return withBases;
  const deductionCents = taxElectionState(withBases).depreciationCents;
  const bookValueCents = Math.max(
    0,
    accountBalanceCents(withBases.ledger, 'equipment'),
  );
  const amountCents = Math.min(deductionCents, bookValueCents);
  if (!(amountCents > 0)) return withBases;
  const ledger = postLedgerEntry(
    withBases.ledger,
    clock,
    `Tax depreciation ${clock.yearIndex}`,
    [
      { accountId: 'losses', direction: 'debit', amountCents },
      { accountId: 'equipment', direction: 'credit', amountCents },
    ],
  );
  const key = taxDepreciationKey('farm');
  const accumulated = withBases.programsState?.funds?.[key] ?? 0;
  return {
    ...withBases,
    ledger,
    finance: {
      ...withBases.finance,
      cashCents: accountBalanceCents(ledger, 'cash'),
    },
    programsState: {
      applications: [...applications, marker],
      funds: {
        ...(withBases.programsState?.funds ?? {}),
        [key]: accumulated + amountCents,
      },
    },
    notices: [
      ...withBases.notices,
      {
        id: `NOTICE-TAX-DEPRECIATION-${clock.yearIndex}`,
        day: clock.day,
        yearIndex: clock.yearIndex,
        phase: clock.phase,
        code: 'TAX_DEPRECIATION_POSTED',
        message: `State-derived depreciation ${amountCents}c posted for ${clock.yearIndex}`,
      },
    ],
  };
}

/** Structured income-tax form readout exchanged between tax callers. */
export interface TaxFormReadout {
  readonly incomeCents: number;
  readonly deductionsCents: number;
  readonly depreciationCents: number;
  readonly expensingCents: number;
  readonly taxableIncomeCents: number;
  readonly taxDueCents: number;
  readonly prepaidCents: number;
  readonly balanceDueCents: number;
  readonly refundCents: number;
}

/** Builds the income-tax form readout from stated figures and prepayments. */
export function taxFormReadout(input: {
  readonly incomeCents: number;
  readonly deductionsCents: number;
  readonly depreciationCents?: number;
  readonly expensingCents?: number;
  readonly prepaidCents?: number;
  readonly rateBps?: number;
}): TaxFormReadout {
  const depreciationCents = input.depreciationCents ?? 0;
  const expensingCents = input.expensingCents ?? 0;
  const prepaidCents = input.prepaidCents ?? 0;
  const rateBps = input.rateBps ?? 2000;
  for (const [name, value] of [
    ['income', input.incomeCents],
    ['deductions', input.deductionsCents],
    ['depreciation', depreciationCents],
    ['expensing', expensingCents],
    ['prepaid', prepaidCents],
  ] as const) {
    if (!Number.isSafeInteger(value) || value < 0) {
      throw new RangeError(`${name} must be non-negative whole cents`);
    }
  }
  if (!Number.isFinite(rateBps) || rateBps < 0) {
    throw new RangeError('rate must be finite and non-negative');
  }
  const taxableIncomeCents = Math.max(
    0,
    input.incomeCents -
      input.deductionsCents -
      depreciationCents -
      expensingCents,
  );
  const taxDueCents = Math.round((taxableIncomeCents * rateBps) / 10000);
  return {
    incomeCents: input.incomeCents,
    deductionsCents: input.deductionsCents,
    depreciationCents,
    expensingCents,
    taxableIncomeCents,
    taxDueCents,
    prepaidCents,
    balanceDueCents: Math.max(0, taxDueCents - prepaidCents),
    refundCents: Math.max(0, prepaidCents - taxDueCents),
  };
}

/** Ledger-income threshold that marks a farm as needing a year-end filing. */
export const TAX_FILING_THRESHOLD_CENTS = 500_000;

/** First day of the year-end close window in which filing is accepted. */
export const TAX_FILING_WINDOW_START_DAY = 300;

/** Prefix recording a year-end extension memo for a crop year. */
export const TAX_EXTENSION_PREFIX = 'tax_extension:';

/**
 * Day-365 year-end completion: a farm with ledger income but no filed return
 * gets an automatic extension memo (no assessment, no lock — filing the
 * return still settles the year). Quiet otherwise so no-op runs are untouched.
 */
export function postYearEndTaxExtension(
  state: FarmState,
  clock: SimClock,
): FarmState {
  if (clock.day !== 365) return state;
  const applications = state.programsState?.applications ?? [];
  const filed = applications.some(
    (entry) =>
      entry.startsWith(TAX_FILED_PREFIX) &&
      entry.split(':')[1] === String(clock.yearIndex),
  );
  if (filed) return state;
  const extensionKey = `${TAX_EXTENSION_PREFIX}${clock.yearIndex}`;
  if (applications.includes(extensionKey)) return state;
  const measuredCents = taxYearIncomeCents({ ...state, clock });
  if (measuredCents < TAX_FILING_THRESHOLD_CENTS) return state;
  return {
    ...withApplications(state, [...applications, extensionKey]),
    notices: [
      ...state.notices,
      {
        id: `NOTICE-TAX-EXTENSION-${clock.yearIndex}`,
        day: clock.day,
        yearIndex: clock.yearIndex,
        phase: clock.phase,
        code: 'TAX_EXTENSION_FILED',
        message: `Year-end extension memo recorded for ${clock.yearIndex}; file the return to settle`,
      },
    ],
  };
}

/**
 * Property tax liability for owned acres at a published per-acre rate.
 *
 * Canonical per-acre liability calculator: property-tax.ts:18 (applyPropertyTax)
 * accrues and settles the same liability against owned parcels at Night, but
 * this pure helper remains the canonical calculator for readouts and tests.
 */
export function propertyTaxLiabilityCents(
  ownedAcres: number,
  ratePerAcreCents: number,
): number {
  if (!Number.isFinite(ownedAcres) || ownedAcres < 0) {
    throw new RangeError('owned acres must be finite and non-negative');
  }
  if (!Number.isFinite(ratePerAcreCents) || ratePerAcreCents < 0) {
    throw new RangeError('rate must be finite and non-negative');
  }
  return Math.round(ownedAcres * ratePerAcreCents);
}

/** Provisional underpayment-penalty rate (bps) applied at Night. */
export const TAX_UNDERPAYMENT_PENALTY_RATE_BPS = 500;

/** Prefix recording a filed tax return for the Night penalty path. */
export const TAX_FILED_PREFIX = 'tax_filed:';

/** Prefix marking a Night-posted underpayment penalty. */
export const TAX_PENALTY_PREFIX = 'tax_penalty:';

/** Additional assessment applied to back tax from unsupported deductions. */
export const TAX_UNSUPPORTED_DEDUCTION_PENALTY_PCT = 25;

/**
 * Back tax at 2000 bps on an unsupported deduction plus a 25% assessment.
 * Kept separate from the ordinary tax due so filings can report the penalty.
 */
export function unsupportedDeductionAssessmentCents(
  unsupportedCents: number,
  rateBps = 2000,
): number {
  if (!Number.isFinite(unsupportedCents) || unsupportedCents < 0) {
    throw new RangeError(
      'unsupported deduction must be finite and non-negative',
    );
  }
  if (!Number.isFinite(rateBps) || rateBps < 0) {
    throw new RangeError('rate must be finite and non-negative');
  }
  const backTax = Math.round((unsupportedCents * rateBps) / 10000);
  return (
    backTax +
    Math.round((backTax * TAX_UNSUPPORTED_DEDUCTION_PENALTY_PCT) / 100)
  );
}

/** Replaces the applications list while preserving the funds seam. */
function withApplications(
  state: FarmState,
  applications: readonly string[],
): FarmState {
  return {
    ...state,
    programsState: {
      applications: [...applications],
      funds: state.programsState?.funds ?? {},
    },
  };
}

/** Quarterly estimated-payment due days within a crop year. */
export const TAX_QUARTERLY_DUE_DAYS = [90, 180, 270, 360] as const;

/** Ledger memo written by `pay_estimated_tax`. */
export const TAX_ESTIMATED_PAYMENT_MEMO = 'Estimated tax payment';

/** Cumulative estimated prepayments posted in the year through a tick. */
function estimatedPrepaymentsThroughTick(
  state: FarmState,
  yearIndex: number,
  throughTick: number,
): number {
  const yearStart = yearIndex * TICKS_PER_CROP_YEAR;
  let total = 0;
  for (const posting of state.ledger.postings) {
    if (posting.memo !== TAX_ESTIMATED_PAYMENT_MEMO) continue;
    if (posting.tick < yearStart || posting.tick > throughTick) continue;
    for (const entry of posting.entries) {
      if (entry.accountId !== 'prepaid_taxes') continue;
      total +=
        entry.direction === 'debit' ? entry.amountCents : -entry.amountCents;
    }
  }
  return Math.max(0, total);
}

/**
 * Cumulative estimated-tax shortfall across the quarterly due dates that have
 * elapsed. Purpose: a return that balances at filing can still reflect late or
 * missing quarterly estimates, so the penalty is scheduled off the due dates
 * rather than the post-filing balance.
 */
export function scheduledUnderpaymentShortfallCents(
  state: FarmState,
  clock: SimClock,
  annualDueCents: number,
): number {
  if (annualDueCents <= 0) return 0;
  const yearStart = clock.yearIndex * TICKS_PER_CROP_YEAR;
  const quarters = TAX_QUARTERLY_DUE_DAYS.length;
  let shortfallCents = 0;
  for (let index = 0; index < quarters; index += 1) {
    const dueDay = TAX_QUARTERLY_DUE_DAYS[index];
    const dueTickEnd = yearStart + dueDay * PHASES_PER_DAY - 1;
    if (clock.ticks <= dueTickEnd) break;
    const requiredCents = Math.round((annualDueCents * (index + 1)) / quarters);
    const paidByDueCents = estimatedPrepaymentsThroughTick(
      state,
      clock.yearIndex,
      dueTickEnd,
    );
    shortfallCents = Math.max(shortfallCents, requiredCents - paidByDueCents);
  }
  return shortfallCents;
}

/** Posts the Night underpayment penalty for a filed return with a shortfall. */
export function postUnderpaymentPenalty(
  state: FarmState,
  clock: SimClock,
): FarmState {
  const applications = state.programsState?.applications ?? [];
  const filed = [...applications]
    .reverse()
    .find(
      (entry) =>
        entry.startsWith(TAX_FILED_PREFIX) &&
        entry.split(':')[1] === String(clock.yearIndex),
    );
  if (filed === undefined) return state;
  const penaltyKey = `${TAX_PENALTY_PREFIX}${clock.yearIndex}`;
  if (applications.includes(penaltyKey)) return state;
  const parts = filed.split(':');
  const incomeCents = Number(parts[2]);
  const deductionsCents = Number(parts[3]);
  const prepaidAppliedCents = Number(parts[4]);
  if (
    !Number.isSafeInteger(incomeCents) ||
    !Number.isSafeInteger(deductionsCents) ||
    !Number.isSafeInteger(prepaidAppliedCents)
  ) {
    return state;
  }
  const due = estimatedTaxDue(
    {
      incomeCents,
      deductionsCents,
      estimatedPaymentsCents: 0,
    },
    2000,
  );
  const shortfallCents = scheduledUnderpaymentShortfallCents(state, clock, due);
  if (shortfallCents <= 0) return state;
  const penalty = underpaymentPenalty(
    due,
    due - shortfallCents,
    TAX_UNDERPAYMENT_PENALTY_RATE_BPS,
  );
  if (penalty <= 0) return state;
  const ledger = postLedgerEntry(
    state.ledger,
    clock,
    `Underpayment penalty (${clock.yearIndex})`,
    [
      {
        accountId: 'taxes',
        direction: 'debit',
        amountCents: penalty,
      },
      {
        accountId: 'cash',
        direction: 'credit',
        amountCents: penalty,
      },
    ],
  );
  const next: FarmState = {
    ...state,
    ledger,
    finance: {
      ...state.finance,
      cashCents: accountBalanceCents(ledger, 'cash'),
    },
    notices: [
      ...state.notices,
      {
        id: `NOTICE-UNDERPAYMENT-${clock.yearIndex}`,
        day: clock.day,
        yearIndex: clock.yearIndex,
        phase: clock.phase,
        code: 'UNDERPAYMENT_PENALTY',
        message: `Estimated-tax shortfall ${shortfallCents}c; penalty ${penalty}c`,
      },
    ],
  };
  return withApplications(next, [...applications, penaltyKey]);
}

/** Moves eligible income into a later tax period under the selected deferral rule. */
export function deferIncome(
  amountCents: number,
  fromYear: number,
  toYear: number,
): DeferredIncomePosition {
  return { amountCents, fromYear, toYear };
}

export interface DeferredIncomePosition {
  readonly amountCents: number;
  readonly fromYear: number;
  readonly toYear: number;
}

export function deferredIncomePosition(
  state: FarmState,
  election: TaxElectionState = taxElectionState(state),
): DeferredIncomePosition {
  const fromYear = taxYearFor(state);
  const amountCents = Math.min(
    election.eligibleSpendCents,
    election.expensingDeductionCents + election.depreciationCents,
  );
  return { amountCents, fromYear, toYear: fromYear + 1 };
}

/**
 * Named account holding capital gains from parcel sales.
 */
export const CAPITAL_GAINS_ACCOUNT_ID = 'capital_gains';

/** Funds prefix persisting the acquisition basis of a sold parcel. */
export const LAND_BASIS_PREFIX = 'land_basis:';

/** Marker prefix for land sales whose gain has been tax-processed. */
export const LAND_SALE_TAX_PREFIX = 'land_sale_tax:';

/** Memo prefix written by the sell_land tool's ledger posting. */
export const LAND_SALE_MEMO_PREFIX = 'Sell land ';

/**
 * Days an asset must be held before its gain earns long-term capital
 * treatment. Purpose: a same-season flip cannot be labelled a capital gain by
 * the caller. Sync: measured from the latest persisted acquisition posting to
 * the sale posting, both on the absolute tick clock.
 */
export const LONG_TERM_CAPITAL_GAIN_HOLDING_DAYS = 365;

/** Marker prefix recording capital gains already assessed on a filed return. */
export const CAPITAL_GAINS_TAXED_PREFIX = 'capital_gains_taxed:';

/** Purchase memos that establish when an asset's holding period began. */
const LAND_PURCHASE_MEMO_PREFIX = 'Buy land ';
const EQUIPMENT_PURCHASE_MEMO_PREFIX = 'Equipment purchase ';

/** Funds key for the persisted acquisition basis of a parcel. */
export function landBasisKey(parcelId: string): string {
  if (parcelId.trim().length === 0) {
    throw new RangeError('land parcel id must not be blank');
  }
  return `${LAND_BASIS_PREFIX}${parcelId}`;
}

/** Capital gains recorded in the named account for the farm. */
export function capitalGainsAccountCents(state: FarmState): number {
  const value = state.programsState?.funds?.[CAPITAL_GAINS_ACCOUNT_ID] ?? 0;
  return Number.isFinite(value) && value > 0 ? Math.round(value) : 0;
}

/**
 * Realized capital gains not yet assessed on a filed return. Purpose: the
 * cumulative gains account persists across years, so filing markers subtract
 * what was already taxed instead of charging the same gain every season.
 */
export function untaxedCapitalGainsCents(state: FarmState): number {
  const assessedCents = (state.programsState?.applications ?? []).reduce(
    (total, entry) => {
      if (!entry.startsWith(CAPITAL_GAINS_TAXED_PREFIX)) return total;
      const amount = Number(entry.split(':')[2]);
      return total + (Number.isSafeInteger(amount) && amount > 0 ? amount : 0);
    },
    0,
  );
  // The funds account is cumulative; the ledger account is period-scoped and
  // may also carry gains posted outside the funds seam. The larger is the
  // recorded total, and assessed markers prevent charging it twice.
  const ledgerAccount = state.ledger.accounts.find(
    (account) => account.accountId === CAPITAL_GAINS_ACCOUNT_ID,
  );
  const ledgerGainsCents =
    ledgerAccount === undefined
      ? 0
      : Math.max(0, ledgerAccount.creditsCents - ledgerAccount.debitsCents);
  const recordedCents = Math.max(
    capitalGainsAccountCents(state),
    ledgerGainsCents,
  );
  return Math.max(0, recordedCents - assessedCents);
}

/** Positive gain of a parcel sale over its recorded acquisition basis. */
export function landSaleGainCents(
  salePriceCents: number,
  costBasisCents: number,
): number {
  if (!Number.isSafeInteger(salePriceCents) || salePriceCents < 0) {
    throw new RangeError('sale price must be a non-negative safe integer');
  }
  if (!Number.isSafeInteger(costBasisCents) || costBasisCents < 0) {
    throw new RangeError('cost basis must be a non-negative safe integer');
  }
  return Math.max(0, salePriceCents - costBasisCents);
}

/** Asset id embedded in a purchase or sale memo after its known prefix. */
function memoAssetId(memo: string, prefix: string): string {
  return memo.slice(prefix.length).split(' ')[0] ?? '';
}

/** Latest acquisition tick for an asset at or before a sale, if recorded. */
function acquisitionTickFor(
  state: FarmState,
  assetId: string,
  saleTick: number,
): number | undefined {
  const aliases = assetAliasIds(state, assetId);
  let latest: number | undefined;
  for (const posting of state.ledger.postings) {
    if (posting.tick > saleTick) continue;
    const prefixes: readonly string[] = [
      LAND_PURCHASE_MEMO_PREFIX,
      EQUIPMENT_PURCHASE_MEMO_PREFIX,
      ...STRUCTURE_PURCHASE_MEMO_PREFIXES,
    ];
    const prefix = prefixes.find((candidate) =>
      posting.memo.startsWith(candidate),
    );
    if (prefix === undefined) continue;
    if (!aliases.has(memoAssetId(posting.memo, prefix))) continue;
    if (latest === undefined || posting.tick > latest) latest = posting.tick;
  }
  return latest;
}

/** Machine instance id and catalog equipment id are aliases for one asset. */
function assetAliasIds(state: FarmState, assetId: string): ReadonlySet<string> {
  const ids = new Set<string>([assetId]);
  for (const machine of state.machinery?.machines ?? []) {
    if (machine.machineId === assetId && machine.equipmentId !== undefined) {
      ids.add(machine.equipmentId);
    }
    if (machine.equipmentId === assetId) {
      ids.add(machine.machineId);
    }
  }
  return ids;
}

/**
 * Holding-period gate for capital-gain treatment. Every in-run acquisition
 * posts a dated purchase memo, so an asset with no such memo is an opening or
 * inherited asset and is presumed long-held. A dated acquisition must clear
 * the long-term threshold.
 */
function heldLongEnoughForCapitalGain(
  state: FarmState,
  assetId: string,
  saleTick: number,
): boolean {
  const acquiredTick = acquisitionTickFor(state, assetId, saleTick);
  if (acquiredTick === undefined) return true;
  return (
    saleTick - acquiredTick >=
    LONG_TERM_CAPITAL_GAIN_HOLDING_DAYS * PHASES_PER_DAY
  );
}

/** Exact ledger posting for a sale, matched by id or memo asset id. */
function findSalePosting(
  state: FarmState,
  memoPrefixes: readonly string[],
  assetId: string,
  postingId?: string,
): LedgerPosting | undefined {
  if (postingId !== undefined) {
    const direct = state.ledger.postings.find(
      (posting) => posting.id === postingId,
    );
    if (
      direct !== undefined &&
      memoPrefixes.some((prefix) => direct.memo.startsWith(prefix))
    ) {
      return direct;
    }
  }
  return [...state.ledger.postings].reverse().find((posting) => {
    const prefix = memoPrefixes.find((candidate) =>
      posting.memo.startsWith(candidate),
    );
    return (
      prefix !== undefined && memoAssetId(posting.memo, prefix) === assetId
    );
  });
}

/** One account leg of a posting, or zero when the leg is absent. */
function postingLegCents(
  posting: LedgerPosting,
  accountId: string,
  direction: 'debit' | 'credit',
): number {
  return (
    posting.entries.find(
      (entry) => entry.accountId === accountId && entry.direction === direction,
    )?.amountCents ?? 0
  );
}

/**
 * Persists a parcel's acquisition basis and posts its sale gain to the
 * capital-gains account (reclassifying the ordinary-income credit when the
 * chart exposes one, else via the funds account so the ledger stays balanced).
 * The gain is re-derived from the persisted sale posting, basis and holding
 * period: `capitalGainCents` is never authority.
 */
export function postLandSaleGain(
  state: FarmState,
  clock: SimClock,
  input: {
    readonly parcelId: string;
    readonly costBasisCents: number;
    readonly capitalGainCents: number;
    readonly postingId?: string;
  },
): FarmState {
  if (
    !Number.isSafeInteger(input.costBasisCents) ||
    input.costBasisCents < 0 ||
    !Number.isSafeInteger(input.capitalGainCents) ||
    input.capitalGainCents < 0
  ) {
    throw new RangeError(
      'land basis and gain must be non-negative whole cents',
    );
  }
  const marker = `${LAND_SALE_TAX_PREFIX}${input.postingId ?? input.parcelId}`;
  const applications = state.programsState?.applications ?? [];
  if (applications.includes(marker)) return state;
  const posting = findSalePosting(
    state,
    [LAND_SALE_MEMO_PREFIX],
    input.parcelId,
    input.postingId,
  );
  // No persisted sale means no capital treatment: the caller's gain label is
  // never authority on its own.
  if (posting === undefined) return state;
  const recordedGainCents = postingLegCents(posting, 'other_income', 'credit');
  const saleBasisCents = postingLegCents(posting, 'land', 'credit');
  const proceedsCents = saleBasisCents + recordedGainCents;
  const funds = state.programsState?.funds ?? {};
  const persistedBasisCents =
    funds[taxBasisKey(landBasisKey(input.parcelId))] ??
    funds[landBasisKey(input.parcelId)];
  const persistedBasisIsValid =
    persistedBasisCents !== undefined &&
    Number.isSafeInteger(persistedBasisCents) &&
    persistedBasisCents >= 0;
  const basisCents =
    persistedBasisIsValid && persistedBasisCents !== undefined
      ? persistedBasisCents
      : saleBasisCents;
  const economicGainCents = Math.max(0, proceedsCents - basisCents);
  const capitalGainCents = heldLongEnoughForCapitalGain(
    state,
    input.parcelId,
    posting.tick,
  )
    ? Math.min(recordedGainCents, economicGainCents)
    : 0;
  let ledger = state.ledger;
  if (
    capitalGainCents > 0 &&
    ledger.accounts.some(
      (account) => account.accountId === CAPITAL_GAINS_ACCOUNT_ID,
    )
  ) {
    ledger = postLedgerEntry(
      ledger,
      clock,
      `Land sale capital gain ${input.parcelId}`,
      [
        {
          accountId: 'other_income',
          direction: 'debit',
          amountCents: capitalGainCents,
        },
        {
          accountId: CAPITAL_GAINS_ACCOUNT_ID,
          direction: 'credit',
          amountCents: capitalGainCents,
        },
      ],
    );
  }
  const next: FarmState = {
    ...state,
    ledger,
    finance: {
      ...state.finance,
      cashCents: accountBalanceCents(ledger, 'cash'),
    },
    programsState: {
      applications: [...applications, marker],
      funds: {
        ...funds,
        [landBasisKey(input.parcelId)]: basisCents,
        ...(capitalGainCents > 0
          ? {
              [CAPITAL_GAINS_ACCOUNT_ID]:
                capitalGainsAccountCents(state) + capitalGainCents,
            }
          : {}),
      },
    },
  };
  if (capitalGainCents <= 0) return next;
  return {
    ...next,
    notices: [
      ...state.notices,
      {
        id: `NOTICE-CAPITAL-GAIN-${marker}`,
        day: clock.day,
        yearIndex: clock.yearIndex,
        phase: clock.phase,
        code: 'CAPITAL_GAIN_RECORDED',
        message: `Land sale ${input.parcelId}: basis ${basisCents}c, gain ${capitalGainCents}c posted to ${CAPITAL_GAINS_ACCOUNT_ID}`,
      },
    ],
  };
}

/** Marker prefix for tax-processed machine/structure disposals. */
export const ASSET_SALE_TAX_PREFIX = 'asset_sale_tax:';

/** Posts an equipment/structure disposal gain to the capital-gains account. */
function postAssetDisposalGain(
  state: FarmState,
  clock: SimClock,
  input: {
    readonly assetId: string;
    readonly costBasisCents: number;
    readonly capitalGainCents: number;
    readonly postingId?: string;
  },
): FarmState {
  if (
    !Number.isSafeInteger(input.costBasisCents) ||
    input.costBasisCents < 0 ||
    !Number.isSafeInteger(input.capitalGainCents) ||
    input.capitalGainCents < 0
  ) {
    throw new RangeError(
      'asset basis and gain must be non-negative whole cents',
    );
  }
  const marker = `${ASSET_SALE_TAX_PREFIX}${input.postingId ?? input.assetId}`;
  const applications = state.programsState?.applications ?? [];
  if (applications.includes(marker)) return state;
  const posting = findSalePosting(
    state,
    ASSET_SALE_MEMO_PREFIXES,
    input.assetId,
    input.postingId,
  );
  // The caller's gain label is never authority: only a persisted disposal
  // posting can establish a capital gain.
  if (posting === undefined) return state;
  const recordedGainCents = postingLegCents(posting, 'other_income', 'credit');
  const assetCreditCents =
    postingLegCents(posting, 'equipment', 'credit') +
    postingLegCents(posting, 'structures', 'credit');
  const lossDebitCents =
    postingLegCents(posting, 'equipment_disposal_loss', 'debit') +
    postingLegCents(posting, 'losses', 'debit');
  const cashProceedsCents = postingLegCents(posting, 'cash', 'debit');
  const proceedsCents =
    cashProceedsCents > 0
      ? cashProceedsCents
      : Math.max(0, assetCreditCents + recordedGainCents - lossDebitCents);
  const funds = state.programsState?.funds ?? {};
  const persistedBasisCents = funds[taxBasisKey(input.assetId)];
  const persistedBasisIsValid =
    persistedBasisCents !== undefined &&
    Number.isSafeInteger(persistedBasisCents) &&
    persistedBasisCents >= 0;
  const basisCents =
    persistedBasisIsValid && persistedBasisCents !== undefined
      ? persistedBasisCents
      : assetCreditCents;
  const economicGainCents = Math.max(0, proceedsCents - basisCents);
  const capitalGainCents = heldLongEnoughForCapitalGain(
    state,
    input.assetId,
    posting.tick,
  )
    ? Math.min(recordedGainCents, economicGainCents)
    : 0;
  let ledger = state.ledger;
  if (capitalGainCents > 0) {
    ledger = postLedgerEntry(
      ledger,
      clock,
      `Asset sale capital gain ${input.assetId}`,
      [
        {
          accountId: 'other_income',
          direction: 'debit',
          amountCents: capitalGainCents,
        },
        {
          accountId: CAPITAL_GAINS_ACCOUNT_ID,
          direction: 'credit',
          amountCents: capitalGainCents,
        },
      ],
    );
  }
  return {
    ...state,
    ledger,
    finance: {
      ...state.finance,
      cashCents: accountBalanceCents(ledger, 'cash'),
    },
    programsState: {
      applications: [...applications, marker],
      funds: {
        ...funds,
        ...(capitalGainCents > 0
          ? {
              [CAPITAL_GAINS_ACCOUNT_ID]:
                capitalGainsAccountCents(state) + capitalGainCents,
            }
          : {}),
      },
    },
    notices:
      capitalGainCents <= 0
        ? state.notices
        : [
            ...state.notices,
            {
              id: `NOTICE-ASSET-CAPITAL-GAIN-${marker}`,
              day: clock.day,
              yearIndex: clock.yearIndex,
              phase: clock.phase,
              code: 'CAPITAL_GAIN_RECORDED',
              message: `Asset ${input.assetId}: basis ${basisCents}c, gain ${capitalGainCents}c posted to ${CAPITAL_GAINS_ACCOUNT_ID}`,
            },
          ],
  };
}

/** Appends a notice once per id so a repeated Night pass cannot duplicate it. */
function withNoticeOnce(
  state: FarmState,
  notice: FarmState['notices'][number],
): FarmState {
  if (state.notices.some((existing) => existing.id === notice.id)) return state;
  return { ...state, notices: [...state.notices, notice] };
}

/** Recorded basis for a disposing asset, resolving machine/catalog aliases. */
function recordedBasisForSale(state: FarmState, assetId: string): number {
  const funds = state.programsState?.funds ?? {};
  for (const alias of assetAliasIds(state, assetId)) {
    const value = funds[taxBasisKey(alias)];
    if (value !== undefined && Number.isFinite(value) && value > 0) {
      return value;
    }
  }
  return 0;
}

/** Applies tax treatment to unprocessed machine/structure sale postings. */
export function applyPendingAssetSaleGains(
  state: FarmState,
  clock: SimClock,
): FarmState {
  let next = state;
  for (const posting of state.ledger.postings) {
    const prefix = ASSET_SALE_MEMO_PREFIXES.find((candidate) =>
      posting.memo.startsWith(candidate),
    );
    if (prefix === undefined) continue;
    const marker = `${ASSET_SALE_TAX_PREFIX}${posting.id}`;
    if ((next.programsState?.applications ?? []).includes(marker)) continue;
    const assetId = posting.memo.slice(prefix.length).split(' ')[0] ?? '';
    if (assetId.length === 0) continue;
    const basisCents = recordedBasisForSale(next, assetId);
    if (!(basisCents > 0)) {
      // No basis means no provable capital gain. The sale's other-income
      // credit stays ordinary (and taxed); mark it settled as ordinary and
      // surface the gap instead of silently skipping it.
      next = withApplications(next, [
        ...(next.programsState?.applications ?? []),
        marker,
      ]);
      next = withNoticeOnce(next, {
        id: `NOTICE-ASSET-BASIS-MISSING-${posting.id}`,
        day: clock.day,
        yearIndex: clock.yearIndex,
        phase: clock.phase,
        code: 'BASIS_MISSING',
        message: `Asset sale ${assetId} has no recorded acquisition basis; its gain stays in ordinary income`,
      });
      continue;
    }
    const gainCents =
      posting.entries.find(
        (entry) =>
          entry.accountId === 'other_income' && entry.direction === 'credit',
      )?.amountCents ?? 0;
    next = postAssetDisposalGain(next, clock, {
      assetId,
      costBasisCents: basisCents,
      capitalGainCents: landSaleGainCents(basisCents + gainCents, basisCents),
      postingId: posting.id,
    });
    // The asset has left the fleet: retire its basis once the disposal has
    // been classified so it cannot inflate a later year's allowance.
    next = clearPurchaseBasis(next, assetId);
  }
  return next;
}

/** Applies tax treatment to land-sale postings that have not been processed. */
export function applyPendingLandSaleGains(
  state: FarmState,
  clock: SimClock,
): FarmState {
  let next = state;
  for (const posting of state.ledger.postings) {
    if (!posting.memo.startsWith(LAND_SALE_MEMO_PREFIX)) continue;
    const marker = `${LAND_SALE_TAX_PREFIX}${posting.id}`;
    if ((next.programsState?.applications ?? []).includes(marker)) continue;
    const parcelId =
      posting.memo.slice(LAND_SALE_MEMO_PREFIX.length).split(' ')[0] ??
      'unknown';
    const basisCents =
      posting.entries.find(
        (entry) => entry.accountId === 'land' && entry.direction === 'credit',
      )?.amountCents ?? 0;
    const gainCents =
      posting.entries.find(
        (entry) =>
          entry.accountId === 'other_income' && entry.direction === 'credit',
      )?.amountCents ?? 0;
    if (basisCents <= 0) {
      // The land credit is the persisted sale basis; without it there is no
      // provable gain. Keep the other-income credit ordinary, mark it
      // settled, and disclose.
      next = withApplications(next, [
        ...(next.programsState?.applications ?? []),
        marker,
      ]);
      next = withNoticeOnce(next, {
        id: `NOTICE-LAND-BASIS-MISSING-${posting.id}`,
        day: clock.day,
        yearIndex: clock.yearIndex,
        phase: clock.phase,
        code: 'BASIS_MISSING',
        message: `Land sale ${parcelId} has no recorded basis; its gain stays in ordinary income`,
      });
      continue;
    }
    next = postLandSaleGain(next, clock, {
      parcelId,
      costBasisCents: basisCents,
      capitalGainCents: gainCents,
      postingId: posting.id,
    });
  }
  return next;
}
