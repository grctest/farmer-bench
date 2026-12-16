/**
 * Farm-employment compliance filings and PPE provisioning.
 *
 * Filings are bounded records with deadlines and priced late penalties; PPE
 * stock reduces the hazard rate for dangerous work. All state is additive and
 * optional, so runs that never file or buy PPE remain byte-identical.
 */
import { uniqueNoticeId } from '../core/ids.ts';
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
  'pesticide_applicator_filing',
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

// @lat: [[compliance-trade#Compliance and trade integrity#Employment compliance and PPE]]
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
  {
    id: 'pesticide_applicator_filing',
    name: 'Pesticide applicator record (provisional estimate/low)',
    dueDay: 90,
    dailyPenaltyCents: 2000,
    penaltyCapCents: 60000,
  },
];

/** One priced obligation charged when a filing was never made. */
export interface LabourObligationRecord {
  readonly filingId: LabourFilingId;
  readonly yearIndex: number;
  readonly dueDay: number;
  readonly chargedCents: number;
}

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
  /** Once-per-year charges for obligations that were never filed. */
  readonly obligations?: readonly LabourObligationRecord[];
}

declare module './state/record-state.ts' {
  interface NoticeState {
    /** Tool that resolves the notice, when one exists. */
    readonly enablingTool?: string;
  }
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
  // Provisional estimate/low: applicator-only chemical respirator. Purpose:
  // pesticide handling needs a dedicated line, not generic hearing protection.
  // Sync: the spray activation gate reads this id; `buy_ppe` exposes it.
  applicator_respirator: {
    label: 'Chemical applicator respirator',
    costCents: 6500,
    hazardFactor: 0.35,
  },
  cut_gloves: {
    label: 'Cut-resistant gloves',
    costCents: 2800,
    hazardFactor: 0.6,
  },
  fall_harness: {
    label: 'Fall-protection harness',
    costCents: 12_000,
    hazardFactor: 1,
  },
};

/** Employed headcount that can be issued PPE. */
function ppeEligibleWorkers(state: FarmState): number {
  return state.labour?.workers.filter((worker) => worker.employed).length ?? 0;
}

/** Units of one PPE line that actually protect workers (one per employed hand). */
export function usablePPEQuantity(state: FarmState, line: PPEStock): number {
  const heads = Math.max(1, ppeEligibleWorkers(state));
  return Math.min(Math.max(0, Math.floor(line.quantity)), heads);
}

/**
 * Hazard multiplier from PPE stock; 1 when none is allocated.
 * Purpose: one respirator must not protect a whole crew, so the strongest
 * stocked line is scaled by how many hands it actually covers.
 * Owner: engine/labour-compliance. Sync: coverage is allocated units over
 * employed headcount, and the factor is `1 - coverage * (1 - best)`.
 */
export function ppeHazardFactor(state: FarmState): number {
  const stock = state.extendedSystems?.labourCompliance?.ppe ?? [];
  if (stock.length === 0) return 1;
  const heads = Math.max(1, ppeEligibleWorkers(state));
  let bestFactor = 1;
  let bestAllocated = 0;
  for (const line of stock) {
    const profile = PPE_PROFILES[line.ppeId];
    const allocated = usablePPEQuantity(state, line);
    if (profile === undefined || allocated <= 0) continue;
    if (profile.hazardFactor < bestFactor) {
      bestFactor = profile.hazardFactor;
      bestAllocated = allocated;
    } else if (profile.hazardFactor === bestFactor) {
      bestAllocated = Math.max(bestAllocated, allocated);
    }
  }
  if (bestFactor >= 1) return 1;
  const coverage = Math.min(1, bestAllocated / heads);
  return 1 - coverage * (1 - bestFactor);
}

/**
 * True when applicator respirator stock covers the working crew.
 * Purpose: a spray booking may not consume a machine/operator slot while the
 * pesticide-specific PPE is missing; a caller-declared `ppe` cannot substitute.
 * Owner: engine/labour-compliance. Sync: the id must remain a `PPE_PROFILES`
 * key and the quantity cap comes from `usablePPEQuantity`.
 */
export function sprayPPEStocked(state: FarmState): boolean {
  const stock = state.extendedSystems?.labourCompliance?.ppe ?? [];
  return stock.some(
    (line) =>
      line.ppeId === 'applicator_respirator' &&
      usablePPEQuantity(state, line) >= 1,
  );
}

export function flowerCutPPEStocked(state: FarmState): boolean {
  const stock = state.extendedSystems?.labourCompliance?.ppe ?? [];
  return stock.some(
    (line) =>
      line.ppeId === 'cut_gloves' && usablePPEQuantity(state, line) >= 1,
  );
}

/** Agent-visible PPE allocation and hazard summary. */
export function ppeStatus(state: FarmState): {
  readonly eligibleWorkers: number;
  readonly factor: number;
  readonly lines: readonly {
    readonly ppeId: string;
    readonly quantity: number;
    readonly allocated: number;
  }[];
} {
  const stock = state.extendedSystems?.labourCompliance?.ppe ?? [];
  return {
    eligibleWorkers: ppeEligibleWorkers(state),
    factor: ppeHazardFactor(state),
    lines: stock.map((line) => ({
      ppeId: line.ppeId,
      quantity: line.quantity,
      allocated: usablePPEQuantity(state, line),
    })),
  };
}

