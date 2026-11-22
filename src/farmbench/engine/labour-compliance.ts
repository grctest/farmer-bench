/**
 * Farm-employment compliance filings and PPE provisioning.
 *
 * Filings are bounded records with deadlines and priced late penalties; PPE
 * stock reduces the hazard rate for dangerous work. All state is additive and
 * optional, so runs that never file or buy PPE remain byte-identical.
 */
import type { SimClock } from './clock.ts';
import { compliancePenaltyCents } from './compliance-system.ts';
import { accountBalanceCents, postLedgerEntry } from './ledger.ts';
import type { FarmState } from './state/types.ts';

/**
 * Recognised employment filings.
 *
 * Everyone on the farm is assumed to be of full working age, so there are no
 * child-labour duties or age-gated work rules to model.
 */
export const LABOUR_FILING_IDS = [
  'minimum_wage_report',
  'guest_worker_plan',
] as const;

/** One employment filing id. */
export type LabourFilingId = (typeof LABOUR_FILING_IDS)[number];

/** Published filing requirement. */
export interface LabourFilingRequirement {
  readonly id: LabourFilingId;
  readonly name: string;
  readonly dueDay: number;
  readonly dailyPenaltyCents: number;
  readonly penaltyCapCents: number;
}

export const LABOUR_FOLLOW_UP_DAYS = 2;

export function labourFollowUpPenaltyCents(
  requirement: LabourFilingRequirement,
): number {
  return Math.min(
    requirement.penaltyCapCents,
    requirement.dailyPenaltyCents * LABOUR_FOLLOW_UP_DAYS,
  );
}

/** Provisional filing deadlines and penalties (source register tracked). */
// @lat: [[compliance-trade#Compliance and trade integrity#Compliance filings]]
export const LABOUR_FILING_REQUIREMENTS: readonly LabourFilingRequirement[] = [
  {
    id: 'minimum_wage_report',
    name: 'Minimum-wage wage record',
    dueDay: 60,
    dailyPenaltyCents: 1500,
    penaltyCapCents: 45000,
  },
  {
    id: 'guest_worker_plan',
    name: 'Seasonal guest-worker plan',
    dueDay: 120,
    dailyPenaltyCents: 2000,
    penaltyCapCents: 50000,
  },
];

/** One filed employment record. */
export interface LabourFilingRecord {
  readonly id: string;
  readonly filingId: LabourFilingId;
  readonly yearIndex: number;
  readonly filedDay: number;
  readonly lateDays: number;
  readonly penaltyCents: number;
  readonly penalizedYears: readonly number[];
}

/** One PPE stock line. */
export interface PPEStock {
  readonly ppeId: string;
  readonly quantity: number;
}

/** Labour compliance and PPE state. */
export interface LabourComplianceState {
  readonly filings: readonly LabourFilingRecord[];
  readonly ppe: readonly PPEStock[];
}

/** Upper bounds for bounded collections. */
export const MAX_LABOUR_FILINGS = 30;
export const MAX_PPE_LINES = 12;

/** Extended-systems augmentation (additive and optional). */
declare module './state/types.ts' {
  interface ExtendedSystemsState {
    readonly labourCompliance?: LabourComplianceState;
  }
}

/** True when a string names a published employment filing. */
export function isLabourFilingId(value: string): value is LabourFilingId {
  return (LABOUR_FILING_IDS as readonly string[]).includes(value);
}

/** Published PPE items with their hazard discounts. */
export const PPE_PROFILES: Readonly<
  Record<
    string,
    {
      readonly label: string;
      readonly costCents: number;
      readonly hazardFactor: number;
    }
  >
> = {
  respirator: { label: 'Respirator', costCents: 4500, hazardFactor: 0.5 },
  gloves: { label: 'Chemical gloves', costCents: 1200, hazardFactor: 0.8 },
  goggles: { label: 'Eye protection', costCents: 900, hazardFactor: 0.85 },
  hearing: { label: 'Hearing protection', costCents: 1500, hazardFactor: 0.9 },
};

/** Hazard multiplier from PPE stock; 1 when none issued. */
export function ppeHazardFactor(state: FarmState): number {
  const stock = state.extendedSystems?.labourCompliance?.ppe ?? [];
  if (stock.length === 0) return 1;
  let factor = 1;
  for (const line of stock) {
    const profile = PPE_PROFILES[line.ppeId];
    if (line.quantity > 0 && profile !== undefined) {
      factor = Math.min(factor, profile.hazardFactor);
    }
  }
  return factor;
}

