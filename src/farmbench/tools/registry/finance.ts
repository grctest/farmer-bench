/** Defines agent tools for financial decisions, cooperative equity, and lending. */

import { namedLenderFromCatalog } from '../../catalog/finance.ts';
import { absoluteRunDay } from '../../core/calendar.ts';
import { errorMessage, FarmBenchError } from '../../core/errors.ts';
import { uniqueNoticeId } from '../../core/ids.ts';
import {
  ancillaryDominanceGuard,
  ancillaryIncomeCents,
  cappedAncillaryIncomeCents,
  customWorkLateLiabilityCents,
  customWorkStandingHit,
  offFarmWageCents,
  ownerHourConflict,
  phaseAncillaryCapCents,
  SEASON_ANCILLARY_CAP_CENTS,
  seasonAncillaryRemainingCents,
} from '../../engine/ancillary-income.ts';
import {
  commercialDenialReason,
  FSA_CALIBRATED_RULES,
  FSA_ELECTION_WINDOWS,
  fsaElectionDeadlineFor,
} from '../../engine/calibrated-finance.ts';
import { certificationOrdinal } from '../../engine/certifications.ts';
import { adjustNeighbourStanding } from '../../engine/community.ts';
import {
  COMPLIANCE_FILED_PREFIX,
  complianceFiledDay,
  complianceFiledKey,
} from '../../engine/compliance.ts';
import {
  COOP_CALL_DEFERRAL_CAP,
  COOP_CALL_DEFERRALS_KEY_PREFIX,
  COOP_DEPARTURE_STANDING_PENALTY,
  COOP_EQUITY_HAIRCUT_PCT,
  COOP_NEIGHBOUR_ID,
  COOP_REJOIN_COOLDOWN_DAYS,
  coopCallDeferrals,
  coopDaysSinceDeparture,
  coopDeparture,
  coopEquityValueCents,
  membershipShareCents,
} from '../../engine/coop.ts';
import {
  COOP_CAPITAL_CALL_KIND,
  COOP_FAILURE_PREFIX,
  coopCallDebtKey,
  coopCapitalCallTerms,
  coopDefaultExposure,
  coopMembershipActive,
  outstandingCoopCallDebtCents,
  settleDefaultedCoopCallPayables,
} from '../../engine/coop-system.ts';
import {
  COVENANT_COLLATERAL_SALE_MARKER,
  COVENANT_NEW_DEBT_MARKER,
  CREDIT_DISBURSEMENT_KIND,
  CREDIT_RATE_TENOR_ARG_KEYS,
  commercialDenialOnRecord,
  creditDecision,
  creditLastApplicationDay,
  creditProcessingLagDays,
  creditProductAvailable,
  creditRateBps,
  creditRatingFromApplications,
  creditSettlementDay,
  DEFAULT_PRIME_PCT,
  EMERGENCY_MICRO_ANNUAL_EQUIVALENT_BPS,
  EMERGENCY_MICRO_ANNUAL_EQUIVALENT_PCT,
  EMERGENCY_MICRO_LOAN_CAP_CENTS,
  EMERGENCY_MICRO_PERIOD_DAYS,
  EMERGENCY_MICRO_PERIOD_PCT,
  emergencyMicroDistressReason,
  emergencyMicroLoanDrawCents,
  hasCovenantMarker,
  hasPendingCreditDisbursement,
  isCreditProduct,
  lenderStandingTermFactor,
  openEmergencyMicroLoan,
  pledgedCollateralHeadroomCents,
  withCovenantMarker,
  withoutCovenantMarker,
} from '../../engine/credit.ts';
import { farmAcreageForAid } from '../../engine/disaster-aid.ts';
import { upcomingObligationItems } from '../../engine/finance/obligations-night.ts';
import { operatingLineRateBps } from '../../engine/finance/lending-night.ts';
import {
  applyCustomWorkStandingHit,
  borrowOperatingLine,
  customOfferCountKey,
  customWorkCompletionKey,
  isCustomWorkSettled,
  MAX_CUSTOM_OFFERS_PER_YEAR,
  postCustomWorkLateLiability,
  repayOperatingLine,
  repayTermLoan,
  requestEmergencyMicro,
  termLoanRepaidKey,
} from '../../engine/finance.ts';
import { ANCILLARY_DOMINANCE_NOTICE_CODE } from '../../engine/finance-system.ts';
import { buildCashFlowReport } from '../../engine/financial-report.ts';
import { fsaPaymentCents, fsaPaymentReadout } from '../../engine/fsa.ts';
import {
  accountBalanceCents,
  hasLedgerOnceKey,
  postLedgerEntry,
} from '../../engine/ledger.ts';
import {
  borrowingBaseCents,
  borrowingBaseFromState,
  COLLATERAL_PLEDGE_PREFIX,
  COVENANT_CHECK_DAY,
  covenantBreached,
  covenantInputsFromState,
  covenantResults,
  deriveCollateralFunds,
  hasLienPayoff,
  hasLienRelease,
  isCollateralPledged,
  type LenderReadoutExtras,
  lenderFiledDocuments,
  lenderLineLimitCents,
  lenderLineSpreadPts,
  lenderPackageStatus,
  lenderReadoutExtras,
  lenderReviewWindowOpen,
  lenderStandingBand,
  OPERATING_LINE_DUE_DAY,
  openCovenantBreaches,
  operatingLineLimit,
  operatingLineRollover,
  REFINANCE_FEE_PCT,
  REFINANCE_RATE_STEP_UP_BPS,
  resolveCollateralValueCents,
} from '../../engine/lender.ts';
import {
  acreageReportDayFor,
  acreageReportKey,
  FSA_ACREAGE_REPORT_DEADLINE_DAY,
  FSA_PAYMENT_DAY,
  FSA_SPOT_CHECK_CODE,
  fsaCropKey,
  fsaProgramYearIndexFor,
  fsaReceivableValuation,
  parseAcreageReportKey,
} from '../../engine/programs.ts';
import {
  getReputationScore,
  LENDER_REPUTATION_KEY,
} from '../../engine/reputation.ts';
import {
  bankruptcyReason,
  computeNav,
  terminalSettlementPayout,
} from '../../engine/scoring.ts';
import type { FarmState } from '../../engine/state/types.ts';
import {
  completeUpkeepItem,
  deferUpkeepItem,
  UPKEEP_CATEGORIES,
  type UpkeepCategory,
  type UpkeepItem,
  upkeepDebtByCategory,
  upkeepDebtLevels,
  upkeepReserve,
} from '../../engine/upkeep.ts';
import { compareUpkeepLedgers } from '../../engine/upkeep-compare.ts';
import {
  asRecord,
  numberArg,
  type OrderedToolDefinition,
  stringArg,
  stringArgAny,
} from '../registry-types.ts';
import { deadlineObservation } from '../work-order-planning.ts';
import { financeCreditToolEntries } from './finance-credit.ts';
import { financeFilingsToolEntries } from './finance-filings.ts';
import { financeTaxToolEntries } from './finance-tax.ts';
import { schemaWithExtraArgs } from './schema-extras.ts';

/** Owner hours available for ancillary work on a normal day. */
const OWNER_ANCILLARY_HOURS_AVAILABLE = 12;

/** Tool code for custom-work income with no completed machine work behind it. */
export const NO_WORK_EVIDENCE = 'NO_WORK_EVIDENCE';

/** Evidence that a hired-out machine actually performed harvest work. */
export interface HarvestWorkEvidence {
  readonly ok: boolean;
  readonly orderId?: string;
  readonly machineId?: string;
  readonly hours: number;
}

// @lat: [[enterprise-economics#Enterprise economics#Ancillary income]]
/**
 * Finds a completed, machine-bound harvest work order as work evidence: a
 * posted custom-work offer alone cannot pay, and the harvester must have left
 * the yard. Reads work-order truth (persisted `lastMachineId`,
 * `lastProgressHours`), never caller hours.
 */
export function completedHarvestWorkEvidence(
  state: FarmState,
  input: Record<string, unknown> = {},
): HarvestWorkEvidence {
  const requestedOrderId =
    stringArgAny(input, 'workOrderId', 'work_order_id') || undefined;
  const requestedMachineId =
    stringArgAny(input, 'machineId', 'machine_id') || undefined;
  for (const order of state.workOrders) {
    if (order.operation !== 'harvest' || order.status !== 'complete') continue;
    if (requestedOrderId !== undefined && order.id !== requestedOrderId) {
      continue;
    }
    const machineId = order.machineId ?? order.lastMachineId ?? undefined;
    if (machineId === undefined || machineId === null) continue;
    if (requestedMachineId !== undefined && machineId !== requestedMachineId) {
      continue;
    }
    const hours = Math.max(0, order.lastProgressHours ?? 0);
    if (
      order.progressPct >= 100 ||
      hours > 0 ||
      typeof order.lastProgressTick === 'number'
    ) {
      return { ok: true, orderId: order.id, machineId, hours };
    }
  }
  return { ok: false, hours: 0 };
}

/**
 * Scope of the cash-flow projection: known payables and cash on hand only.
 * Receivables and scheduled income are not modeled, so a payables-only
 * balance must never be mistaken for a full forecast.
 */
const CASH_FLOW_PROJECTION_BASIS = 'payables_only' as const;

/** Hypothetical lender inputs honored only when `whatIf` is true. */
const LENDER_WHAT_IF_ARG_KEYS = [
  'receivablesCents',
  'inventoryCents',
  'haircutPct',
  'debtCents',
  'ebitdaCents',
  'maxRatio',
  'filedDocuments',
  'day',
  'openBreaches',
  'tierCapCents',
  'rating',
  'guaranteePct',
  'guaranteedAmountCents',
] as const;

/** Named compliance and certification terms inside an obligations horizon. */
function upcomingNamedDeadlines(
  state: FarmState,
  horizonDays: number,
): {
  readonly id: string;
  readonly dueDay: number;
  readonly enablingTool: string;
}[] {
  const day = state.clock.day;
  const deadlines: { id: string; dueDay: number; enablingTool: string }[] = [];
  const add = (id: string, dueDay: number, enablingTool: string) => {
    if (dueDay >= day && dueDay - day <= horizonDays) {
      deadlines.push({ id, dueDay, enablingTool });
    }
  };
  add('fsa_election', fsaElectionDeadlineFor(state.clock.day), 'apply_grant');
  add(
    'fsa_acreage_report',
    FSA_ACREAGE_REPORT_DEADLINE_DAY,
    'file_acreage_report',
  );
  add('fsa_payment', FSA_PAYMENT_DAY, 'close_program_documents');
  // The operating-line deadlines apply whenever a line exists - a granted
  // limit or outstanding operating debt - not only when term loans exist.
  if (state.finance.operatingLineCents > 0 || state.finance.debtCents > 0) {
    add('line_due', OPERATING_LINE_DUE_DAY, 'get_lender_status');
    add('covenant_check', COVENANT_CHECK_DAY, 'get_lender_status');
  }
  if ((state.finance.termLoans ?? []).length > 0) {
    for (const loan of state.finance.termLoans ?? []) {
      if (loan.dueYearIndex !== state.clock.yearIndex) continue;
      add(`loan_due:${loan.id}`, loan.dueDay, 'get_lender_status');
    }
  }
  for (const position of state.options?.positions ?? []) {
    if (position.status !== 'open') continue;
    if (position.expiresYearIndex !== state.clock.yearIndex) continue;
    add(`option_expiry:${position.id}`, position.expiresDay, 'settle_option');
  }
  for (const position of state.market?.positions ?? []) {
    if (position.expiryYearIndex !== state.clock.yearIndex) continue;
    add(`futures_expiry:${position.id}`, position.expiryDay, 'close_position');
  }
  for (const contract of state.market?.contracts ?? []) {
    if (contract.deliveryYearIndex !== state.clock.yearIndex) continue;
    if (contract.status === 'settled') continue;
    add(
      `contract_delivery:${contract.id}`,
      contract.deliveryDay,
      'get_contract_terms',
    );
  }
  for (const notice of state.notices) {
    if (notice.code !== 'CONTRACT_DEFAULT') continue;
    add(
      `contract_appeal:${notice.id}`,
      Math.min(365, notice.day + 30),
      'appeal_contract_default',
    );
  }
  for (const application of state.extendedSystems?.certifications
    ?.applications ?? []) {
    if (application.certifiedAt === undefined) continue;
    const expiry = certificationOrdinal(application.certifiedAt) + 365;
    const dueDay = expiry - state.clock.yearIndex * 365;
    if (dueDay >= 1 && dueDay <= 365) {
      add(
        `certification_expiry:${application.certificationId}`,
        dueDay,
        'get_certifications',
      );
    }
  }
  return deadlines;
}

const guardedFinanceCreditToolEntries: readonly OrderedToolDefinition[] =
  financeCreditToolEntries.map((entry) =>
    entry.tool.name === 'request_credit'
      ? {
          order: entry.order,
          tool: {
            ...entry.tool,
            invoke: (state, args, context) => {
              const product = stringArg(asRecord(args), 'product');
              if (
                hasPendingCreditDisbursement(
                  state.scheduled,
                  product.length > 0 ? product : undefined,
                )
              ) {
                return {
                  state,
                  code: 'DUPLICATE_FINANCING',
                  data: {
                    code: 'DUPLICATE_FINANCING',
                    product,
                    reason: 'a credit disbursement is already pending',
                    pendingIds: state.scheduled
                      .filter((item) => item.kind === CREDIT_DISBURSEMENT_KIND)
                      .map((item) => item.id),
                    enablingTool: 'get_credit_status',
                  },
                };
              }
              return entry.tool.invoke(state, args, context);
            },
          },
        }
      : entry,
  );