/** Total annual liability for a filing, disclosed at filing time. */
export function labourFilingAnnualLiabilityCents(
  requirement: LabourFilingRequirement,
  lateDays: number,
): number {
  const initial = compliancePenaltyCents(
    lateDays,
    requirement.dailyPenaltyCents,
    requirement.penaltyCapCents,
  );
  const followUp = lateDays > 0 ? labourFollowUpPenaltyCents(requirement) : 0;
  return Math.min(requirement.penaltyCapCents, initial + followUp);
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
      readonly priorChargedCents: number;
      readonly followUpCents: number;
      readonly annualLiabilityCents: number;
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
  const priorChargedCents =
    compliance?.obligations?.find(
      (obligation) =>
        obligation.filingId === filingId &&
        obligation.yearIndex === clock.yearIndex,
    )?.chargedCents ?? 0;
  const fullPenaltyCents = compliancePenaltyCents(
    lateDays,
    requirement.dailyPenaltyCents,
    requirement.penaltyCapCents,
  );
  const penaltyCents = Math.max(0, fullPenaltyCents - priorChargedCents);
  const followUpCents =
    lateDays > 0 ? labourFollowUpPenaltyCents(requirement) : 0;
  const annualLiabilityCents = Math.min(
    requirement.penaltyCapCents,
    priorChargedCents + penaltyCents + followUpCents,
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
    priorChargedCents,
    followUpCents,
    annualLiabilityCents,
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
          obligations: compliance?.obligations ?? [],
        },
      },
    },
  };
}

/** Charges bounded follow-ups and never-filed obligations, once per year. */
export function advanceLabourComplianceNight(state: FarmState): FarmState {
  const compliance = state.extendedSystems?.labourCompliance;
  if (compliance === undefined) return state;
  let ledger = state.ledger;
  const notices = [...state.notices];
  const charge = (memo: string, amountCents: number): void => {
    ledger = postLedgerEntry(ledger, state.clock, memo, [
      { accountId: 'fines', direction: 'debit', amountCents },
      { accountId: 'cash', direction: 'credit', amountCents },
    ]);
  };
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
    // The filing already priced the lateness. The follow-up is only the
    // uncovered remainder, so the two charges can never exceed the cap.
    const penaltyCents = Math.max(
      0,
      labourFollowUpPenaltyCents(requirement) - record.penaltyCents,
    );
    if (penaltyCents > 0) {
      charge(`Overdue labour filing: ${record.filingId}`, penaltyCents);
    }
    return {
      ...record,
      penalizedYears: [...record.penalizedYears, state.clock.yearIndex],
    };
  });
  const obligations = [...(compliance.obligations ?? [])];
  const applications = [...(state.programsState?.applications ?? [])];
  for (const requirement of LABOUR_FILING_REQUIREMENTS) {
    if (state.clock.day <= requirement.dueDay) continue;
    const filed = filings.some(
      (record) =>
        record.filingId === requirement.id &&
        record.yearIndex === state.clock.yearIndex,
    );
    if (filed) continue;
    const marker = `labour_filing_unfiled:${state.clock.yearIndex}:${requirement.id}`;
    if (applications.includes(marker)) continue;
    if (
      obligations.some(
        (record) =>
          record.filingId === requirement.id &&
          record.yearIndex === state.clock.yearIndex,
      )
    ) {
      continue;
    }
    const chargedCents = compliancePenaltyCents(
      state.clock.day - requirement.dueDay,
      requirement.dailyPenaltyCents,
      requirement.penaltyCapCents,
    );
    if (chargedCents <= 0) continue;
    charge(
      `Overdue unfiled labour obligation: ${requirement.id}`,
      chargedCents,
    );
    applications.push(marker);
    obligations.push({
      filingId: requirement.id,
      yearIndex: state.clock.yearIndex,
      dueDay: requirement.dueDay,
      chargedCents,
    });
    notices.push({
      id: uniqueNoticeId(
        `NOTICE-LABOUR-OBLIGATION-${state.clock.yearIndex}-${requirement.id}`,
        notices,
      ),
      day: state.clock.day,
      yearIndex: state.clock.yearIndex,
      phase: state.clock.phase,
      code: 'LABOUR_FILING_OVERDUE',
      message: `${requirement.name} was never filed: ${chargedCents} cents assessed once for the year. File now to settle the remaining late penalty.`,
      enablingTool: 'file_labour_compliance',
    });
  }
  return {
    ...state,
    ledger,
    notices,
    ...(applications.length === 0 && state.programsState === undefined
      ? {}
      : {
          programsState: {
            applications,
            funds: state.programsState?.funds ?? {},
          },
        }),
    finance: {
      ...state.finance,
      cashCents: accountBalanceCents(ledger, 'cash'),
    },
    extendedSystems: {
      ...state.extendedSystems,
      labourCompliance: { ...compliance, filings, obligations },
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
  | {
      readonly ok: true;
      readonly state: FarmState;
      readonly costCents: number;
      readonly usefulQuantity: number;
    }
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
  const index = stock.findIndex((line) => line.ppeId === ppeId);
  // The cap bounds distinct lines, not units: a merge into a stocked line adds
  // no line and must stay allowed when the list is full.
  if (index < 0 && stock.length >= MAX_PPE_LINES) {
    return { ok: false, code: 'RECORD_CAP_EXCEEDED' };
  }
  const costCents = profile.costCents * quantity;
  if (state.finance.cashCents < costCents) {
    return { ok: false, code: 'INSUFFICIENT_FUNDS' };
  }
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
    usefulQuantity: Math.min(quantity, Math.max(1, ppeEligibleWorkers(state))),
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
          obligations: compliance?.obligations ?? [],
        },
      },
    },
  };
}