/** Files one employment record, pricing lateness at filing time. */
export function fileLabourFiling(
  state: FarmState,
  filingId: LabourFilingId,
  clock: SimClock,
):
  | {
      readonly ok: true;
      readonly state: FarmState;
      readonly penaltyCents: number;
    }
  | {
      readonly ok: false;
      readonly code: string;
    } {
  const requirement = LABOUR_FILING_REQUIREMENTS.find(
    (entry) => entry.id === filingId,
  );
  if (requirement === undefined) return { ok: false, code: 'UNKNOWN_PROGRAM' };
  const compliance = state.extendedSystems?.labourCompliance;
  const filings = compliance?.filings ?? [];
  if (filings.length >= MAX_LABOUR_FILINGS) {
    return { ok: false, code: 'RECORD_CAP_EXCEEDED' };
  }
  if (
    filings.some(
      (entry) =>
        entry.filingId === filingId && entry.yearIndex === clock.yearIndex,
    )
  ) {
    return { ok: false, code: 'ALREADY_FILED' };
  }
  const lateDays = Math.max(0, clock.day - requirement.dueDay);
  const penaltyCents = compliancePenaltyCents(
    lateDays,
    requirement.dailyPenaltyCents,
    requirement.penaltyCapCents,
  );
  const ledger =
    penaltyCents === 0
      ? state.ledger
      : postLedgerEntry(
          state.ledger,
          clock,
          `Late labour filing: ${filingId}`,
          [
            {
              accountId: 'fines',
              direction: 'debit',
              amountCents: penaltyCents,
            },
            {
              accountId: 'cash',
              direction: 'credit',
              amountCents: penaltyCents,
            },
          ],
        );
  const record: LabourFilingRecord = {
    id: `LABOURFILING-${clock.yearIndex}-${filingId}`,
    filingId,
    yearIndex: clock.yearIndex,
    filedDay: clock.day,
    lateDays,
    penaltyCents,
    penalizedYears: [],
  };
  return {
    ok: true,
    penaltyCents,
    state: {
      ...state,
      ledger,
      finance: {
        ...state.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
      extendedSystems: {
        ...state.extendedSystems,
        labourCompliance: {
          filings: [...filings, record],
          ppe: compliance?.ppe ?? [],
        },
      },
    },
  };
}

/** Charges a bounded once-per-year follow-up penalty on a late filing. */
export function advanceLabourComplianceNight(state: FarmState): FarmState {
  const compliance = state.extendedSystems?.labourCompliance;
  if (compliance === undefined) return state;
  let ledger = state.ledger;
  let financeCashCents = state.finance.cashCents;
  const filings = compliance.filings.map((record) => {
    const requirement = LABOUR_FILING_REQUIREMENTS.find(
      (entry) => entry.id === record.filingId,
    );
    if (
      requirement === undefined ||
      record.filedDay <= requirement.dueDay ||
      record.penalizedYears.includes(state.clock.yearIndex)
    ) {
      return record;
    }
    const penaltyCents = labourFollowUpPenaltyCents(requirement);
    if (penaltyCents === 0) return record;
    ledger = postLedgerEntry(
      ledger,
      state.clock,
      `Overdue labour filing: ${record.filingId}`,
      [
        { accountId: 'fines', direction: 'debit', amountCents: penaltyCents },
        {
          accountId: 'cash',
          direction: 'credit',
          amountCents: penaltyCents,
        },
      ],
    );
    financeCashCents = accountBalanceCents(ledger, 'cash');
    return {
      ...record,
      penalizedYears: [...record.penalizedYears, state.clock.yearIndex],
    };
  });
  return {
    ...state,
    ledger,
    finance: { ...state.finance, cashCents: financeCashCents },
    extendedSystems: {
      ...state.extendedSystems,
      labourCompliance: { ...compliance, filings },
    },
  };
}

/** Buys PPE stock for the farm. */
export function buyPPE(
  state: FarmState,
  ppeId: string,
  quantity: number,
  clock: SimClock,
):
  | { readonly ok: true; readonly state: FarmState; readonly costCents: number }
  | {
      readonly ok: false;
      readonly code: string;
    } {
  const profile = PPE_PROFILES[ppeId];
  if (
    profile === undefined ||
    !Number.isSafeInteger(quantity) ||
    quantity < 1
  ) {
    return { ok: false, code: 'VALIDATION_ERROR' };
  }
  const compliance = state.extendedSystems?.labourCompliance;
  const stock = compliance?.ppe ?? [];
  if (stock.length >= MAX_PPE_LINES) {
    return { ok: false, code: 'RECORD_CAP_EXCEEDED' };
  }
  const costCents = profile.costCents * quantity;
  if (state.finance.cashCents < costCents) {
    return { ok: false, code: 'INSUFFICIENT_FUNDS' };
  }
  const index = stock.findIndex((line) => line.ppeId === ppeId);
  const nextStock: PPEStock[] =
    index < 0
      ? [...stock, { ppeId, quantity }]
      : stock.map((line, lineIndex) =>
          lineIndex === index
            ? { ...line, quantity: line.quantity + quantity }
            : line,
        );
  const ledger = postLedgerEntry(
    state.ledger,
    clock,
    `PPE purchase: ${profile.label}`,
    [
      { accountId: 'equipment', direction: 'debit', amountCents: costCents },
      { accountId: 'cash', direction: 'credit', amountCents: costCents },
    ],
  );
  return {
    ok: true,
    costCents,
    state: {
      ...state,
      ledger,
      finance: {
        ...state.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
      extendedSystems: {
        ...state.extendedSystems,
        labourCompliance: {
          filings: compliance?.filings ?? [],
          ppe: nextStock,
        },
      },
    },
  };
}