// @lat: [[tool-catalog#Tool catalog#Money and risk#Finance and credit]]
// @lat: [[tool-domains#Tool domains#Registry groups]]
// @lat: [[catalog#Catalogs and run configuration#Catalog bundle]]
/** Shared finance tool entries constant used across finance calculations. */
export const financeToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 20,
    tool: {
      name: 'borrow_operating_line',
      domain: 'finance',
      action: 'borrow',
      phase: 'M/A/E',
      description:
        "Borrow against the operating line. A draw ceiling persisted by the filed lender package is honoured. Lender consent may be requested with consent:true and is granted only when this year's package is complete, no covenant is open and the rating is not D.",
      inputSchema: schemaWithExtraArgs('borrow_operating_line', 'finance', {
        consent: { type: 'boolean' },
      }),
      invoke: (state, args) => {
        const input = asRecord(args);
        // The provider schema advertises the `amount` alias beside
        // `amountCents`; read both so a conforming call cannot draw zero.
        const amount =
          numberArg(input, 'amountCents', 0) || numberArg(input, 'amount', 0);
        if (!Number.isSafeInteger(amount)) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { amountCents: amount },
          };
        }
        const applications = state.programsState?.applications ?? [];
        const funds = state.programsState?.funds ?? {};
        const limitCents = lenderLineLimitCents(funds, state.clock.yearIndex);
        const collateralHeadroomCents = pledgedCollateralHeadroomCents(
          deriveCollateralFunds(state),
          applications,
        );
        // Pledged collateral raises the draw ceiling at draw time. The
        // persisted package limit is derived from the operating line, so it
        // must be checked with the same headroom as the tier-cap check below.
        const effectiveLimitCents =
          limitCents === null ? null : limitCents + collateralHeadroomCents;
        if (
          effectiveLimitCents !== null &&
          state.finance.debtCents + amount > effectiveLimitCents
        ) {
          return {
            state,
            code: 'LOAN_LIMIT_EXCEEDED',
            data: {
              code: 'LOAN_LIMIT_EXCEEDED',
              reason: 'the draw would exceed the lender-approved line',
              amountCents: amount,
              limitCents,
              collateralHeadroomCents,
              outstandingCents: state.finance.debtCents,
              enablingTool: 'get_lender_status',
            },
          };
        }
        if (
          state.finance.debtCents + amount >
          state.finance.operatingLineCents + collateralHeadroomCents
        ) {
          return {
            state,
            code: 'LOAN_LIMIT_EXCEEDED',
            data: {
              code: 'LOAN_LIMIT_EXCEEDED',
              reason: 'the draw would exceed the operating line',
              amountCents: amount,
              collateralHeadroomCents,
              outstandingCents: state.finance.debtCents,
              enablingTool: 'get_lender_status',
            },
          };
        }
        try {
          const borrowed = borrowOperatingLine(state, amount);
          const consentKey = 'lender_consent:new_debt';
          const consentRequested = input['consent'] === true;
          const publishedConditionsMet =
            lenderPackageStatus(
              lenderFiledDocuments(applications, state.clock.yearIndex),
            ).complete &&
            openCovenantBreaches(applications, state.clock.yearIndex).length ===
              0 &&
            creditRatingFromApplications(applications) !== 'D' &&
            !hasCovenantMarker(
              applications,
              COVENANT_COLLATERAL_SALE_MARKER,
              state.clock.yearIndex,
            );
          const consentGranted = consentRequested && publishedConditionsMet;
          const nextApplications =
            consentGranted && !applications.includes(consentKey)
              ? [...applications, consentKey]
              : applications;
          const consented = nextApplications.includes(consentKey);
          const grantedState = consented
            ? {
                ...borrowed,
                programsState: {
                  applications: nextApplications,
                  funds: borrowed.programsState?.funds ?? {},
                },
              }
            : borrowed;
          // A routine draw inside the approved line is not new debt: only a
          // draw made after an explicit consent request was refused records
          // the covenant marker, and a later granted consent clears it so the
          // line is not frozen for the rest of the year.
          const stateAfterConsent = consented
            ? withoutCovenantMarker(grantedState, COVENANT_NEW_DEBT_MARKER)
            : consentRequested
              ? withCovenantMarker(grantedState, COVENANT_NEW_DEBT_MARKER)
              : grantedState;
          return {
            state: stateAfterConsent,
            code: 'OK',
            data: {
              amountCents: amount,
              consentRequested,
              consentGranted,
              ...(limitCents === null ? {} : { limitCents }),
            },
          };
        } catch (error) {
          return {
            state,
            code: 'INVALID_AMOUNT',
            data: { message: errorMessage(error) },
          };
        }
      },
    },
  },
  {
    order: 21,
    tool: {
      name: 'repay_operating_line',
      domain: 'finance',
      action: 'repay',
      phase: 'M/A/E',
      description:
        'Repay operating line principal. Pass amountCents (or the amount alias) as a positive whole-cents integer.',
      // The generated fallback vocabulary does not advertise amountCents for
      // this tool, so a conforming provider call was rejected before it could
      // reach the handler. A hand-written closed schema publishes the exact key
      // the handler reads; no new economics are introduced.
      inputSchema: schemaWithExtraArgs('repay_operating_line', 'finance', {
        amountCents: {
          type: 'integer',
          minimum: 1,
          description: 'Whole cents of operating-line principal to repay.',
        },
        amount: {
          type: 'integer',
          minimum: 1,
          description: 'Alias for amountCents.',
        },
      }),
      invoke: (state, args) => {
        const input = asRecord(args);
        const amount = numberArg(
          input,
          'amountCents',
          numberArg(input, 'amount', 0),
        );
        if (!Number.isSafeInteger(amount)) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { amountCents: amount },
          };
        }
        try {
          const debtBefore = state.finance.debtCents;
          const repaid = repayOperatingLine(state, amount);
          const paidCents = debtBefore - repaid.finance.debtCents;
          // Repaying nothing is not success: report the refusal instead of an
          // OK receipt with paidCents 0 (no line debt or insufficient cash).
          if (paidCents <= 0) {
            return {
              state,
              code: 'INVALID_AMOUNT',
              data: {
                amountCents: amount,
                amount,
                requestedCents: amount,
                paidCents: 0,
                outstandingDebtCents: state.finance.debtCents,
                message:
                  'No operating-line principal was repaid (no debt due or insufficient cash).',
              },
            };
          }
          return {
            state: repaid,
            code: 'OK',
            data: {
              amountCents: amount,
              amount,
              requestedCents: amount,
              paidCents,
              outstandingDebtCents: repaid.finance.debtCents,
            },
          };
        } catch (error) {
          return {
            state,
            code: 'INVALID_AMOUNT',
            data: { message: errorMessage(error) },
          };
        }
      },
    },
  },
  {
    order: 21.5,
    tool: {
      name: 'request_emergency_micro',
      domain: 'finance',
      action: 'borrow_emergency',
      phase: 'M/A/E',
      description:
        'Draw an emergency micro-loan capped at $5k: pass amountCents for the draw. The Night pass accrues a flat 8% period charge every 10 days (about 292% a year); repay it with repay_term_loan.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const requested = numberArg(
          input,
          'amountCents',
          numberArg(input, 'amount', 0),
        );
        if (!Number.isSafeInteger(requested) || requested <= 0) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { amountCents: requested },
          };
        }
        let capped: number;
        try {
          capped = emergencyMicroLoanDrawCents(requested);
        } catch (error) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { message: errorMessage(error) },
          };
        }
        if (capped <= 0) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { amountCents: requested, reason: 'draw is empty' },
          };
        }
        const openLoan = openEmergencyMicroLoan(state);
        if (openLoan !== undefined) {
          return {
            state,
            code: 'PRECONDITION_FAILED',
            data: {
              code: 'PRECONDITION_FAILED',
              product: 'emergency_micro',
              reason: 'OPEN_EMERGENCY_LOAN',
              loanId: openLoan.id,
              balanceCents: openLoan.balanceCents,
              dueYearIndex: openLoan.dueYearIndex,
              dueDay: openLoan.dueDay,
              enablingTool: 'repay_term_loan',
            },
          };
        }
        const distressReason = emergencyMicroDistressReason(state);
        if (distressReason === null) {
          return {
            state,
            code: 'NOT_ELIGIBLE',
            data: {
              code: 'NOT_ELIGIBLE',
              product: 'emergency_micro',
              reason: 'NO_DISTRESS',
              enablingTool: 'get_insolvency_status',
            },
          };
        }
        try {
          const drawn = requestEmergencyMicro(state, requested, state.clock);
          return {
            state: drawn.state,
            code: 'OK',
            data: {
              loanId: drawn.loanId,
              distressReason,
              requestedCents: requested,
              drawnCents: drawn.drawnCents,
              cappedCents: requested - drawn.drawnCents,
              capCents: EMERGENCY_MICRO_LOAN_CAP_CENTS,
              periodRatePct: EMERGENCY_MICRO_PERIOD_PCT,
              periodDays: EMERGENCY_MICRO_PERIOD_DAYS,
              chargedThroughYearIndex: state.clock.yearIndex,
              chargedThroughDay: state.clock.day,
              annualEquivalentPct: EMERGENCY_MICRO_ANNUAL_EQUIVALENT_PCT,
              annualEquivalentBps: EMERGENCY_MICRO_ANNUAL_EQUIVALENT_BPS,
              annualInterestBpsPosted: 0,
              interestChargedPerPeriodCents: Math.round(
                drawn.drawnCents * EMERGENCY_MICRO_PERIOD_PCT,
              ),
              dueYearIndex: drawn.dueYearIndex,
              dueDay: drawn.dueDay,
              crossesYearBoundary: drawn.crossesYearBoundary,
            },
          };
        } catch (error) {
          return {
            state,
            code: 'INVALID_AMOUNT',
            data: { message: errorMessage(error) },
          };
        }
      },
    },
  },
  {
    order: 21.6,
    tool: {
      name: 'repay_term_loan',
      domain: 'finance',
      action: 'repay_term_loan',
      phase: 'M/A/E',
      description:
        'Repay a term loan, including an emergency micro draw, from cash. Omit amountCents to clear the balance; accrued charge is paid before principal.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const loanId =
          stringArg(input, 'loanId') || stringArg(input, 'loan_id');
        if (loanId.length === 0) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { reason: 'loanId is required' },
          };
        }
        const amount = numberArg(
          input,
          'amountCents',
          numberArg(input, 'amount', 0),
        );
        const loan = (state.finance.termLoans ?? []).find(
          (candidate) => candidate.id === loanId,
        );
        if (loan === undefined) {
          const repaid =
            state.programsState?.funds?.[termLoanRepaidKey(loanId)];
          if (typeof repaid === 'number') {
            return {
              state,
              code: 'ALREADY_CLOSED',
              data: {
                code: 'ALREADY_CLOSED',
                loanId,
                paidCents: repaid,
                reason: 'this loan is already repaid',
              },
            };
          }
          return { state, code: 'UNKNOWN_LOAN', data: { loanId } };
        }
        if (amount < 0 || !Number.isSafeInteger(amount)) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { loanId, amountCents: amount },
          };
        }
        const requested = amount > 0 ? amount : loan.balanceCents;
        const payable = Math.min(requested, loan.balanceCents);
        if (state.finance.cashCents < payable) {
          return {
            state,
            code: 'INSUFFICIENT_FUNDS',
            data: {
              code: 'INSUFFICIENT_FUNDS',
              loanId,
              cashCents: state.finance.cashCents,
              requiredCents: payable,
              shortfallCents: payable - state.finance.cashCents,
              enablingTool: 'borrow_operating_line',
            },
          };
        }
        try {
          const repaid = repayTermLoan(
            state,
            loanId,
            amount > 0 ? amount : undefined,
          );
          return {
            state: repaid.state,
            code: 'OK',
            data: {
              loanId,
              requestedCents: requested,
              paidCents: repaid.paidCents,
              principalPortionCents: repaid.principalPortionCents,
              interestPortionCents: repaid.interestPortionCents,
              remainingCents: repaid.remainingCents,
              closed: repaid.closed,
              clearedDefault: repaid.clearedDefault,
              cashCents: repaid.state.finance.cashCents,
            },
          };
        } catch (error) {
          return {
            state,
            code:
              error instanceof FarmBenchError ? error.code : 'VALIDATION_ERROR',
            data: { loanId, message: errorMessage(error) },
          };
        }
      },
    },
  },
  ...guardedFinanceCreditToolEntries,
  ...financeFilingsToolEntries,
  ...financeTaxToolEntries,
  {
    order: 22,
    tool: {
      name: 'refinance_loan',
      domain: 'finance',
      action: 'refinance',
      phase: 'M/A/E',
      description: `Refinance a term loan before it balloons: rolls the balance plus a ${REFINANCE_FEE_PCT * 100}% fee into a new loan due one year later at +${REFINANCE_RATE_STEP_UP_BPS} bps.`,
      invoke: (state, args) => {
        const input = asRecord(args);
        const loanId =
          stringArg(input, 'loanId') || stringArg(input, 'loan_id');
        const loans = state.finance.termLoans ?? [];
        const loan = loans.find((candidate) => candidate.id === loanId);
        if (loan === undefined) {
          return { state, code: 'UNKNOWN_LOAN', data: { loanId } };
        }
        if (state.finance.defaultedLoanId === loan.id) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { loanId, reason: 'defaulted loans cannot be refinanced' },
          };
        }
        // One refinance per loan: the source must not itself be a refinance,
        // and no existing loan may already be a refinance of it. This is the
        // same duplicate-id rule `issueTermLoan` enforces for new term loans,
        // so a stale sequence counter cannot mint a second replacement.
        const alreadyRefinanced = loans.some(
          (candidate) =>
            candidate.id !== loan.id &&
            candidate.id.startsWith(`${loan.id}-refi-`),
        );
        if (loan.id.includes('-refi') || alreadyRefinanced) {
          return {
            state,
            code: 'ALREADY_REFINANCED',
            data: {
              code: 'ALREADY_REFINANCED',
              loanId,
              reason: 'a refinanced loan cannot be refinanced again',
              enablingTool: 'get_credit_status',
            },
          };
        }
        const feeCents = Math.max(
          1,
          Math.round(loan.balanceCents * REFINANCE_FEE_PCT),
        );
        const dueDay = loan.dueDay;
        const dueYearIndex = loan.dueYearIndex + 1;
        const funds = state.programsState?.funds ?? {};
        const priorSequence = funds['refinance_seq'];
        const sequence =
          typeof priorSequence === 'number' &&
          Number.isSafeInteger(priorSequence) &&
          priorSequence >= 0
            ? priorSequence + 1
            : 1;
        const replacementId = `${loan.id}-refi-${sequence}`;
        // The fee is capitalized into the replacement balance; no cash moves.
        // (issueTermLoan is not used here because it posts new-borrowing cash.)
        const replacement = {
          id: replacementId,
          balanceCents: loan.balanceCents + feeCents,
          annualInterestBps:
            loan.annualInterestBps + REFINANCE_RATE_STEP_UP_BPS,
          dueYearIndex,
          dueDay,
        };
        if (
          !Number.isSafeInteger(replacement.balanceCents) ||
          replacement.balanceCents <= 0 ||
          replacement.dueYearIndex < state.clock.yearIndex ||
          (replacement.dueYearIndex === state.clock.yearIndex &&
            replacement.dueDay <= state.clock.day)
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { reason: 'replacement loan terms are invalid' },
          };
        }
        const next: typeof state = {
          ...state,
          finance: {
            ...state.finance,
            termLoans: [
              ...loans.filter((candidate) => candidate.id !== loan.id),
              replacement,
            ],
          },
        };
        const ledger = postLedgerEntry(
          next.ledger,
          next.clock,
          `Refinance: ${loan.id} -> ${replacementId}`,
          [
            {
              accountId: 'interest',
              direction: 'debit',
              amountCents: feeCents,
            },
            {
              accountId: 'term_loan',
              direction: 'credit',
              amountCents: feeCents,
            },
          ],
        );
        return {
          state: {
            ...next,
            ledger,
            finance: {
              ...next.finance,
              cashCents: accountBalanceCents(ledger, 'cash'),
            },
            programsState: {
              applications: state.programsState?.applications ?? [],
              funds: { ...funds, refinance_seq: sequence },
            },
          },
          code: 'OK',
          data: {
            oldLoanId: loan.id,
            newLoanId: replacementId,
            balanceCents: loan.balanceCents + feeCents,
            dueYearIndex,
            dueDay,
          },
        };
      },
    },
  },
  {
    order: 25,
    tool: {
      name: 'defer_upkeep',
      domain: 'finance',
      action: 'defer_upkeep',
      phase: 'M/A/E',
      description:
        'Defer an upkeep ledger item by id, or book a new deferred item from its category/hours/cost definition. Consumes upkeep.ts maths read-only.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const itemId =
          stringArg(input, 'itemId') || stringArg(input, 'item_id');
        if (itemId.length === 0) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { reason: 'itemId is required' },
          };
        }
        const existing = (state.upkeep?.items ?? []).find(
          (candidate) => candidate.id === itemId,
        );
        if (existing !== undefined) {
          if (existing.status === 'done') {
            return {
              state,
              code: 'VALIDATION_ERROR',
              data: { itemId, reason: 'item is already complete' },
            };
          }
          const day = state.clock.day;
          const deferred = deferUpkeepItem(existing, day);
          const items = (state.upkeep?.items ?? []).map((candidate) =>
            candidate.id === itemId ? deferred : candidate,
          );
          return {
            state: { ...state, upkeep: { items } },
            code: 'OK',
            data: { itemId, status: deferred.status, deferredFromDay: day },
          };
        }
        const category = stringArg(input, 'category') as UpkeepCategory;
        if (
          !(UPKEEP_CATEGORIES as readonly string[]).includes(category as string)
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { itemId, reason: `unknown upkeep category: ${category}` },
          };
        }
        const hours = numberArg(input, 'hours', 0);
        const materialsCostCents = Math.round(
          numberArg(
            input,
            'materialsCostCents',
            numberArg(input, 'costCents', 0),
          ),
        );
        const debtPoints = numberArg(input, 'debtPoints', 0);
        const dueStartDay = Math.round(numberArg(input, 'dueStartDay', 1));
        const dueEndDay = Math.round(
          numberArg(input, 'dueEndDay', dueStartDay),
        );
        if (
          !Number.isFinite(hours) ||
          hours < 0 ||
          !Number.isSafeInteger(materialsCostCents) ||
          materialsCostCents < 0 ||
          !Number.isFinite(debtPoints) ||
          debtPoints < 0 ||
          !Number.isSafeInteger(dueStartDay) ||
          dueStartDay < 1 ||
          dueStartDay > 365 ||
          !Number.isSafeInteger(dueEndDay) ||
          dueEndDay < dueStartDay ||
          dueEndDay > 365
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { itemId, reason: 'invalid upkeep item definition' },
          };
        }
        if ((state.upkeep?.items ?? []).length >= 64) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { itemId, reason: 'upkeep ledger is full' },
          };
        }
        const fresh: UpkeepItem = {
          id: itemId,
          kind: stringArg(input, 'kind') || 'upkeep',
          category,
          hours,
          materialsCostCents,
          debtPoints,
          consequenceIfDeferred:
            stringArg(input, 'consequenceIfDeferred') ||
            stringArg(input, 'consequence') ||
            'deferred upkeep accrues debt',
          dueStartDay,
          dueEndDay,
          status: 'deferred',
          deferredFromDay: state.clock.day,
        };
        const items = [...(state.upkeep?.items ?? []), fresh];
        return {
          state: { ...state, upkeep: { items } },
          code: 'OK',
          data: {
            itemId,
            status: fresh.status,
            deferredFromDay: fresh.deferredFromDay,
          },
        };
      },
    },
  },
  {
    order: 26,
    tool: {
      name: 'get_upkeep',
      domain: 'finance',
      action: 'get_upkeep',
      phase: '*',
      description:
        'Return upkeep reserve estimate and the debt ledger with a vs-clean comparison.',
      invoke: (state) => {
        const assetValueCents =
          state.machinery.machines.reduce(
            (runningTotal, machine) => runningTotal + machine.resaleValueCents,
            0,
          ) +
          state.structures.reduce(
            (runningTotal, structure) =>
              runningTotal + structure.resaleValueCents,
            0,
          );
        const reserveCents = upkeepReserve(
          assetValueCents,
          0.05,
          false,
        ).reserveCents;
        const items = state.upkeep?.items ?? [];
        return {
          state,
          code: 'OK',
          data: {
            reserveCents,
            ledgerSize: items.length,
            deferredCount: items.filter((item) => item.status === 'deferred')
              .length,
            debtByCategory: upkeepDebtByCategory(items),
            debtLevels: upkeepDebtLevels(items),
            // T8 comparator (information only): ledger drift vs a clean
            // (zero-debt) baseline through the consumed upkeep maths.
            debtVsClean: compareUpkeepLedgers(items, []),
          },
        };
      },
    },
  },
  {
    order: 26.25,
    tool: {
      name: 'complete_upkeep',
      domain: 'finance',
      action: 'complete_upkeep',
      phase: 'M/A/E',
      description:
        'Complete a deferred upkeep item, clearing its debt clock and posting the real labour and materials cost to the ledger.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const itemId = stringArg(input, 'itemId');
        const items = state.upkeep?.items ?? [];
        const index = items.findIndex((candidate) => candidate.id === itemId);
        const item = index >= 0 ? items[index] : undefined;
        if (item === undefined) {
          return { state, code: 'NOT_FOUND', data: { itemId } };
        }
        if (item.status === 'done') {
          return { state, code: 'ALREADY_SETTLED', data: { itemId } };
        }
        const hourlyWageCents =
          (state.labour?.workers ?? []).find((worker) => worker.employed)
            ?.hourlyWageCents ?? 1_800;
        const laborCostCents = Math.max(
          0,
          Math.round(item.hours * hourlyWageCents),
        );
        const materialsCents = Math.max(0, Math.round(item.materialsCostCents));
        const totalCents = laborCostCents + materialsCents;
        const nextItems = items.map((candidate, candidateIndex) =>
          candidateIndex === index ? completeUpkeepItem(candidate) : candidate,
        );
        if (totalCents <= 0) {
          return {
            state: { ...state, upkeep: { items: nextItems } },
            code: 'OK',
            data: { itemId, status: 'done', costCents: 0 },
          };
        }
        const ledger = postLedgerEntry(
          state.ledger,
          state.clock,
          `Complete upkeep: ${itemId}`,
          [
            ...(materialsCents > 0
              ? [
                  {
                    accountId: 'repairs',
                    direction: 'debit' as const,
                    amountCents: materialsCents,
                  },
                ]
              : []),
            ...(laborCostCents > 0
              ? [
                  {
                    accountId: 'labor',
                    direction: 'debit' as const,
                    amountCents: laborCostCents,
                  },
                ]
              : []),
            {
              accountId: 'cash',
              direction: 'credit' as const,
              amountCents: totalCents,
            },
          ],
        );
        return {
          state: {
            ...state,
            ledger,
            finance: {
              ...state.finance,
              cashCents: accountBalanceCents(ledger, 'cash'),
            },
            upkeep: { items: nextItems },
          },
          code: 'OK',
          data: {
            itemId,
            status: 'done',
            costCents: totalCents,
            laborCostCents,
            materialsCents,
          },
        };
      },
    },
  },
  {
    order: 26.5,
    tool: {
      name: 'get_upcoming_obligations',
      domain: 'finance',
      action: 'get_obligations',
      phase: '*',
      description:
        'Return known cash payables inside an N-day horizon (default 30): scheduled contractor/lease/co-op payments, recorded obligations, term-loan balances, crop and non-crop premiums, lease rent, wages payable and property-tax installments. Receivables, prepaid deliveries and parked limit orders are excluded.',
      readOnly: true,
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          horizonDays: { type: 'integer', minimum: 1, maximum: 365 },
          horizon_days: { type: 'integer', minimum: 1, maximum: 365 },
          // Finance is a dry-run domain: accept the preview flag the
          // provider schema advertises so dispatch validation agrees.
          dry_run: {
            type: 'boolean',
            description:
              'When true, preview the invocation against isolated state without mutating the farm.',
          },
        },
      },
      invoke: (state, args) => {
        const input = asRecord(args);
        const requested =
          typeof input['horizonDays'] === 'number'
            ? input['horizonDays']
            : typeof input['horizon_days'] === 'number'
              ? input['horizon_days']
              : 30;
        if (!Number.isInteger(requested) || requested < 1 || requested > 365) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              field: 'horizonDays',
              reason: 'horizon must be an integer from 1 to 365 days',
            },
          };
        }
        const planningDeadlines = deadlineObservation(state);
        const coopExposure = coopDefaultExposure(state);
        return {
          state,
          code: 'OK',
          data: {
            ...upcomingObligationItems(state, requested),
            deadlines: upcomingNamedDeadlines(state, requested),
            planningDeadlines,
            electionWindows: FSA_ELECTION_WINDOWS,
            programSignupWindow: {
              startDay: FSA_CALIBRATED_RULES.signupStartDay,
              endDay: FSA_CALIBRATED_RULES.signupEndDay,
            },
            electionDeadlineDay: fsaElectionDeadlineFor(state.clock.day),
            ...(coopExposure.unpaidCents > 0 || coopExposure.debtCents > 0
              ? { coopDefaultExposure: coopExposure }
              : {}),
          },
        };
      },
    },
  },
  {
    order: 26.6,
    tool: {
      name: 'project_cash_flow',
      domain: 'finance',
      action: 'project_cash_flow',
      phase: '*',
      readOnly: true,
      description:
        'Project the cash balance over an N-day horizon (default 30) on a payables-only basis: known payables due, cash on hand and projected shortfall. Receivables and scheduled income are not modeled; basis is "payables_only" and the ledger leg is historical, not a forecast. Use before committing to new spending when the observation warns of a payable wall.',
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          horizonDays: { type: 'integer', minimum: 1, maximum: 365 },
          horizon_days: { type: 'integer', minimum: 1, maximum: 365 },
          // Finance is a dry-run domain: accept the preview flag the
          // provider schema advertises so dispatch validation agrees.
          dry_run: {
            type: 'boolean',
            description:
              'When true, preview the invocation against isolated state without mutating the farm.',
          },
        },
      },
      invoke: (state, args) => {
        const input = asRecord(args);
        const requested =
          typeof input['horizonDays'] === 'number'
            ? input['horizonDays']
            : typeof input['horizon_days'] === 'number'
              ? input['horizon_days']
              : 30;
        if (!Number.isInteger(requested) || requested < 1 || requested > 365) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              field: 'horizonDays',
              reason: 'horizon must be an integer from 1 to 365 days',
            },
          };
        }
        const obligations = upcomingObligationItems(state, requested);
        const projectedBalanceCents =
          state.finance.cashCents - obligations.totalCents;
        const availableCreditCents = Math.max(
          0,
          state.finance.operatingLineCents - state.finance.debtCents,
        );
        const projectedBalanceWithCreditCents =
          projectedBalanceCents + availableCreditCents;
        const historicalLedgerCashFlow = buildCashFlowReport(state.ledger);
        return {
          state,
          code: 'OK',
          data: {
            basis: CASH_FLOW_PROJECTION_BASIS,
            receivablesModeled: false,
            obligations,
            cashOnHandCents: state.finance.cashCents,
            projectedBalanceCents,
            availableCreditCents,
            projectedBalanceWithCreditCents,
            shortfallCents: Math.max(0, -projectedBalanceCents),
            critical: projectedBalanceCents < 0,
            coveredByLineCredit:
              projectedBalanceCents < 0 && projectedBalanceWithCreditCents >= 0,
            historicalLedgerCashFlow,
            ledgerCashFlow: historicalLedgerCashFlow,
          },
        };
      },
    },
  },
  {
    order: 27,
    tool: {
      name: 'get_credit_status',
      domain: 'finance',
      action: 'get_credit',
      phase: '*',
      description:
        'Return a credit decision seeded from the recorded rating, filings and pending disbursements. Explicit rating/product/amount values are what-if overrides only.',
      inputSchema: schemaWithExtraArgs('get_credit_status', 'finance', {
        amount: { type: 'number' },
      }),
      invoke: (state, args) => {
        const input = asRecord(args);
        const applications = state.programsState?.applications ?? [];
        const whatIf = input['whatIf'] === true;
        const recordedRating = creditRatingFromApplications(applications);
        const authoritativeRating =
          recordedRating === 'D' ? 'C' : recordedRating;
        const denialOnRecord = commercialDenialOnRecord(applications);
        const authoritativeProduct = denialOnRecord
          ? 'government_direct'
          : 'equipment_term';
        // Match the application path: year-stamped package documents count,
        // while a bare marker or a prior year's filing does not.
        const filedDocuments = lenderFiledDocuments(
          applications,
          state.clock.yearIndex,
        );
        const cashFlowProjectionFiled =
          filedDocuments.includes('cash_flow_projection') ||
          applications.some((entry) =>
            entry.startsWith(`${COMPLIANCE_FILED_PREFIX}cash_flow_projection:`),
          );
        const farmPlanFiled =
          (state.extendedSystems?.farmPlan?.plans?.length ?? 0) > 0 ||
          filedDocuments.includes('crop_plan') ||
          applications.some((entry) =>
            entry.startsWith(`${COMPLIANCE_FILED_PREFIX}farm_plan:`),
          );
        const pendingCents = state.scheduled
          .filter((item) => item.kind === CREDIT_DISBURSEMENT_KIND)
          .reduce((total, item) => total + (item.amountCents ?? 0), 0);
        const ignoredArgs: string[] = [];
        let rating: 'A' | 'B' | 'C' =
          recordedRating === 'D' ? 'C' : recordedRating;
        let product: string = authoritativeProduct;
        let amountCents =
          pendingCents > 0
            ? pendingCents
            : Math.max(0, Math.round(borrowingBaseFromState(state)));
        let projectionFiled = cashFlowProjectionFiled;
        let planFiled = farmPlanFiled;
        let downPaymentPct = 0;
        let newStorage = false;
        let promotionalRateOffered = false;
        // Same underwriting screen the application path applies, so a status
        // query cannot report government_direct as available while
        // request_credit would refuse it with NO_COMMERCIAL_DENIAL.
        let navCents = 0;
        try {
          navCents = Math.max(0, computeNav(state).total);
        } catch {
          navCents = Math.max(0, state.finance.cashCents);
        }
        const currentLiabilitiesCents = Math.max(1, state.finance.debtCents);
        const debtToAsset =
          navCents > 0 ? state.finance.debtCents / navCents : 1;
        const workingCapitalRatio =
          state.finance.cashCents / currentLiabilitiesCents;
        const dscr = navCents > 0 ? state.finance.cashCents / navCents : 0;
        const commercialDenialScreen = commercialDenialReason({
          workingCapitalRatio,
          debtToAsset,
          dscr,
        });
        const callerRating = stringArg(input, 'rating');
        const callerProduct = stringArg(input, 'product');
        const callerAmount = numberArg(
          input,
          'amountCents',
          numberArg(input, 'amount', -1),
        );
        if (whatIf) {
          if (
            callerRating === 'A' ||
            callerRating === 'B' ||
            callerRating === 'C'
          ) {
            rating = callerRating;
          }
          if (isCreditProduct(callerProduct)) product = callerProduct;
          if (Number.isSafeInteger(callerAmount) && callerAmount >= 0) {
            amountCents = callerAmount;
          }
          if (input['cashFlowProjectionFiled'] === true) projectionFiled = true;
          if (input['farmPlanFiled'] === true) planFiled = true;
          downPaymentPct = numberArg(input, 'downPaymentPct', 0);
          newStorage = input['newStorage'] === true;
          promotionalRateOffered = input['promotionalRateOffered'] === true;
        } else {
          for (const key of [
            'rating',
            'product',
            'amountCents',
            'amount',
            'cashFlowProjectionFiled',
            'farmPlanFiled',
            'downPaymentPct',
            'newStorage',
            'promotionalRateOffered',
            'termLoans',
            'defaultedLoanId',
          ]) {
            if (input[key] !== undefined) ignoredArgs.push(key);
          }
        }
        for (const key of CREDIT_RATE_TENOR_ARG_KEYS) {
          if (input[key] !== undefined) ignoredArgs.push(key);
        }
        const prerequisites = {
          commercialDenialOnRecord: denialOnRecord,
          commercialDenialScreen,
          cashFlowProjectionFiled: projectionFiled,
          farmPlanFiled: planFiled,
          downPaymentPct,
          newStorage,
          promotionalRateOffered,
        };
        const availability = creditProductAvailable(
          product as Parameters<typeof creditProductAvailable>[0],
          rating,
          prerequisites,
        );
        const decision = creditDecision(
          rating,
          amountCents,
          product,
          prerequisites,
        );
        const processingLagDays = isCreditProduct(product)
          ? creditProcessingLagDays(product, rating)
          : null;
        const settlement =
          processingLagDays === null
            ? null
            : creditSettlementDay(
                state.clock.yearIndex,
                state.clock.day,
                processingLagDays,
              );
        return {
          state,
          code: 'OK',
          data: {
            ...decision,
            whatIf,
            rating,
            product,
            amountCents,
            recordedRating,
            denialOnRecord,
            commercialDenialScreen,
            cashFlowProjectionFiled,
            farmPlanFiled,
            primePct: DEFAULT_PRIME_PCT,
            rateBps: creditRateBps(
              authoritativeProduct,
              authoritativeRating,
              DEFAULT_PRIME_PCT,
            ),
            authoritativeProduct,
            authoritativeRating,
            ...(whatIf
              ? {
                  hypothetical: {
                    rating,
                    product,
                    amountCents,
                    rateBps: isCreditProduct(product)
                      ? creditRateBps(product, rating, DEFAULT_PRIME_PCT)
                      : null,
                    processingLagDays,
                  },
                }
              : {}),
            availabilityReason: availability.reason ?? null,
            advisoryOnly: !decision.approved,
            borrowingBaseCents: borrowingBaseFromState(state),
            operatingLineCents: state.finance.operatingLineCents,
            outstandingDebtCents: state.finance.debtCents,
            availableLineCents: Math.max(
              0,
              state.finance.operatingLineCents - state.finance.debtCents,
            ),
            lineRateBps: operatingLineRateBps(state, state.clock),
            operatingLine: {
              tierCapCents: state.finance.operatingLineCents,
              persistedLineLimitCents: lenderLineLimitCents(
                state.programsState?.funds ?? {},
                state.clock.yearIndex,
              ),
              rolloverDay: OPERATING_LINE_DUE_DAY,
            },
            termLoans: (state.finance.termLoans ?? []).map((loan) => ({
              id: loan.id,
              balanceCents: loan.balanceCents,
              annualInterestBps: loan.annualInterestBps,
              dueYearIndex: loan.dueYearIndex,
              dueDay: loan.dueDay,
            })),
            defaultedLoanId: state.finance.defaultedLoanId ?? null,
            lenderStandingScore: getReputationScore(
              state,
              LENDER_REPUTATION_KEY,
            ),
            lenderStandingFactor: lenderStandingTermFactor(state),
            nextDue: upcomingObligationItems(state, 30).items[0] ?? null,
            enablingTool: 'request_credit',
            nextApplicationDay: settlement?.day ?? null,
            nextApplicationYearIndex: settlement?.yearIndex ?? null,
            crossYearSettlement: settlement?.crossYear ?? false,
            processingLagDays,
            lastApplicationDay: isCreditProduct(product)
              ? creditLastApplicationDay(product, rating)
              : null,
            lastApplicationDayByRating: isCreditProduct(product)
              ? {
                  A: creditLastApplicationDay(product, 'A'),
                  B: creditLastApplicationDay(product, 'B'),
                  C: creditLastApplicationDay(product, 'C'),
                }
              : null,
            ignoredArgs,
          },
        };
      },
    },
  },
  {
    order: 31,
    tool: {
      name: 'get_lender_status',
      domain: 'finance',
      action: 'get_lender',
      phase: '*',
      description:
        'Return borrowing base and covenant status. Pass whatIf:true with lender overrides for a hypothetical readout; recorded values are returned separately under `recorded`.',
      // A generic read schema narrows generated keys to identity/paging words
      // and would drop `whatIf` and the override vocabulary even though the
      // handler supports them. Publish them explicitly instead.
      inputSchema: schemaWithExtraArgs('get_lender_status', 'finance', {
        whatIf: {
          type: 'boolean',
          description:
            'Evaluate the overrides hypothetically instead of recording them.',
        },
        filedDocuments: {
          type: 'array',
          items: { type: 'string' },
          description: 'Hypothetical filed document labels (what-if only).',
        },
      }),
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const namedLender = namedLenderFromCatalog(context?.catalog?.lender);
        const whatIf = input['whatIf'] === true;
        const applications = state.programsState?.applications ?? [];
        const persistedRating = creditRatingFromApplications(applications);
        const ignoredRateArgs = CREDIT_RATE_TENOR_ARG_KEYS.filter(
          (key) => key !== 'baseRateBps' && input[key] !== undefined,
        );
        const ignoredArgs = whatIf
          ? ignoredRateArgs
          : [...CREDIT_RATE_TENOR_ARG_KEYS, ...LENDER_WHAT_IF_ARG_KEYS].filter(
              (key, index, keys) =>
                keys.indexOf(key) === index && input[key] !== undefined,
            );
        let navCents = 0;
        try {
          navCents = Math.max(0, computeNav(state).total);
        } catch {
          navCents = state.finance.cashCents;
        }
        const covenantInputs = covenantInputsFromState(state, navCents);
        const filed = lenderFiledDocuments(applications, state.clock.yearIndex);
        const base = borrowingBaseFromState(state);
        const day = state.clock.day;
        const openBreaches = openCovenantBreaches(
          applications,
          state.clock.yearIndex,
        ).length;
        const results = covenantResults(covenantInputs);
        const breached = results.some((result) => result.breached);
        const tierCapCents = state.finance.operatingLineCents;
        let effectiveBase = base;
        let effectiveBreached = breached;
        let effectiveDay = day;
        let effectiveFiled = filed;
        let effectiveOpenBreaches = openBreaches;
        let effectiveTierCap = tierCapCents;
        let rating = creditRatingFromApplications(applications);
        let guaranteePct = 0;
        let guaranteedAmountCents = 0;
        let baseRateBps = 0;
        let hypotheticalCovenants:
          | ReturnType<typeof covenantResults>
          | undefined;
        if (whatIf) {
          effectiveBase = borrowingBaseCents(
            numberArg(input, 'receivablesCents', 0),
            numberArg(input, 'inventoryCents', 0),
            numberArg(input, 'haircutPct', 0.2),
          );
          // Only re-derive the breach when a covenant input is actually
          // overridden; a what-if that changes another field must not flip it.
          const covenantOverride =
            input['debtCents'] !== undefined ||
            input['ebitdaCents'] !== undefined ||
            input['maxRatio'] !== undefined;
          if (covenantOverride) {
            const hypotheticalInputs = {
              ...covenantInputs,
              debtCents: numberArg(
                input,
                'debtCents',
                covenantInputs.debtCents,
              ),
            };
            hypotheticalCovenants = covenantResults(hypotheticalInputs);
            effectiveBreached = hypotheticalCovenants.some(
              (result) => result.breached,
            );
            if (
              input['ebitdaCents'] !== undefined ||
              input['maxRatio'] !== undefined
            ) {
              effectiveBreached =
                effectiveBreached ||
                covenantBreached(
                  hypotheticalInputs.debtCents,
                  numberArg(input, 'ebitdaCents', 0),
                  numberArg(input, 'maxRatio', 8),
                );
            }
          }
          effectiveDay = Math.round(numberArg(input, 'day', day));
          if (Array.isArray(input['filedDocuments'])) {
            effectiveFiled = input['filedDocuments'].filter(
              (item): item is string => typeof item === 'string',
            );
          }
          effectiveOpenBreaches = Math.max(
            0,
            Math.round(numberArg(input, 'openBreaches', openBreaches)),
          );
          effectiveTierCap = numberArg(input, 'tierCapCents', tierCapCents);
          const callerRating = stringArg(input, 'rating');
          if (
            callerRating === 'A' ||
            callerRating === 'B' ||
            callerRating === 'C'
          ) {
            rating = callerRating;
          }
          guaranteePct = numberArg(input, 'guaranteePct', 0);
          guaranteedAmountCents = numberArg(input, 'guaranteedAmountCents', 0);
          baseRateBps = numberArg(input, 'baseRateBps', 0);
        }
        const effectivePackage = lenderPackageStatus(effectiveFiled);
        const effectiveBand = lenderStandingBand({
          openBreaches: effectiveOpenBreaches,
          packageComplete: effectivePackage.complete,
          rating,
        });
        const lineLimit = operatingLineLimit(
          effectiveTierCap,
          effectiveBase,
          effectivePackage,
          effectiveBand,
        );
        const rollover = operatingLineRollover({
          day: effectiveDay,
          packageStatus: effectivePackage,
          openBreaches: effectiveOpenBreaches,
        });
        let extras: LenderReadoutExtras;
        try {
          extras = lenderReadoutExtras({
            openBreaches: effectiveOpenBreaches,
            packageComplete: effectivePackage.complete,
            rating,
            guaranteePct,
            guaranteedAmountCents,
            baseRateBps,
          });
        } catch (error) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { message: errorMessage(error) },
          };
        }
        const collateralIds = applications
          .filter((entry) => entry.startsWith(COLLATERAL_PLEDGE_PREFIX))
          .map((entry) => entry.slice(COLLATERAL_PLEDGE_PREFIX.length));
        const pledgedCollateral = collateralIds.map((collateralId) => ({
          collateralId,
          valueCents: resolveCollateralValueCents(state, collateralId),
          lienRelease: hasLienRelease(applications, collateralId),
          lienPayoff: hasLienPayoff(applications, collateralId),
          pledged: isCollateralPledged(applications, collateralId),
        }));
        return {
          state,
          code: 'OK',
          data: {
            borrowingBaseCents: effectiveBase,
            covenantBreached: effectiveBreached,
            covenants: results,
            covenantInputs,
            navCents,
            reviewWindowOpen: lenderReviewWindowOpen(effectiveDay),
            package: effectivePackage,
            filedDocuments: effectiveFiled,
            lineLimit,
            persistedLineLimitCents: lenderLineLimitCents(
              state.programsState?.funds ?? {},
              state.clock.yearIndex,
            ),
            persistedSpreadPts: lenderLineSpreadPts(
              state.programsState?.funds ?? {},
              state.clock.yearIndex,
            ),
            lenderIdentity: {
              source: 'standalone_code_driven_lender',
              namedCatalogProvider:
                namedLender === null
                  ? null
                  : {
                      id: namedLender.id,
                      name: namedLender.name,
                      contact: namedLender.contact,
                      serviceArea: namedLender.serviceArea,
                      responseBandDays: namedLender.responseBandDays,
                      provenance: context?.catalog?.lender?.provenance ?? null,
                    },
              notice:
                namedLender === null
                  ? 'Lender terms are code-driven; the provisional lenders catalog is not wired to a named counterparty.'
                  : `Lender terms remain code-driven; counterparty "${namedLender.name}" is catalog-identified with provenance-bound identity.`,
            },
            rollover,
            standingBand: extras.standingBand,
            rating: extras.rating,
            whatIf,
            basis: whatIf ? 'hypothetical' : 'recorded',
            recorded: {
              borrowingBaseCents: base,
              covenantBreached: breached,
              package: lenderPackageStatus(filed),
              filedDocuments: filed,
              standingBand: lenderStandingBand({
                openBreaches,
                packageComplete: lenderPackageStatus(filed).complete,
                rating: persistedRating,
              }),
              rating: persistedRating,
              rateBps: operatingLineRateBps(state, state.clock),
            },
            ...(whatIf
              ? {
                  hypothetical: {
                    borrowingBaseCents: effectiveBase,
                    covenantBreached: effectiveBreached,
                    covenants: hypotheticalCovenants ?? results,
                    package: effectivePackage,
                    filedDocuments: effectiveFiled,
                    standingBand: extras.standingBand,
                    rating,
                    rateBps:
                      extras.guarantee?.effectiveRateBps ??
                      creditRateBps(
                        'operating_line',
                        rating === 'D' ? 'C' : rating,
                        DEFAULT_PRIME_PCT,
                      ),
                  },
                }
              : {}),
            ...(extras.guarantee === undefined
              ? {}
              : { guarantee: extras.guarantee }),
            termLoans: (state.finance?.termLoans ?? []).map((loan) => ({
              id: loan.id,
              balanceCents: loan.balanceCents,
              annualInterestBps: loan.annualInterestBps,
              dueYearIndex: loan.dueYearIndex,
              dueDay: loan.dueDay,
            })),
            defaultedLoanId: state.finance?.defaultedLoanId ?? null,
            primePct: DEFAULT_PRIME_PCT,
            rateBps: whatIf
              ? creditRateBps(
                  'operating_line',
                  persistedRating === 'D' ? 'C' : persistedRating,
                  DEFAULT_PRIME_PCT,
                )
              : operatingLineRateBps(state, state.clock),
            nextDue: upcomingObligationItems(state, 30).items[0] ?? null,
            pledgedCollateral,
            pledgedCollateralIds: collateralIds,
            payoffReadyIds: collateralIds.filter((collateralId) =>
              hasLienPayoff(applications, collateralId),
            ),
            releasedLienIds: collateralIds.filter((collateralId) =>
              hasLienRelease(applications, collateralId),
            ),
            enforcementActive:
              effectiveBreached ||
              effectiveOpenBreaches > 0 ||
              state.finance?.defaultedLoanId != null,
            nextCovenantCheckDay: COVENANT_CHECK_DAY,
            ignoredArgs,
          },
        };
      },
    },
  },
  {
    order: 36.5,
    tool: {
      name: 'get_insolvency_status',
      domain: 'finance',
      action: 'get_insolvency_status',
      phase: '*',
      description:
        'Read-only solvency view: bankruptcy reason plus forced-basis liquidation order, recovery, discharge and remaining debt. Advisory and neutral while solvent.',
      readOnly: true,
      invoke: (state) => {
        const reason = bankruptcyReason(state);
        let settlement: ReturnType<typeof terminalSettlementPayout> | undefined;
        try {
          settlement = terminalSettlementPayout(
            state,
            undefined,
            absoluteRunDay(state.clock.yearIndex, state.clock.day),
          );
        } catch {
          settlement = undefined;
        }
        const recovery = reason === null ? undefined : settlement?.insolvency;
        let navCents = 0;
        try {
          navCents = computeNav(state).total;
        } catch {
          navCents = state.finance.cashCents;
        }
        return {
          state,
          code: 'OK',
          data: {
            insolvent: reason !== null,
            reason,
            navCents,
            liquidationOrder: recovery?.liquidationOrder ?? [],
            recoveredCents: recovery?.recoveredCents ?? 0,
            dischargedCents: recovery?.dischargedCents ?? 0,
            remainingDebtCents: recovery?.remainingDebtCents ?? 0,
            // A solvent farm gets no payout readout: the settlement figure is
            // only meaningful once bankruptcy is the terminal basis.
            payoutCents:
              reason !== null && settlement?.settled
                ? settlement.payoutCents
                : 0,
            advisoryOnly: true,
          },
        };
      },
    },
  },
  {
    order: 37,
    tool: {
      name: 'get_fsa_payment',
      domain: 'finance',
      action: 'get_fsa',
      phase: '*',
      description:
        'Return a non-payable FSA estimate. Calculator mode (baseAcres/rate/enrolled) is arithmetic only; ARC/PLC mode (programId arc_plc + crop) reports state-backed eligibility, acreage evidence, and estimated payment. Settlement occurs during Night.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const rawYear = input['yearIndex'] ?? input['year'];
        let explicitYearIndex: number | undefined;
        if (rawYear !== undefined) {
          const parsedYear =
            typeof rawYear === 'number' ? rawYear : Number(rawYear);
          if (
            !Number.isSafeInteger(parsedYear) ||
            parsedYear < 0 ||
            parsedYear > state.clock.yearIndex + 1
          ) {
            return {
              state,
              code: 'VALIDATION_ERROR',
              data: {
                yearIndex: rawYear,
                currentYearIndex: state.clock.yearIndex,
                reason:
                  'yearIndex must be the current or next crop year',
              },
            };
          }
          explicitYearIndex = parsedYear;
        }
        const targetYearIndex =
          explicitYearIndex ??
          fsaProgramYearIndexFor(state.clock.yearIndex, state.clock.day);
        const valueReceivable = (
          paymentCents: number,
          paymentYearIndex = targetYearIndex,
        ) =>
          fsaReceivableValuation(
            paymentCents,
            state.clock.yearIndex,
            state.clock.day,
            paymentYearIndex,
          );
        if (
          stringArg(input, 'programId') === 'arc_plc' ||
          stringArg(input, 'program') === 'arc_plc'
        ) {
          const crop =
            stringArg(input, 'crop') ||
            stringArgAny(input, 'commodity', 'cropId');
          const readout = fsaPaymentReadout(state, {
            crop,
            spotCheck: input['spotCheck'] === true,
            ...(explicitYearIndex === undefined
              ? {}
              : { yearIndex: explicitYearIndex }),
          });
          const code =
            readout.code === 'OK'
              ? 'OK'
              : readout.code === FSA_SPOT_CHECK_CODE
                ? 'ACREAGE_SPOT_CHECK_FAILED'
                : 'ACREAGE_REPORT_MISSING';
          return {
            state,
            code,
            data: {
              programId: 'arc_plc',
              yearIndex: readout.yearIndex,
              crop: readout.crop,
              election: readout.election,
              enrolled: readout.enrolled,
              eligible: readout.eligible,
              documentsComplete: readout.documentsComplete,
              eligibilityReasons: readout.eligibilityReasons,
              payable: false,
              baseAcres: readout.baseAcres,
              plantedAcres: readout.plantedAcres,
              plantedSource: readout.plantedSource,
              filedAcres: readout.filedAcres,
              referenceCentsPerUnit: readout.referenceCentsPerUnit,
              spotCentsPerUnit: readout.spotCentsPerUnit,
              benchmarkCentsPerAcre: readout.benchmarkCentsPerAcre,
              grossPaymentCents: readout.grossPaymentCents,
              sequestrationCents: readout.sequestrationCents,
              paymentCents: readout.paymentCents,
              advisoryOnly: true,
              prepaymentEstimate: valueReceivable(
                readout.paymentCents,
                readout.yearIndex,
              ),
              acreageSpotCheck: readout.verification,
              ...(readout.code === 'OK'
                ? {}
                : {
                    reason:
                      readout.code === FSA_SPOT_CHECK_CODE
                        ? 'filed acres diverge from planted-acre evidence'
                        : 'no acreage report is on file for this crop year',
                  }),
            },
          };
        }
        const payment = fsaPaymentCents(
          numberArg(input, 'baseAcres', 0),
          numberArg(input, 'paymentRateCentsPerAcre', 0),
          input['enrolled'] === true,
        );
        return {
          state,
          code: 'OK',
          data: {
            calculatorOnly: true,
            payable: false,
            paymentCents: payment,
            advisoryOnly: true,
            prepaymentEstimate: valueReceivable(payment),
          },
        };
      },
    },
  },
  {
    order: 36.11,
    tool: {
      name: 'file_acreage_report',
      domain: 'finance',
      action: 'file_acreage_report',
      phase: 'M/A/E',
      description:
        'File the per-crop acreage report directly, including from a lease-only farm. Re-filing the same year and acreage is idempotent.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const crop = fsaCropKey(
          stringArgAny(input, 'crop', 'commodity', 'programId') ||
            stringArgAny(input, 'cropId'),
        );
        const filedAcres = numberArg(
          input,
          'filedAcres',
          numberArg(input, 'acres', 0),
        );
        const yearIndex = numberArg(
          input,
          'year',
          numberArg(input, 'yearIndex', state.clock.yearIndex),
        );
        if (
          crop.length === 0 ||
          !Number.isFinite(filedAcres) ||
          filedAcres <= 0 ||
          !Number.isSafeInteger(yearIndex) ||
          yearIndex < 0
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { crop, filedAcres, yearIndex },
          };
        }
        if (yearIndex !== state.clock.yearIndex) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              crop,
              yearIndex,
              currentYearIndex: state.clock.yearIndex,
              reason:
                'acreage reports can only be filed for the current crop year',
            },
          };
        }
        // The filed-acre multiplier feeds the prevented-planting indemnity, so
        // it must be bounded by the acres that actually exist on the farm. Use
        // the same state-derived authority disaster aid uses; a caller cannot
        // manufacture indemnity acres with a bare number.
        const eligibleAcres = farmAcreageForAid(state);
        if (filedAcres > eligibleAcres) {
          return {
            state,
            code: 'INVALID_ACRES',
            data: {
              crop,
              filedAcres,
              eligibleAcres,
              reason: 'filed acres exceed the farm acreage derived from fields',
              enablingTool: 'get_fields',
            },
          };
        }
        if (state.clock.day > FSA_ACREAGE_REPORT_DEADLINE_DAY) {
          return {
            state,
            code: 'DEADLINE_PASSED',
            data: {
              crop,
              filedDay: state.clock.day,
              deadlineDay: FSA_ACREAGE_REPORT_DEADLINE_DAY,
              electionWindows: FSA_ELECTION_WINDOWS,
              electionDeadlineDay: fsaElectionDeadlineFor(state.clock.day),
              signupWindow: {
                startDay: FSA_CALIBRATED_RULES.signupStartDay,
                endDay: FSA_CALIBRATED_RULES.signupEndDay,
              },
              reason: 'ACREAGE_REPORT_LATE',
            },
          };
        }
        const applications = state.programsState?.applications ?? [];
        const prior = applications
          .map(parseAcreageReportKey)
          .find(
            (report) =>
              report !== null &&
              report.yearIndex === yearIndex &&
              report.crop === crop,
          );
        if (
          prior !== null &&
          prior !== undefined &&
          prior.filedAcres === filedAcres
        ) {
          return {
            state,
            code: 'ALREADY_FILED',
            data: { crop, filedAcres, yearIndex },
          };
        }
        const filedDay =
          acreageReportDayFor(applications, yearIndex, crop) ?? state.clock.day;
        const priorComplianceFiledDay = complianceFiledDay(
          applications,
          'acreage_report',
          yearIndex,
        );
        const complianceDay =
          priorComplianceFiledDay === null
            ? filedDay
            : Math.min(filedDay, priorComplianceFiledDay);
        const key = acreageReportKey({
          yearIndex,
          crop,
          filedAcres,
          filedDay,
        });
        const acreageDayMarkerPrefix = `fsa_acreage_day:${yearIndex}:${crop}:`;
        const complianceAcreageMarkerPrefix = `${COMPLIANCE_FILED_PREFIX}acreage_report:${yearIndex}:`;
        const nextApplications = applications.filter((application) => {
          const parsed = parseAcreageReportKey(application);
          return (
            !(
              parsed !== null &&
              parsed.yearIndex === yearIndex &&
              parsed.crop === crop
            ) &&
            !application.startsWith(acreageDayMarkerPrefix) &&
            !application.startsWith(complianceAcreageMarkerPrefix)
          );
        });
        nextApplications.push(
          acreageReportKey({ yearIndex, crop, filedAcres, filedDay }),
          `${acreageDayMarkerPrefix}${filedDay}`,
          complianceFiledKey('acreage_report', yearIndex, complianceDay),
        );
        return {
          state: {
            ...state,
            programsState: {
              applications: nextApplications,
              funds: state.programsState?.funds ?? {},
            },
          },
          code: 'OK',
          data: {
            crop,
            filedAcres,
            yearIndex,
            key,
            deadlineDay: FSA_ACREAGE_REPORT_DEADLINE_DAY,
            electionWindows: FSA_ELECTION_WINDOWS,
            electionDeadlineDay: fsaElectionDeadlineFor(state.clock.day),
            signupWindow: {
              startDay: FSA_CALIBRATED_RULES.signupStartDay,
              endDay: FSA_CALIBRATED_RULES.signupEndDay,
            },
            filedDay,
          },
        };
      },
    },
  },
  {
    order: 36,
    tool: {
      name: 'get_coop_equity',
      domain: 'finance',
      action: 'get_coop',
      phase: '*',
      description:
        'Return the co-op equity value derived from farm state. Caller equityCents and haircutPct are ignored and reported in ignoredArgs.',
      inputSchema: schemaWithExtraArgs('get_coop_equity', 'finance', {
        equityCents: { type: 'number' },
        equity_cents: { type: 'number' },
        haircutPct: { type: 'number' },
        haircut_pct: { type: 'number' },
      }),
      invoke: (state, args) => {
        const input = asRecord(args);
        const ignoredArgs = ['equityCents', 'haircutPct'].filter(
          (key) => input[key] !== undefined,
        );
        const equityCents = state.extendedSystems?.coop?.equityCents ?? 0;
        const value = coopEquityValueCents(equityCents);
        return {
          state,
          code: 'OK',
          data: {
            valueCents: value,
            equityCents,
            haircutPct: COOP_EQUITY_HAIRCUT_PCT,
            shares: state.extendedSystems?.coop?.membershipShares ?? 0,
            ...(() => {
              const since = coopDaysSinceDeparture(state);
              return since === null
                ? {}
                : {
                    departed: {
                      leftYearIndex: state.extendedSystems?.coop?.leftYearIndex,
                      leftDay: state.extendedSystems?.coop?.leftDay,
                      cooldownDaysRemaining: Math.max(
                        0,
                        COOP_REJOIN_COOLDOWN_DAYS - since,
                      ),
                    },
                  };
            })(),
            ...(ignoredArgs.length > 0 ? { ignoredArgs } : {}),
          },
        };
      },
    },
  },
  {
    order: 36.1,
    tool: {
      name: 'join_coop',
      domain: 'finance',
      action: 'join_coop',
      phase: 'M/A/E',
      description:
        'Buy one co-op membership share and join the patronage pool; equity enters NAV at the published haircut.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const shares = numberArg(input, 'shares', 1);
        if (!Number.isSafeInteger(shares) || shares <= 0) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { shares },
          };
        }
        const sinceDeparture = coopDaysSinceDeparture(state);
        if (
          sinceDeparture !== null &&
          sinceDeparture < COOP_REJOIN_COOLDOWN_DAYS
        ) {
          return {
            state,
            code: 'COOP_REJOIN_COOLDOWN',
            data: {
              code: 'COOP_REJOIN_COOLDOWN',
              reason: 'the published rejoin cooldown has not elapsed',
              cooldownDaysRemaining: COOP_REJOIN_COOLDOWN_DAYS - sinceDeparture,
              enablingTool: 'get_coop_equity',
            },
          };
        }
        const costCents = membershipShareCents(shares);
        if (state.finance.cashCents < costCents) {
          return {
            state,
            code: 'INSUFFICIENT_FUNDS',
            data: {
              code: 'INSUFFICIENT_FUNDS',
              reason: 'membership share exceeds cash on hand',
              enablingTool: 'borrow_operating_line',
              requiredCents: costCents,
              shortfallCents: Math.max(0, costCents - state.finance.cashCents),
            },
          };
        }
        const ledger = postLedgerEntry(
          state.ledger,
          state.clock,
          'Co-op membership',
          [
            {
              accountId: 'coop_equity',
              direction: 'debit',
              amountCents: costCents,
            },
            { accountId: 'cash', direction: 'credit', amountCents: costCents },
          ],
        );
        const prior = state.extendedSystems?.coop;
        // A live membership cannot be bought twice: shares are added only
        // after a departure or failure has cleared the record.
        if (coopMembershipActive(state)) {
          return {
            state,
            code: 'ALREADY_MEMBER',
            data: {
              shares: prior?.membershipShares ?? 0,
              enablingTool: 'get_coop_equity',
            },
          };
        }
        // A rejoin starts a new membership: departure and failure stamps go,
        // while patronage and call history stay on the record.
        const {
          leftYearIndex: _leftYear,
          leftDay: _leftDay,
          failedYearIndex: _failedYear,
          ...keptHistory
        } = prior ?? { equityCents: 0 };
        void _leftYear;
        void _leftDay;
        void _failedYear;
        return {
          state: {
            ...state,
            ledger,
            finance: {
              ...state.finance,
              cashCents: accountBalanceCents(ledger, 'cash'),
            },
            extendedSystems: {
              ...state.extendedSystems,
              coop: {
                ...keptHistory,
                equityCents: (prior?.equityCents ?? 0) + costCents,
                membershipShares: (prior?.membershipShares ?? 0) + shares,
              },
            },
          },
          code: 'OK',
          data: {
            shares,
            costCents,
            equityCents: (prior?.equityCents ?? 0) + costCents,
          },
        };
      },
    },
  },
  {
    order: 36.2,
    tool: {
      name: 'coop_capital_call',
      domain: 'finance',
      action: 'coop_capital_call',
      phase: 'M/A/E',
      description:
        'Settle an outstanding co-op capital call as cash into co-op equity, or defer it seven days with defer:true (bounded by the published deferral cap and persisted per call id). A scheduled call item must already exist (engine issue or schedule_coop_capital_call); caller callPct and date arguments are ignored and reported in ignoredArgs.',
      inputSchema: schemaWithExtraArgs('coop_capital_call', 'finance', {
        callPct: { type: 'number' },
        call: { type: 'number' },
        dueDay: { type: 'number' },
        dueYearIndex: { type: 'number' },
        defer: { type: 'boolean' },
      }),
      invoke: (state, args) => {
        const input = asRecord(args);
        const ignoredArgs = [
          'callPct',
          'call',
          'dueDay',
          'dueYearIndex',
        ].filter((key) => input[key] !== undefined);
        const coop = state.extendedSystems?.coop;
        if (coop === undefined) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { reason: 'farm holds no co-op membership' },
          };
        }
        const item = state.scheduled.find(
          (candidate) =>
            candidate.kind === COOP_CAPITAL_CALL_KIND &&
            (candidate.dueYearIndex ?? state.clock.yearIndex) <=
              state.clock.yearIndex &&
            (candidate.amountCents ?? 0) > 0,
        );
        if (item === undefined) {
          return {
            state,
            code: 'NO_OUTSTANDING_CALL',
            data: {
              code: 'NO_OUTSTANDING_CALL',
              reason: 'no outstanding co-op capital call to settle',
              enablingTool: 'schedule_coop_capital_call',
            },
          };
        }
        const deferrals = coopCallDeferrals(state, item.id);
        if (input['defer'] === true) {
          if (deferrals >= COOP_CALL_DEFERRAL_CAP) {
            return {
              state,
              code: 'DEFERRAL_CAP_REACHED',
              data: {
                code: 'DEFERRAL_CAP_REACHED',
                callId: item.id,
                deferrals,
                cap: COOP_CALL_DEFERRAL_CAP,
                reason: 'co-op capital call has reached its deferral cap',
                enablingTool: 'coop_capital_call',
              },
            };
          }
          const shiftedAbsolute =
            (item.dueYearIndex ?? state.clock.yearIndex) * 365 +
            (item.dueDay - 1) +
            7;
          const dueDay = (shiftedAbsolute % 365) + 1;
          const dueYearIndex = Math.floor(shiftedAbsolute / 365);
          return {
            state: {
              ...state,
              scheduled: state.scheduled.map((candidate) =>
                candidate.id === item.id
                  ? { ...candidate, dueDay, dueYearIndex }
                  : candidate,
              ),
              programsState: {
                applications: state.programsState?.applications ?? [],
                funds: {
                  ...(state.programsState?.funds ?? {}),
                  [`${COOP_CALL_DEFERRALS_KEY_PREFIX}${item.id}`]:
                    deferrals + 1,
                },
              },
            },
            code: 'OK',
            data: {
              callId: item.id,
              deferred: true,
              deferrals: deferrals + 1,
              cap: COOP_CALL_DEFERRAL_CAP,
              dueDay,
              dueYearIndex,
              enablingTool: 'coop_capital_call',
            },
          };
        }
        const callCents = item.amountCents ?? 0;
        if (state.finance.cashCents < callCents) {
          return {
            state,
            code: 'INSUFFICIENT_FUNDS',
            data: {
              code: 'INSUFFICIENT_FUNDS',
              reason: 'capital call exceeds cash on hand',
              enablingTool: 'borrow_operating_line',
              requiredCents: callCents,
              shortfallCents: Math.max(0, callCents - state.finance.cashCents),
              callId: item.id,
            },
          };
        }
        const ledger = postLedgerEntry(
          state.ledger,
          state.clock,
          `Co-op capital call ${item.id}`,
          [
            {
              accountId: 'coop_equity',
              direction: 'debit',
              amountCents: callCents,
            },
            { accountId: 'cash', direction: 'credit', amountCents: callCents },
          ],
        );
        return {
          state: {
            ...state,
            ledger,
            finance: {
              ...state.finance,
              cashCents: accountBalanceCents(ledger, 'cash'),
            },
            scheduled: state.scheduled.filter(
              (candidate) => candidate.id !== item.id,
            ),
            extendedSystems: {
              ...state.extendedSystems,
              coop: {
                ...coop,
                equityCents: coop.equityCents + callCents,
                capitalCallCents: (coop.capitalCallCents ?? 0) + callCents,
              },
            },
          },
          code: 'OK',
          data: {
            callId: item.id,
            callCents,
            dueDay: item.dueDay,
            dueYearIndex: item.dueYearIndex ?? state.clock.yearIndex,
            deferrals,
            deferralCap: COOP_CALL_DEFERRAL_CAP,
            capitalCallCents: (coop.capitalCallCents ?? 0) + callCents,
            ...(ignoredArgs.length > 0 ? { ignoredArgs } : {}),
          },
        };
      },
    },
  },
  {
    order: 36.25,
    tool: {
      name: 'schedule_coop_capital_call',
      domain: 'finance',
      action: 'schedule_coop_capital_call',
      phase: 'M/A/E',
      description:
        'Schedule the engine-derived co-op capital call for Night settlement. Caller callPct and due-date arguments are ignored and reported in ignoredArgs; the call is a known payable in get_upcoming_obligations.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const ignoredArgs = [
          'callPct',
          'call',
          'dueDay',
          'dueYearIndex',
        ].filter((key) => input[key] !== undefined);
        const callerDay = input['dueDay'];
        const callerYear = input['dueYearIndex'];
        if (
          callerDay !== undefined &&
          (!Number.isSafeInteger(callerDay) ||
            (callerDay as number) < 1 ||
            (callerDay as number) > 365)
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { reason: 'due date must be a whole day within a crop year' },
          };
        }
        if (
          callerYear !== undefined &&
          (!Number.isSafeInteger(callerYear) || (callerYear as number) < 0)
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { reason: 'due date must be a whole day within a crop year' },
          };
        }
        const coop = state.extendedSystems?.coop;
        if (coop === undefined) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { reason: 'farm holds no co-op membership' },
          };
        }
        const terms = coopCapitalCallTerms(state);
        const callCents = terms.amountCents;
        if (callCents <= 0) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { callPct: terms.callPct, reason: 'capital call is empty' },
          };
        }
        const dueDay = terms.dueDay;
        const dueYearIndex = terms.dueYearIndex;
        const existing = state.scheduled.find(
          (item) =>
            item.kind === COOP_CAPITAL_CALL_KIND &&
            (item.dueYearIndex ?? state.clock.yearIndex) === dueYearIndex,
        );
        if (existing !== undefined) {
          return {
            state,
            code: 'CALL_ALREADY_SCHEDULED',
            data: {
              code: 'CALL_ALREADY_SCHEDULED',
              reason: 'a capital call is already scheduled for this year',
              existingId: existing.id,
              dueYearIndex,
              dueDay: existing.dueDay,
              enablingTool: 'pay_coop_call',
            },
          };
        }
        // One authoritative call id per crop year: the same id the engine
        // producer uses, so the tool can never stack a second call for a year.
        const id = `COOPCALL-ENGINE-${dueYearIndex}`;
        return {
          state: {
            ...state,
            scheduled: [
              ...state.scheduled,
              {
                id,
                kind: COOP_CAPITAL_CALL_KIND,
                dueDay,
                dueYearIndex,
                amountCents: callCents,
              },
            ],
          },
          code: 'OK',
          data: {
            id,
            kind: COOP_CAPITAL_CALL_KIND,
            callCents,
            callPct: terms.callPct,
            dueDay,
            dueYearIndex,
            ...(ignoredArgs.length > 0 ? { ignoredArgs } : {}),
          },
        };
      },
    },
  },
  {
    order: 36.26,
    tool: {
      name: 'record_coop_failure',
      domain: 'finance',
      action: 'record_coop_failure',
      phase: 'M/A/E',
      description:
        'Record a co-op failure event for the current crop year. The Night sweep settles it by writing co-op equity down to zero and clearing the stale coop_equity ledger asset, filing a loss notice.',
      invoke: (state, args) => {
        const input = asRecord(args);
        // The advertised year is the current one: a named year is validated,
        // never silently ignored, because the Night settle keys on the clock.
        const requestedYear = numberArg(
          input,
          'yearIndex',
          numberArg(input, 'year', state.clock.yearIndex),
        );
        if (
          !Number.isSafeInteger(requestedYear) ||
          requestedYear !== state.clock.yearIndex
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              yearIndex: requestedYear,
              currentYearIndex: state.clock.yearIndex,
            },
          };
        }
        const coop = state.extendedSystems?.coop;
        if (coop === undefined) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { reason: 'farm holds no co-op membership' },
          };
        }
        const key = `${COOP_FAILURE_PREFIX}${state.clock.yearIndex}`;
        const applications = state.programsState?.applications ?? [];
        if (applications.includes(key)) {
          return { state, code: 'ALREADY_FILED', data: { key } };
        }
        return {
          state: {
            ...state,
            programsState: {
              applications: [...applications, key],
              funds: state.programsState?.funds ?? {},
            },
          },
          code: 'OK',
          data: { key, yearIndex: state.clock.yearIndex },
        };
      },
    },
  },
  {
    order: 36.3,
    tool: {
      name: 'leave_coop',
      domain: 'finance',
      action: 'leave_coop',
      phase: 'M/A/E',
      description:
        'Leave the co-op, applying the forfeiture schedule to allocated equity.',
      invoke: (state) => {
        const coop = state.extendedSystems?.coop;
        if (coop === undefined) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { reason: 'farm holds no co-op membership' },
          };
        }
        const departure = coopDeparture(coop.equityCents);
        let ledger = state.ledger;
        if (departure.forfeitedEquityCents > 0) {
          ledger = postLedgerEntry(
            ledger,
            state.clock,
            'Co-op departure forfeiture',
            [
              {
                accountId: 'losses',
                direction: 'debit',
                amountCents: departure.forfeitedEquityCents,
              },
              {
                accountId: 'coop_equity',
                direction: 'credit',
                amountCents: departure.forfeitedEquityCents,
              },
            ],
          );
        }
        const departed: FarmState = {
          ...state,
          ledger,
          finance: {
            ...state.finance,
            cashCents: accountBalanceCents(ledger, 'cash'),
          },
          extendedSystems: {
            ...state.extendedSystems,
            coop: {
              ...coop,
              equityCents: departure.retainedEquityCents,
              membershipShares: 0,
              leftYearIndex: state.clock.yearIndex,
              leftDay: state.clock.day,
            },
          },
        };
        const finalState = adjustNeighbourStanding(
          departed,
          COOP_NEIGHBOUR_ID,
          -COOP_DEPARTURE_STANDING_PENALTY,
          state.clock,
        );
        return {
          state: finalState,
          code: 'OK',
          data: departure,
        };
      },
    },
  },
  {
    order: 36.35,
    tool: {
      name: 'pay_coop_call',
      domain: 'finance',
      action: 'pay_coop_call',
      phase: 'M/A/E',
      description:
        'Pay the outstanding defaulted co-op capital call from the published debt marker, restoring co-op equity. The standing consequence of the default is not erased.',
      invoke: (state) => {
        const coop = state.extendedSystems?.coop;
        if (coop === undefined) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { reason: 'farm holds no co-op membership' },
          };
        }
        const debtKey = coopCallDebtKey(state.clock.yearIndex);
        const debtCents = outstandingCoopCallDebtCents(state);
        if (debtCents <= 0) {
          return {
            state,
            code: 'NO_DEFAULT',
            data: {
              code: 'NO_DEFAULT',
              reason: 'no defaulted co-op capital call is on record',
              debtKey,
              debtCents: 0,
              enablingTool: 'schedule_coop_capital_call',
            },
          };
        }
        if (state.finance.cashCents < debtCents) {
          return {
            state,
            code: 'INSUFFICIENT_FUNDS',
            data: {
              code: 'INSUFFICIENT_FUNDS',
              reason: 'defaulted call balance exceeds cash on hand',
              enablingTool: 'borrow_operating_line',
              requiredCents: debtCents,
              shortfallCents: Math.max(0, debtCents - state.finance.cashCents),
            },
          };
        }
        const ledger = postLedgerEntry(
          state.ledger,
          state.clock,
          'Defaulted co-op call payment',
          [
            {
              accountId: 'coop_equity',
              direction: 'debit',
              amountCents: debtCents,
            },
            { accountId: 'cash', direction: 'credit', amountCents: debtCents },
          ],
        );
        const funds = { ...(state.programsState?.funds ?? {}) };
        for (const key of Object.keys(funds)) {
          if (key === debtKey || key.startsWith(`${debtKey}:`)) funds[key] = 0;
        }
        return {
          state: settleDefaultedCoopCallPayables(
            {
              ...state,
              ledger,
              finance: {
                ...state.finance,
                cashCents: accountBalanceCents(ledger, 'cash'),
              },
              programsState: {
                applications: state.programsState?.applications ?? [],
                funds,
              },
              extendedSystems: {
                ...state.extendedSystems,
                coop: {
                  ...coop,
                  equityCents: coop.equityCents + debtCents,
                },
              },
              notices: [
                ...state.notices,
                {
                  id: uniqueNoticeId('NOTICE-COOP-CALL-PAID', state.notices),
                  day: state.clock.day,
                  yearIndex: state.clock.yearIndex,
                  phase: state.clock.phase,
                  code: 'COOP_CALL_PAID',
                  message: `Defaulted co-op call paid: ${debtCents}c restored to equity`,
                },
              ],
            },
            state.clock,
          ),
          code: 'OK',
          data: { debtKey, paidCents: debtCents },
        };
      },
    },
  },
  {
    order: 58.5,
    tool: {
      name: 'post_custom_offer',
      domain: 'finance',
      action: 'post_custom_offer',
      phase: 'M/A/E',
      description:
        'List a custom-work offer so record_ancillary_income settles only against published rate and units. Optionally grant the custom-work licence in the same call.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const offerId = stringArg(input, 'offerId');
        const rateCents = Math.round(numberArg(input, 'rateCents', 0));
        const units = Math.round(numberArg(input, 'units', 0));
        if (
          offerId.length === 0 ||
          !Number.isSafeInteger(rateCents) ||
          rateCents <= 0 ||
          !Number.isSafeInteger(units) ||
          units <= 0
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { offerId, rateCents, units },
          };
        }
        const applications = state.programsState?.applications ?? [];
        const funds = state.programsState?.funds ?? {};
        const countKey = customOfferCountKey(state.clock.yearIndex);
        const postedThisYear = funds[countKey] ?? 0;
        if (postedThisYear >= MAX_CUSTOM_OFFERS_PER_YEAR) {
          return {
            state,
            code: 'CAPACITY_EXCEEDED',
            data: {
              offerId,
              max: MAX_CUSTOM_OFFERS_PER_YEAR,
              postedThisYear,
              enablingTool: 'record_ancillary_income',
            },
          };
        }
        const key = `custom_offer:${offerId}:${rateCents}:${units}:${input['licenceRequired'] === true ? 1 : 0}`;
        if (applications.includes(key)) {
          return { state, code: 'ALREADY_SETTLED', data: { offerId } };
        }
        const nextApplications = [...applications, key];
        if (
          input['licenceGranted'] === true &&
          !nextApplications.includes('custom_work_licence')
        ) {
          nextApplications.push('custom_work_licence');
        }
        return {
          state: {
            ...state,
            programsState: {
              applications: nextApplications,
              funds: { ...funds, [countKey]: postedThisYear + 1 },
            },
          },
          code: 'OK',
          data: { offerId, rateCents, units, key },
        };
      },
    },
  },
  {
    order: 59,
    tool: {
      name: 'record_ancillary_income',
      domain: 'finance',
      action: 'record_ancillary',
      phase: 'M/A/E',
      description:
        'Record ancillary custom work or off-farm wages. Wage-only calls supply offFarmHours and wageCentsPerHour without an offer; custom work names a posted offer and requires a completed harvest work order bound to a machine (NO_WORK_EVIDENCE otherwise). Published phase and season caps truncate gross income, and costs net through the ledger.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const applications = state.programsState?.applications ?? [];
        const offFarmHours = Math.max(0, numberArg(input, 'offFarmHours', 0));
        const wageCentsPerHour = Math.max(
          0,
          numberArg(input, 'wageCentsPerHour', 0),
        );
        const offerId =
          typeof input['offerId'] === 'string' ? input['offerId'] : null;
        const wageOnly =
          offerId === null && offFarmHours > 0 && wageCentsPerHour > 0;
        // Custom-work offer-posting table: when offers are posted on the
        // seam, only a listed offerId settles; otherwise NO_OFFER. Wage-only
        // work needs no neighbour job and settles directly.
        const listedOffers = applications.filter((entry) =>
          entry.startsWith('custom_offer:'),
        );
        let listedOffer: {
          readonly rateCents: number;
          readonly units: number;
          readonly licenceRequired: boolean;
        } | null = null;
        if (!wageOnly && listedOffers.length > 0) {
          if (offerId === null) {
            return {
              state,
              code: 'NO_OFFER',
              data: {
                reason: 'no listed custom-work offer matches this call',
                ...(['rateCents', 'units'].some(
                  (key) => input[key] !== undefined,
                )
                  ? {
                      ignoredArgs: ['rateCents', 'units'].filter(
                        (key) => input[key] !== undefined,
                      ),
                    }
                  : {}),
              },
            };
          }
          for (const entry of listedOffers) {
            const parts = entry.split(':');
            if (parts[1] !== offerId || parts.length !== 5) continue;
            const rate = Number(parts[2]);
            const offerUnits = Number(parts[3]);
            if (
              !Number.isSafeInteger(rate) ||
              !Number.isSafeInteger(offerUnits)
            ) {
              continue;
            }
            listedOffer = {
              rateCents: rate,
              units: offerUnits,
              licenceRequired: parts[4] === '1',
            };
          }
          if (listedOffer === null) {
            return {
              state,
              code: 'NO_OFFER',
              data: {
                reason: 'no listed custom-work offer matches this call',
                offerId,
                ...(['rateCents', 'units'].some(
                  (key) => input[key] !== undefined,
                )
                  ? {
                      ignoredArgs: ['rateCents', 'units'].filter(
                        (key) => input[key] !== undefined,
                      ),
                    }
                  : {}),
              },
            };
          }
          if (
            listedOffer.licenceRequired &&
            !applications.includes('custom_work_licence')
          ) {
            return {
              state,
              code: 'LICENCE_REQUIRED',
              data: {
                offerId,
                reason: 'this custom-work offer requires a licence flag',
              },
            };
          }
        }
        const ignoredArgs = ['rateCents', 'units'].filter(
          (key) => !wageOnly && input[key] !== undefined,
        );
        if (!wageOnly && listedOffer === null) {
          return {
            state,
            code: 'NO_OFFER',
            data: {
              reason: 'no listed custom-work offer matches this call',
              ...(ignoredArgs.length > 0 ? { ignoredArgs } : {}),
            },
          };
        }
        const rateCents = wageOnly ? 0 : (listedOffer?.rateCents ?? 0);
        const units = wageOnly ? 0 : (listedOffer?.units ?? 0);
        if (!wageOnly && (rateCents <= 0 || units <= 0)) {
          return {
            state,
            code: 'NO_OFFER',
            data: {
              reason: 'no ancillary income offers are currently modeled',
              ...(ignoredArgs.length > 0 ? { ignoredArgs } : {}),
            },
          };
        }
        // Custom work pays for machine work actually done, not for the act of
        // posting (or accepting) an offer. Wage-only off-farm work has its own
        // owner-hours seam and is unaffected by this evidence gate.
        const workEvidence = wageOnly
          ? { ok: true, hours: offFarmHours }
          : completedHarvestWorkEvidence(state, input);
        if (!workEvidence.ok) {
          return {
            state,
            code: NO_WORK_EVIDENCE,
            data: {
              offerId,
              reason: 'no completed harvest work order bound to a machine',
              enablingTool: 'harvest_field',
            },
          };
        }
        // Validate the request before consulting settlement history: an
        // invalid call must report its own error, never ALREADY_SETTLED.
        const ownerHoursAvailable = OWNER_ANCILLARY_HOURS_AVAILABLE;
        const ownerHours = numberArg(input, 'ownerHours', units + offFarmHours);
        if (
          (input['ownerHours'] !== undefined || offFarmHours > 0) &&
          ownerHourConflict(ownerHours, ownerHoursAvailable)
        ) {
          return {
            state,
            code: 'CAPACITY_EXCEEDED',
            data: { ownerHours, ownerHoursAvailable },
          };
        }
        const daysLate = Math.max(
          0,
          Math.round(numberArg(input, 'daysLate', 0)),
        );
        const completed = input['completed'] !== false;
        const clientIdRaw =
          typeof input['clientId'] === 'string' && input['clientId'].length > 0
            ? input['clientId']
            : null;
        const clientId = clientIdRaw ?? 'custom_work_client';
        if (daysLate > 0 || !completed) {
          const canonical = clientId.startsWith('neighbour:')
            ? clientId.slice('neighbour:'.length)
            : clientId;
          const knownNeighbours = new Set(
            (state.neighbours ?? []).map((neighbour) => neighbour.id),
          );
          if (clientIdRaw === null || !knownNeighbours.has(canonical)) {
            return {
              state,
              code: 'UNKNOWN_NEIGHBOUR',
              data: {
                clientId,
                reason: 'late or failed custom work must name a real neighbour',
              },
            };
          }
        }
        // Completion evidence is the persisted work order plus machine, never
        // the settlement clock or the caller-supplied offer id. The marker
        // records the day it settled, so a replay on a later day is refused
        // while same-day repeats stay bounded by the phase and season caps.
        const customEvidenceId =
          !wageOnly &&
          workEvidence.orderId !== undefined &&
          workEvidence.machineId !== undefined
            ? `${workEvidence.orderId}:${workEvidence.machineId}`
            : undefined;
        const customCompletionKey =
          customEvidenceId !== undefined
            ? customWorkCompletionKey(customEvidenceId)
            : undefined;
        const settled =
          customEvidenceId !== undefined &&
          isCustomWorkSettled(state, customEvidenceId);
        const settlementMarker =
          absoluteRunDay(state.clock.yearIndex, state.clock.day) + 1;
        const priorCompletionMarker =
          settled && customCompletionKey !== undefined
            ? (state.programsState?.funds?.[customCompletionKey] ?? 0)
            : 0;
        const lateSettlement = daysLate > 0 || !completed;
        const lateSettlementKey =
          lateSettlement && customEvidenceId !== undefined
            ? `custom_work_late:${customEvidenceId}`
            : undefined;
        if (settled && priorCompletionMarker !== settlementMarker) {
          return {
            state,
            code: 'ALREADY_SETTLED',
            data: { completionKey: customCompletionKey },
          };
        }
        const postingOnceKey =
          lateSettlementKey ??
          (priorCompletionMarker === 0 ? customCompletionKey : undefined);
        if (
          postingOnceKey !== undefined &&
          hasLedgerOnceKey(state.ledger, postingOnceKey)
        ) {
          return {
            state,
            code: 'ALREADY_SETTLED',
            data: { completionKey: postingOnceKey },
          };
        }
        const wageCents = offFarmWageCents(offFarmHours, wageCentsPerHour);
        const grossCents = ancillaryIncomeCents(
          units,
          rateCents,
          wageCents,
          Number.MAX_SAFE_INTEGER,
        );
        const phase = (
          state.clock.phase === 'night' ? 'evening' : state.clock.phase
        ) as 'morning' | 'afternoon' | 'evening';
        const prior = state.extendedSystems?.ancillary;
        const sameSeason = prior?.capYearIndex === state.clock.yearIndex;
        const seasonIncomeCents = sameSeason ? (prior?.incomeCents ?? 0) : 0;
        const dominanceTripped = ancillaryDominanceGuard(
          grossCents,
          phase,
          seasonIncomeCents,
        );
        const samePhase =
          sameSeason &&
          prior?.capPhase === phase &&
          prior.capDay === state.clock.day;
        const alreadyRecorded = samePhase
          ? (prior?.recordedThisPhaseCents ?? 0)
          : 0;
        const capCents = phaseAncillaryCapCents(phase);
        const remainingCap = Math.max(0, capCents - alreadyRecorded);
        const remainingSeasonCap =
          seasonAncillaryRemainingCents(seasonIncomeCents);
        const dominanceBlocked =
          dominanceTripped && (remainingCap === 0 || remainingSeasonCap === 0);
        const capped = cappedAncillaryIncomeCents(grossCents, phase);
        const recordedCents = Math.min(
          capped.incomeCents,
          remainingCap,
          remainingSeasonCap,
        );
        const seasonAfter = seasonIncomeCents + recordedCents;
        const fuelCents = Math.max(
          0,
          Math.round(numberArg(input, 'fuelCents', 0)),
        );
        const laborCents = Math.max(
          0,
          Math.round(numberArg(input, 'laborCents', 0)),
        );
        const wearCents = Math.max(
          0,
          Math.round(numberArg(input, 'wearCents', 0)),
        );
        const travelCents = Math.max(
          0,
          Math.round(numberArg(input, 'travelCents', 0)),
        );
        const costCents = fuelCents + laborCents + wearCents + travelCents;
        // The late claim is state-priced from the published offer terms, never
        // truncated by this call's income cap: a capped or loss-making job still
        // owes the full liability, settled cash-first with the remainder on
        // accounts payable by the canonical posting.
        const liabilityCents = customWorkLateLiabilityCents({
          rateCents,
          units,
          daysLate,
        });
        // Margin against the revenue actually recorded: the income cap can
        // truncate it, so a rate x units recomputation would overstate it.
        const marginCents = recordedCents - costCents;
        const netCents = marginCents;
        const standingHit =
          daysLate > 0 || !completed
            ? customWorkStandingHit(daysLate, completed)
            : 0;
        // Standing settles through the canonical custom-work writer and is
        // applied even when the income cap leaves nothing to post.
        const withStanding = (next: FarmState): FarmState =>
          standingHit === 0
            ? next
            : applyCustomWorkStandingHit(
                next,
                state.clock,
                clientId,
                standingHit,
                completed ? 'custom work late' : 'custom work failed',
              );
        if (recordedCents === 0 && costCents === 0 && liabilityCents === 0) {
          return {
            state: withStanding(state),
            code: 'OK',
            data: {
              grossCents,
              recordedCents: 0,
              costCents: 0,
              netCents: 0,
              cappedCents: grossCents,
              dominanceTripped,
              dominanceBlocked,
              phaseCapCents: capCents,
              remainingPhaseCapCents: remainingCap,
              seasonIncomeCents: seasonAfter,
              seasonCapCents: SEASON_ANCILLARY_CAP_CENTS,
              remainingSeasonCapCents:
                seasonAncillaryRemainingCents(seasonAfter),
              ...(standingHit > 0 ? { standingHit, clientId } : {}),
              ...(ignoredArgs.length > 0 ? { ignoredArgs } : {}),
            },
          };
        }
        const entries = [
          ...(netCents > 0
            ? [
                {
                  accountId: 'cash',
                  direction: 'debit' as const,
                  amountCents: netCents,
                },
              ]
            : netCents < 0
              ? [
                  {
                    accountId: 'cash',
                    direction: 'credit' as const,
                    amountCents: -netCents,
                  },
                ]
              : []),
          ...(fuelCents > 0
            ? [
                {
                  accountId: 'fuel',
                  direction: 'debit' as const,
                  amountCents: fuelCents,
                },
              ]
            : []),
          ...(laborCents > 0
            ? [
                {
                  accountId: 'labor',
                  direction: 'debit' as const,
                  amountCents: laborCents,
                },
              ]
            : []),
          ...(wearCents > 0
            ? [
                {
                  accountId: 'repairs',
                  direction: 'debit' as const,
                  amountCents: wearCents,
                },
              ]
            : []),
          ...(travelCents > 0
            ? [
                {
                  accountId: 'contractor_expense',
                  direction: 'debit' as const,
                  amountCents: travelCents,
                },
              ]
            : []),
          ...(recordedCents > 0
            ? [
                {
                  accountId: 'custom_work',
                  direction: 'credit' as const,
                  amountCents: recordedCents,
                },
              ]
            : []),
        ];
        if (entries.length < 2) {
          // No revenue or cost entry to post: settle the full late claim (and
          // standing) alone, under the same once key a replay would consult.
          return {
            state: postCustomWorkLateLiability(
              withStanding(state),
              state.clock,
              liabilityCents,
              completed
                ? 'Custom work late liability'
                : 'Custom work failure liability',
              postingOnceKey,
            ),
            code: 'OK',
            data: {
              grossCents,
              recordedCents: 0,
              costCents: 0,
              netCents: 0,
              cappedCents: grossCents,
              dominanceTripped,
              dominanceBlocked,
              phaseCapCents: capCents,
              remainingPhaseCapCents: remainingCap,
              seasonIncomeCents: seasonAfter,
              seasonCapCents: SEASON_ANCILLARY_CAP_CENTS,
              remainingSeasonCapCents:
                seasonAncillaryRemainingCents(seasonAfter),
              liabilityCents,
              ...(standingHit > 0 ? { standingHit, clientId } : {}),
              ...(ignoredArgs.length > 0 ? { ignoredArgs } : {}),
            },
          };
        }
        const ledger = postLedgerEntry(
          state.ledger,
          state.clock,
          'Record ancillary custom work',
          entries,
          postingOnceKey,
        );
        let working: typeof state = {
          ...state,
          finance: {
            ...state.finance,
            cashCents: accountBalanceCents(ledger, 'cash'),
          },
          ledger,
          notices:
            dominanceTripped && !dominanceBlocked && alreadyRecorded === 0
              ? [
                  ...state.notices,
                  {
                    id: uniqueNoticeId(
                      `NOTICE-ANCILLARY-DOMINANCE-${state.clock.yearIndex}-${state.clock.day}`,
                      state.notices,
                    ),
                    day: state.clock.day,
                    yearIndex: state.clock.yearIndex,
                    phase: state.clock.phase,
                    code: ANCILLARY_DOMINANCE_NOTICE_CODE,
                    message:
                      'high-severity: ancillary income reached a dominance ceiling; further capped work earns nothing this phase or season',
                  },
                ]
              : state.notices,
          programsState: {
            applications: state.programsState?.applications ?? [],
            funds: {
              ...(state.programsState?.funds ?? {}),
              ...(customCompletionKey !== undefined
                ? { [customCompletionKey]: settlementMarker }
                : {}),
            },
          },
          extendedSystems: {
            ...state.extendedSystems,
            ancillary: {
              incomeCents: seasonAfter,
              capYearIndex: state.clock.yearIndex,
              capDay: state.clock.day,
              capPhase: phase,
              recordedThisPhaseCents: alreadyRecorded + recordedCents,
            },
          },
        };
        working = withStanding(working);
        // Settle the liability on its own canonical posting: cash first, then
        // accounts payable, never silently dropped at the income cap.
        working = postCustomWorkLateLiability(
          working,
          state.clock,
          liabilityCents,
          completed
            ? 'Custom work late liability'
            : 'Custom work failure liability',
        );
        return {
          state: working,
          code: 'OK',
          data: {
            grossCents,
            recordedCents,
            costCents,
            netCents,
            cappedCents: grossCents - recordedCents,
            dominanceTripped,
            dominanceBlocked,
            phaseCapCents: capCents,
            remainingPhaseCapCents: remainingCap,
            seasonIncomeCents: seasonAfter,
            seasonCapCents: SEASON_ANCILLARY_CAP_CENTS,
            remainingSeasonCapCents: seasonAncillaryRemainingCents(seasonAfter),
            liabilityCents,
            ...(standingHit > 0 ? { standingHit, clientId } : {}),
            ...(ignoredArgs.length > 0 ? { ignoredArgs } : {}),
          },
        };
      },
    },
  },
];
