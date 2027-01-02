/** Defines agent tools for credit products, collateral pledges, and supplier holds. */
import { errorMessage } from '../../core/errors.ts';
import { uniqueId, uniqueNoticeId } from '../../core/ids.ts';
import {
  CALIBRATED_LENDERS,
  commercialDenialReason,
  fsaFallbackProduct,
} from '../../engine/calibrated-finance.ts';
import { COMPLIANCE_FILED_PREFIX } from '../../engine/compliance.ts';
import { resolveProjectionArtifact } from '../../engine/consultation.ts';
import {
  applyReturnedPaymentEvent,
  COLLATERAL_ADVANCE_PCT,
  COMMERCIAL_CREDIT_MAX_CENTS,
  COMMERCIAL_DENIAL_PREFIX,
  CREDIT_DISBURSEMENT_KIND,
  CREDIT_RATE_TENOR_ARG_KEYS,
  CREDIT_RATING_PREFIX,
  type CreditProduct,
  collateralValueKey,
  commercialDenialOnRecord,
  creditAbsoluteDay,
  creditDecision,
  creditDisbursementRateKey,
  creditLastApplicationDay,
  creditProcessingLagDays,
  creditProductAvailable,
  creditProductCapCents,
  creditRateBps,
  creditRatingFromApplications,
  creditSettlementDay,
  creditYearAndDay,
  DEFAULT_PRIME_PCT,
  hasPendingCreditDisbursement,
  pledgedCollateralHeadroomCents,
  pledgedCollateralValueCents,
  quotedCreditRateBps,
  STORAGE_FACILITY_DOWN_PAYMENT_PCT,
  SUPPLIER_HOLD_PREFIX,
  supplierHoldOnRecord,
  UNVERIFIED_DENIAL_CLAIM_PREFIX,
} from '../../engine/credit.ts';
import { upcomingObligationItems } from '../../engine/finance/obligations-night.ts';
import {
  repayTermLoan,
  syncDebt,
  termLoanRepaidKey,
} from '../../engine/finance.ts';
import { accountBalanceCents, postLedgerEntry } from '../../engine/ledger.ts';
import {
  borrowingBaseFromState,
  collateralOutletLotDecision,
  collateralPayoffPaidKey,
  collateralSecuredLoanId,
  deriveCollateralFunds,
  guaranteePricingCents,
  hasLienPayoff,
  hasLienRelease,
  hasSupplierReinstatement,
  hasWarehouseReceipt,
  isCollateralPledged,
  isStoredGrainLot,
  LENDER_FILED_DOC_PREFIX,
  LENDER_PACKAGE_DOCUMENTS,
  lenderFiledDocuments,
  lenderLineLimitCents,
  lenderLineLimitFundKey,
  lenderLineSpreadFundKey,
  lenderPackageStatus,
  lenderReviewWindowOpen,
  lenderStandingBand,
  OPENING_YEAR_NO_PRIOR_RETURN_EVIDENCE,
  openCovenantBreaches,
  operatingLineLimit,
  RETURNED_PAYMENT_FEE_CENTS,
  rebindCollateralSecuredLoan,
  recordCollateralPledge,
  recordLienPayoff,
  recordLienRelease,
  recordPendingPledge,
  recordSupplierReinstatement,
  recordWarehouseReceipt,
  resolveCollateralValueCents,
  SUPPLIER_REINSTATEMENT_FEE_CENTS,
  SUPPLIER_REINSTATEMENT_PREFIX,
  underwritingInputsFromState,
  warehouseReceiptKey,
} from '../../engine/lender.ts';
import {
  adjustReputation,
  LENDER_REPUTATION_KEY,
} from '../../engine/reputation.ts';
import {
  computeNav,
  withNpcCapacityAdjustmentForState,
} from '../../engine/scoring.ts';
import type { FarmState } from '../../engine/state/types.ts';
import { TAX_FILED_PREFIX } from '../../engine/tax.ts';
import {
  asRecord,
  numberArg,
  type OrderedToolDefinition,
  stringArg,
  type ToolDefinition,
} from '../registry-types.ts';
import { schemaWithExtraArgs } from './schema-extras.ts';

function nextCreditSequence(funds: Record<string, number> | undefined): number {
  const prior = funds?.['credit_request_seq'];
  return typeof prior === 'number' && Number.isSafeInteger(prior) && prior >= 0
    ? prior + 1
    : 1;
}

/**
 * Builds an alias handler that forwards to one canonical credit handler.
 * Purpose: the prompt-cited `record_collateral_pledge`/`record_lien_release`
 * names must resolve to real tools without a second implementation.
 * Owner: finance-credit registry. Sync: forwards to the same handler object.
 */
function creditAliasInvoke(canonicalName: string): ToolDefinition['invoke'] {
  return (state, args, context) => {
    const entry = financeCreditToolEntries.find(
      (candidate) => candidate.tool.name === canonicalName,
    );
    if (entry === undefined) {
      throw new Error(`missing canonical credit tool ${canonicalName}`);
    }
    return entry.tool.invoke(state, args, context);
  };
}

/** Products request_credit can underwrite (line and micro have their own tools). */
const REQUESTABLE_CREDIT_PRODUCTS = [
  'equipment_term',
  'government_direct',
  'government_direct_ownership',
  'government_guaranteed',
  'storage_facility',
  'dealer_financing',
  'supplier_credit',
] as const;

type RequestableCreditProduct = (typeof REQUESTABLE_CREDIT_PRODUCTS)[number];

/** Commercial products whose decline goes on record as a credit denial. */
const COMMERCIAL_CREDIT_PRODUCTS: ReadonlySet<string> = new Set([
  'equipment_term',
  'dealer_financing',
  'supplier_credit',
]);

/** Builds a credit denial decision for a D-rated farm (creditDecision prices A/B/C only). */
function deniedForRating(
  product: string,
  amountCents: number,
): {
  approved: false;
  product: string;
  amountCents: number;
  lagDays: number;
  reason: string;
} {
  return {
    approved: false,
    product,
    amountCents,
    lagDays: creditProcessingLagDays(product as CreditProduct, 'C'),
    reason: 'NO_NEW_CREDIT',
  };
}

/** Next tool that can unblock a denied credit request, by underwriting reason. */ function creditDenialEnablingTool(
  reason: string | undefined,
): string {
  switch (reason) {
    case 'SUPPLIER_HOLD':
      return 'clear_supplier_hold';
    case 'COMMERCIAL_DENIAL_REQUIRED':
    case 'NO_COMMERCIAL_DENIAL':
      return 'request_credit';
    case 'FILING_REQUIRED':
      return 'file_lender_package';
    case 'NEW_STORAGE_REQUIRED':
      return 'build_structure';
    case 'COLLATERAL_REQUIRED':
      return 'record_collateral_pledge';
    default:
      return reason?.startsWith('COMMERCIAL_DENIAL:')
        ? 'file_lender_package'
        : 'get_credit_status';
  }
}

/**
 * State-backed evidence that a payment actually failed. A self-reported
 * returned payment with no failed obligation is not evidence: without this
 * gate an agent could manufacture a rating downgrade and then a commercial
 * denial that unlocks government-direct credit (LCF-05).
 */
function returnedPaymentFailureEvidence(state: FarmState): string | null {
  const failure = state.finance.mandatoryPaymentFailure;
  if (failure !== undefined) {
    return `mandatory_payment_failure:${failure.kind}:${failure.yearIndex}:${failure.day}`;
  }
  if (state.finance.defaultedLoanId !== undefined) {
    return `defaulted_loan:${state.finance.defaultedLoanId}`;
  }
  const overdue = upcomingObligationItems(state, 365).items.find(
    (item) => item.overdue,
  );
  if (overdue !== undefined) {
    return `overdue_payment:${overdue.id}`;
  }
  if (state.finance.cashCents < 0) {
    return `negative_cash:${state.clock.yearIndex}:${state.clock.day}`;
  }
  return null;
}

// @lat: [[tool-catalog#Tool catalog#Money and risk#Finance and credit]]
// @lat: [[finance#Finance and capital#Final finance parity pass]]
/** Shared finance-credit tool entries constant. */
/**
 * Persisted evidence for one lender-package document. A caller-supplied label
 * is never evidence: each document must resolve to a record the farm already
 * holds, so a package cannot be assembled from strings alone. A prior-year tax
 * return is impossible in year zero. Returns the evidence id, or the enabling
 * tool that would create the missing record.
 */
function lenderDocumentEvidence(
  state: FarmState,
  document: string,
  yearIndex: number,
): { readonly evidenceId?: string; readonly enablingTool?: string } {
  const applications = state.programsState?.applications ?? [];
  switch (document) {
    case 'balance_sheet':
      return { evidenceId: `ledger:${state.ledger.postings.length}` };
    case 'prior_year_tax_return':
      if (yearIndex < 1) {
        return { evidenceId: OPENING_YEAR_NO_PRIOR_RETURN_EVIDENCE };
      }
      return applications.some((entry) =>
        entry.startsWith(`${TAX_FILED_PREFIX}${yearIndex - 1}:`),
      )
        ? { evidenceId: `${TAX_FILED_PREFIX}${yearIndex - 1}` }
        : { enablingTool: 'file_tax_return' };
    case 'insurance_proof': {
      const policies = state.insurance?.policies ?? [];
      return policies.length > 0
        ? {
            evidenceId: `insurance:${policies
              .map((policy) => policy.policyId)
              .join(',')}`,
          }
        : { enablingTool: 'enroll_insurance' };
    }
    case 'lease_copies': {
      const agreements = state.leases?.agreements ?? [];
      return agreements.length > 0
        ? {
            evidenceId: `lease:${agreements
              .map((agreement) => agreement.leaseId)
              .join(',')}`,
          }
        : { enablingTool: 'create_lease' };
    }
    case 'crop_plan': {
      const plans = (state.extendedSystems?.cropPlans?.plans ?? []).filter(
        (plan) => plan.yearIndex === yearIndex,
      );
      return plans.length > 0
        ? {
            evidenceId: `crop_plan:${plans.map((plan) => plan.id).join(',')}`,
          }
        : { enablingTool: 'record_crop_plan' };
    }
    default:
      return { enablingTool: 'get_lender_status' };
  }
}

// @lat: [[tool-catalog#Tool catalog#Money and risk#Finance and credit]]
// @lat: [[finance#Finance and capital#Final finance parity pass]]
/**
 * Provider schema for `file_lender_package` document lists. Only the published
 * six package document names or a verified cash-flow projection artifact id
 * are admitted, and duplicates are refused at the boundary so a repeated name
 * cannot reach the handler and corrupt the application markers.
 */
const lenderDocumentListSchema = {
  type: 'array',
  uniqueItems: true,
  maxItems: LENDER_PACKAGE_DOCUMENTS.length + 1,
  items: {
    anyOf: [
      { type: 'string', enum: [...LENDER_PACKAGE_DOCUMENTS] },
      {
        type: 'string',
        pattern: `^${LENDER_FILED_DOC_PREFIX}cash_flow_projection:`,
      },
    ],
  },
};

export const financeCreditToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 21.6,
    tool: {
      name: 'request_credit',
      domain: 'finance',
      action: 'borrow_credit',
      phase: 'M/A/E',
      description:
        'Request a term product (equipment, government direct/ownership/guaranteed, storage-facility, dealer, supplier). Approved requests schedule a disbursement after the published processing lag; the Night pass issues the term loan at the per-product rate. Denied commercial requests go on record as the credit denial that unlocks government direct.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const product = stringArg(input, 'product');
        if (
          !(REQUESTABLE_CREDIT_PRODUCTS as readonly string[]).includes(product)
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              product,
              reason:
                'product must be equipment_term, government_direct, government_direct_ownership, government_guaranteed, storage_facility, dealer_financing or supplier_credit (operating_line uses borrow_operating_line; emergency_micro uses request_emergency_micro)',
            },
          };
        }
        const requestedAmountCents = Math.round(
          numberArg(input, 'amountCents', numberArg(input, 'amount', 0)),
        );
        if (
          !Number.isSafeInteger(requestedAmountCents) ||
          requestedAmountCents <= 0
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { amountCents: requestedAmountCents },
          };
        }
        if (hasPendingCreditDisbursement(state.scheduled, product)) {
          const pending = state.scheduled.find(
            (item) =>
              item.kind === CREDIT_DISBURSEMENT_KIND &&
              item.productId === product,
          );
          return {
            state,
            code: 'DUPLICATE_CREDIT_REQUEST',
            data: {
              code: 'DUPLICATE_CREDIT_REQUEST',
              product,
              reason: 'one pending credit disbursement per product per year',
              pendingId: pending?.id ?? null,
              pendingDueDay: pending?.dueDay ?? null,
              enablingTool: 'get_credit_status',
            },
          };
        }
        const applications = state.programsState?.applications ?? [];
        const requestYearKey = `credit_request:${product}:${state.clock.yearIndex}`;
        if (applications.includes(requestYearKey)) {
          return {
            state,
            code: 'DUPLICATE_CREDIT_REQUEST',
            data: {
              code: 'DUPLICATE_CREDIT_REQUEST',
              product,
              yearIndex: state.clock.yearIndex,
              reason: 'one approved credit request per product per year',
              enablingTool: 'get_credit_status',
            },
          };
        }
        const ignoredArgs: string[] = [];
        const ratingRaw = creditRatingFromApplications(applications);
        const primePct = DEFAULT_PRIME_PCT;
        if (stringArg(input, 'rating').length > 0) ignoredArgs.push('rating');
        for (const key of CREDIT_RATE_TENOR_ARG_KEYS) {
          if (input[key] !== undefined && !ignoredArgs.includes(key)) {
            ignoredArgs.push(key);
          }
        }
        if (input['cashFlowProjectionFiled'] !== undefined) {
          ignoredArgs.push('cashFlowProjectionFiled');
        }
        if (input['farmPlanFiled'] !== undefined) {
          ignoredArgs.push('farmPlanFiled');
        }
        for (const key of [
          'newStorage',
          'promotionalRateOffered',
          'downPaymentPct',
          'guaranteePct',
          'premiumCents',
          'premiumRate',
          'salesClosingDay',
          'acreageReportDay',
          'premiumDueDay',
        ]) {
          if (input[key] !== undefined) ignoredArgs.push(key);
        }
        const filedDocs = lenderFiledDocuments(
          applications,
          state.clock.yearIndex,
        );
        const cashFlowProjectionFiled =
          filedDocs.includes('cash_flow_projection') ||
          applications.some((entry) =>
            entry.startsWith(`${COMPLIANCE_FILED_PREFIX}cash_flow_projection:`),
          );
        const farmPlanFiled =
          (state.extendedSystems?.farmPlan?.plans ?? []).some(
            (plan) => plan.yearIndex === state.clock.yearIndex,
          ) ||
          filedDocs.includes('crop_plan') ||
          applications.some((entry) =>
            entry.startsWith(`${COMPLIANCE_FILED_PREFIX}farm_plan:`),
          );
        const newStorage =
          applications.some((entry) => entry.startsWith('storage_facility:')) ||
          (state.structures ?? []).some((structure) =>
            /storage|silo|bin|grain/i.test(structure.id),
          );
        const promotionalRateOffered = applications.some((entry) =>
          entry.startsWith('promotional_rate:'),
        );
        const productCapCents = creditProductCapCents(product);
        const amountCents = Math.min(requestedAmountCents, productCapCents);
        // Down payments are state-derived product terms, never caller marks:
        // storage facilities require 15% equity and equipment 20%.
        const downPaymentShare =
          product === 'storage_facility'
            ? STORAGE_FACILITY_DOWN_PAYMENT_PCT
            : product === 'equipment_term'
              ? CALIBRATED_LENDERS.equipmentTerm.downPaymentPct / 100
              : 0;
        const requiredDownPaymentCents = Math.round(
          amountCents * downPaymentShare,
        );
        const supplierId =
          stringArg(input, 'supplierId') || stringArg(input, 'supplier_id');
        const denialOnRecord = commercialDenialOnRecord(applications);
        const holdOnRecord = supplierHoldOnRecord(
          applications,
          supplierId.length > 0 ? supplierId : undefined,
        );
        const navCents = Math.max(
          0,
          withNpcCapacityAdjustmentForState(computeNav(state), state).total,
        );
        const underwriting = underwritingInputsFromState(state, navCents);
        const screen = commercialDenialReason(underwriting);
        const fallbackProduct = fsaFallbackProduct(underwriting);
        const collateralId =
          stringArg(input, 'collateralId') || stringArg(input, 'collateral_id');
        if (
          collateralId.length > 0 &&
          resolveCollateralValueCents(state, collateralId) === null
        ) {
          // An un-receipted stored-grain lot is a specific, actionable
          // refusal: the asset exists but lacks the warehouse receipt that
          // makes it pledgeable.
          const collateralLot = state.inventory.find(
            (candidate) => candidate.id === collateralId,
          );
          const unReceiptedGrainLot =
            collateralLot !== undefined &&
            collateralLot.quantity > 0 &&
            isStoredGrainLot(collateralLot) &&
            !hasWarehouseReceipt(
              state.programsState?.applications ?? [],
              collateralId,
            );
          if (unReceiptedGrainLot) {
            return {
              state,
              code: 'INELIGIBLE_COLLATERAL',
              data: {
                code: 'INELIGIBLE_COLLATERAL',
                collateralId,
                reason:
                  'the collateral lot has no warehouse receipt; record_warehouse_receipt first',
                enablingTool: 'record_warehouse_receipt',
              },
            };
          }
          return {
            state,
            code: 'UNKNOWN_COLLATERAL',
            data: {
              code: 'UNKNOWN_COLLATERAL',
              collateralId,
              reason:
                'collateralId does not resolve to a pledgeable asset; use pledge_collateral or record_warehouse_receipt first',
              enablingTools: ['pledge_collateral', 'record_warehouse_receipt'],
            },
          };
        }
        const prerequisites = {
          commercialDenialOnRecord: denialOnRecord,
          commercialDenialScreen: screen,
          cashFlowProjectionFiled,
          farmPlanFiled,
          downPaymentPct: downPaymentShare * 100,
          newStorage,
          promotionalRateOffered,
          supplierHold: holdOnRecord,
          collateralOnOffer: collateralId.length > 0,
        };
        const availability = creditProductAvailable(
          product as RequestableCreditProduct,
          ratingRaw,
          prerequisites,
        );
        if (
          availability.available &&
          product === 'equipment_term' &&
          CALIBRATED_LENDERS.equipmentTerm.purchaseMoneySecurityInterest ===
            true &&
          collateralId.length === 0
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              code: 'VALIDATION_ERROR',
              reason: 'COLLATERAL_REQUIRED',
              product,
              enablingTool: 'record_collateral_pledge',
            },
          };
        }
        const decision =
          ratingRaw === 'D'
            ? deniedForRating(product, amountCents)
            : product === 'supplier_credit' && holdOnRecord
              ? {
                  approved: false as const,
                  product,
                  amountCents,
                  lagDays: creditProcessingLagDays(
                    product as RequestableCreditProduct,
                    ratingRaw as 'A' | 'B' | 'C',
                  ),
                  reason: 'SUPPLIER_HOLD',
                }
              : creditDecision(
                  ratingRaw as 'A' | 'B' | 'C',
                  amountCents,
                  product,
                  prerequisites,
                );
        if (!decision.approved) {
          let nextApplications = [...applications];
          if (
            COMMERCIAL_CREDIT_PRODUCTS.has(product) &&
            !denialOnRecord &&
            decision.reason !== 'SUPPLIER_HOLD'
          ) {
            nextApplications = [
              ...nextApplications,
              `${COMMERCIAL_DENIAL_PREFIX}${product}`,
            ];
          }
          const denialRecorded = nextApplications.length > applications.length;
          const deniedBase = denialRecorded
            ? {
                ...state,
                programsState: {
                  applications: nextApplications,
                  funds: state.programsState?.funds ?? {},
                },
              }
            : state;
          // An adverse authoritative credit decision (one that goes on record
          // as a commercial denial) moves the lender standing down so the next
          // pricing readout reflects it. The caller-claimed advisory path
          // `record_credit_denial` stays provenance-only and never moves score.
          const deniedState = denialRecorded
            ? adjustReputation(
                deniedBase,
                LENDER_REPUTATION_KEY,
                -2,
                'credit denial',
                state.clock,
              )
            : deniedBase;
          return {
            state: deniedState,
            code: 'CREDIT_DENIED',
            data: {
              ...decision,
              code: 'CREDIT_DENIED',
              reason: decision.reason ?? 'CREDIT_DENIED',
              enablingTool: creditDenialEnablingTool(decision.reason),
              denialOnRecord:
                denialOnRecord || nextApplications.length > applications.length,
              ...(screen !== null ? { commercialScreen: screen } : {}),
              ...(fallbackProduct !== null
                ? { fsaFallbackProduct: fallbackProduct }
                : {}),
              availabilityReason: availability.reason ?? null,
              advisoryOnly: true,
              fallbackDisbursementScheduled: false,
              ignoredArgs,
              borrowingBaseCents: borrowingBaseFromState(state),
            },
          };
        }
        const disbursementAbsolute =
          creditAbsoluteDay(state.clock.yearIndex, state.clock.day) +
          decision.lagDays;
        if (
          disbursementAbsolute > creditAbsoluteDay(state.clock.yearIndex, 365)
        ) {
          const beyond = creditSettlementDay(
            state.clock.yearIndex,
            state.clock.day,
            decision.lagDays,
          );
          return {
            state,
            code: 'LEAD_TIME_EXCEEDS_HORIZON',
            data: {
              code: 'LEAD_TIME_EXCEEDS_HORIZON',
              reason: 'disbursement would settle after the crop-year cutoff',
              lagDays: decision.lagDays,
              disbursementYearIndex: beyond.yearIndex,
              disbursementDay: beyond.day,
              nextApplicationDay: creditLastApplicationDay(
                product as RequestableCreditProduct,
                ratingRaw,
              ),
              nextApplicationYearIndex: state.clock.yearIndex,
              crossYearSettlement: beyond.crossYear,
              availabilityReason: availability.reason ?? null,
              enablingTool: 'request_credit',
            },
          };
        }
        const baseRateBps = creditRateBps(
          product as RequestableCreditProduct,
          ratingRaw as 'A' | 'B' | 'C',
          primePct,
        );
        const guaranteePct =
          product === 'government_guaranteed'
            ? CALIBRATED_LENDERS.fsaGuaranteed.federalGuaranteePct / 100
            : undefined;
        const guarantee =
          guaranteePct === undefined
            ? undefined
            : guaranteePricingCents({
                amountCents,
                guaranteePct,
                baseRateBps,
              });
        const rateBps = guarantee?.effectiveRateBps ?? baseRateBps;
        // The disbursement applies the persisted lender standing factor when
        // the Night pass issues the term loan, so the quote the agent reads
        // must include it while the stored disbursement rate stays the
        // pre-standing rate to avoid applying the factor twice.
        const quotedRateBps =
          quotedCreditRateBps(
            state,
            product as RequestableCreditProduct,
            ratingRaw as 'A' | 'B' | 'C',
            primePct,
          ) ?? rateBps;
        // The guarantee is a term (fee plus rate discount), never extra
        // principal: the borrower receives exactly the approved amount.
        const approvedAmountCents = Math.max(
          0,
          Math.min(amountCents, COMMERCIAL_CREDIT_MAX_CENTS) -
            requiredDownPaymentCents,
        );
        // A monotonic, persisted sequence survives scheduled-item settlement;
        // array length would reuse ids after a disbursement is removed.
        const priorSequence =
          state.programsState?.funds?.['credit_request_seq'];
        const sequence =
          typeof priorSequence === 'number' &&
          Number.isSafeInteger(priorSequence) &&
          priorSequence >= 0
            ? priorSequence + 1
            : 1;
        const scheduledIdBase = uniqueId(
          `CRD-${state.clock.yearIndex}-${state.clock.day}-${sequence}`,
          state.scheduled,
        );
        const feeMarker = `guarantee_fee_paid:${scheduledIdBase}`;
        // The down payment is the borrower's equity in the financed asset, so
        // it leaves cash now and books to that asset; the loan itself is the
        // principal net of equity. Both legs share one cash reserve check.
        const downPaymentAssetAccount =
          product === 'storage_facility' ? 'structures' : 'equipment';
        let feeLedger = state.ledger;
        let downPaymentPostedCents = 0;
        if (requiredDownPaymentCents > 0) {
          if (state.finance.cashCents < requiredDownPaymentCents) {
            return {
              state,
              code: 'INSUFFICIENT_FUNDS',
              data: {
                code: 'INSUFFICIENT_FUNDS',
                reason: 'down payment exceeds cash on hand',
                product,
                downPaymentPct: downPaymentShare * 100,
                requiredCents: requiredDownPaymentCents,
                cashCents: state.finance.cashCents,
                shortfallCents: Math.max(
                  0,
                  requiredDownPaymentCents - state.finance.cashCents,
                ),
                enablingTool: 'borrow_operating_line',
              },
            };
          }
          feeLedger = postLedgerEntry(
            feeLedger,
            state.clock,
            `Credit down payment ${product}`,
            [
              {
                accountId: downPaymentAssetAccount,
                direction: 'debit',
                amountCents: requiredDownPaymentCents,
              },
              {
                accountId: 'cash',
                direction: 'credit',
                amountCents: requiredDownPaymentCents,
              },
            ],
            `credit_down_payment:${scheduledIdBase}`,
          );
          downPaymentPostedCents = requiredDownPaymentCents;
        }
        const cashAfterDownPayment = accountBalanceCents(feeLedger, 'cash');
        let feePaidCents = 0;
        if (guarantee !== undefined && guarantee.feeCents > 0) {
          if (!applications.includes(feeMarker)) {
            feePaidCents = guarantee.feeCents;
            if (cashAfterDownPayment < feePaidCents) {
              return {
                state,
                code: 'INSUFFICIENT_FUNDS',
                data: {
                  code: 'INSUFFICIENT_FUNDS',
                  reason: 'guarantee fee exceeds cash on hand',
                  requiredCents: feePaidCents,
                  shortfallCents: Math.max(
                    0,
                    feePaidCents - cashAfterDownPayment,
                  ),
                  enablingTool: 'borrow_operating_line',
                },
              };
            }
            feeLedger = postLedgerEntry(
              feeLedger,
              state.clock,
              `Government guarantee fee ${product}`,
              [
                {
                  accountId: 'professional_fees',
                  direction: 'debit',
                  amountCents: feePaidCents,
                },
                {
                  accountId: 'cash',
                  direction: 'credit',
                  amountCents: feePaidCents,
                },
              ],
            );
          }
        }
        const disbursement = creditYearAndDay(disbursementAbsolute);
        const scheduledId = scheduledIdBase;
        let nextApplications = [
          ...applications,
          requestYearKey,
          ...(guarantee !== undefined && !applications.includes(feeMarker)
            ? [feeMarker]
            : []),
        ];
        if (collateralId.length > 0) {
          try {
            nextApplications = recordPendingPledge(
              nextApplications,
              scheduledId,
              collateralId,
            );
          } catch (error) {
            return {
              state,
              code: 'VALIDATION_ERROR',
              data: { message: errorMessage(error) },
            };
          }
        }
        return {
          state: {
            ...state,
            ledger: feeLedger,
            finance: {
              ...state.finance,
              cashCents:
                feePaidCents > 0 || downPaymentPostedCents > 0
                  ? accountBalanceCents(feeLedger, 'cash')
                  : state.finance.cashCents,
            },
            programsState: {
              applications: nextApplications,
              funds: {
                ...(state.programsState?.funds ?? {}),
                [creditDisbursementRateKey(scheduledId)]: rateBps,
                credit_request_seq: sequence,
              },
            },
            scheduled: [
              ...state.scheduled,
              {
                id: scheduledId,
                dueDay: disbursement.day,
                dueYearIndex: disbursement.yearIndex,
                kind: CREDIT_DISBURSEMENT_KIND,
                amountCents: approvedAmountCents,
                productId: product,
              },
            ],
          },
          code: 'OK',
          data: {
            scheduledId,
            product,
            amountCents: approvedAmountCents,
            cashCents: accountBalanceCents(feeLedger, 'cash'),
            rateBps: quotedRateBps,
            primePct,
            ...(guarantee === undefined
              ? {}
              : {
                  guaranteePct,
                  guaranteeFeeCents: guarantee.feeCents,
                  guaranteeFeePostedCents: feePaidCents,
                  baseRateBps,
                  guaranteedCents: guarantee.guaranteedCents,
                }),
            ignoredArgs,
            borrowingBaseCents: borrowingBaseFromState(state),
            lagDays: decision.lagDays,
            disbursementYearIndex: disbursement.yearIndex,
            disbursementDay: disbursement.day,
            nextApplicationDay: 1,
            nextApplicationYearIndex: state.clock.yearIndex + 1,
            crossYearSettlement: disbursement.yearIndex > state.clock.yearIndex,
            lastApplicationDay: creditLastApplicationDay(
              product as RequestableCreditProduct,
              ratingRaw,
            ),
            advisoryOnly: false,
            loanId: `CREDIT-${product}-${scheduledId}`,
            ...(screen !== null ? { commercialScreen: screen } : {}),
            ...(requestedAmountCents > amountCents
              ? {
                  cappedFromCents: requestedAmountCents,
                  capCents: amountCents,
                }
              : {}),
            ...(decision.reason !== undefined
              ? { underwritingNote: decision.reason }
              : {}),
            ...(collateralId.length > 0 ? { collateralId } : {}),
            ...(requiredDownPaymentCents > 0
              ? {
                  requiredDownPaymentCents,
                  downPaymentPostedCents,
                  downPaymentPct: downPaymentShare * 100,
                  financedPrincipalCents: approvedAmountCents,
                }
              : {}),
          },
        };
      },
    },
  },
  {
    order: 21.65,
    tool: {
      name: 'file_lender_package',
      domain: 'finance',
      action: 'file_lender_package',
      phase: 'M/A/E',
      description:
        'File the annual lender-review document package. Year-stamped markers, including a verified accountant artifact id for cash_flow_projection (lender_doc:cash_flow_projection:<consultId>) instead of a bare name, are recorded and used to recompute the operating line limit and spread from borrowing base, package completeness and standing band; a complete package in the review window improves those terms. Covenant checking is a separate nightly check at the covenant review day and is not enabled by filing.',
      inputSchema: schemaWithExtraArgs('file_lender_package', 'finance', {
        projectionArtifactId: { type: 'string' },
        documents: lenderDocumentListSchema,
        doc: lenderDocumentListSchema,
        documentIds: lenderDocumentListSchema,
      }),
      invoke: (state, args) => {
        const input = asRecord(args);
        // The declared vocabulary still carries the credit-application
        // economics (rating, prime, filing flags). None of them is read here:
        // the package is state-derived evidence, so echo whatever the caller
        // sent instead of silently dropping it.
        const packageReadKeys = new Set([
          'documents',
          'doc',
          'documentIds',
          'projectionArtifactId',
          'action',
          'dry_run',
        ]);
        const ignoredArgs = Object.keys(input).filter(
          (key) => !packageReadKeys.has(key),
        );
        const applications = state.programsState?.applications ?? [];
        const known = new Set<string>(LENDER_PACKAGE_DOCUMENTS);
        const requestedRaw =
          input['documents'] ?? input['doc'] ?? input['documentIds'];
        const requested = Array.isArray(requestedRaw) ? requestedRaw : [];
        const strings = requested
          .filter((entry): entry is string => typeof entry === 'string')
          .filter((entry, index, all) => all.indexOf(entry) === index);
        const projectionPrefix = `${LENDER_FILED_DOC_PREFIX}cash_flow_projection:`;
        const artifactIds = [
          ...strings.filter((entry) => entry.startsWith(projectionPrefix)),
          ...(typeof input['projectionArtifactId'] === 'string'
            ? [input['projectionArtifactId']]
            : []),
        ];
        const nameOnlyProjection = strings.some(
          (entry) =>
            entry === 'cash_flow_projection' ||
            entry === `${LENDER_FILED_DOC_PREFIX}cash_flow_projection`,
        );
        const documents: string[] = [];
        const missingEvidence: {
          readonly document: string;
          readonly enablingTool: string;
        }[] = [];
        for (const document of strings
          .filter((entry) => known.has(entry))
          .filter((entry) => entry !== 'cash_flow_projection')) {
          const evidence = lenderDocumentEvidence(
            state,
            document,
            state.clock.yearIndex,
          );
          if (evidence.evidenceId === undefined) {
            missingEvidence.push({
              document,
              enablingTool: evidence.enablingTool ?? 'get_lender_status',
            });
          } else {
            documents.push(document);
          }
        }
        const resolvedArtifacts = artifactIds.map((artifactId) => ({
          artifactId,
          artifact: resolveProjectionArtifact(state, artifactId),
        }));
        if (
          documents.length === 0 &&
          resolvedArtifacts.length === 0 &&
          !nameOnlyProjection
        ) {
          const recognized = strings.some((entry) => known.has(entry));
          return {
            state,
            code: recognized ? 'MISSING_DOCUMENT' : 'VALIDATION_ERROR',
            data: {
              reason: recognized
                ? 'no supplied lender document resolves to persisted evidence'
                : 'no recognized lender documents supplied',
              ...(missingEvidence.length > 0 ? { missingEvidence } : {}),
              ...(ignoredArgs.length > 0 ? { ignoredArgs } : {}),
            },
          };
        }
        const unverified = resolvedArtifacts.find(
          (entry) => entry.artifact === null,
        );
        const hasVerifiedProjection =
          resolvedArtifacts.length > 0 && unverified === undefined;
        if (
          (nameOnlyProjection && !hasVerifiedProjection) ||
          unverified !== undefined
        ) {
          return {
            state,
            code: 'MISSING_DOCUMENT',
            data: {
              code: 'MISSING_DOCUMENT',
              document: 'cash_flow_projection',
              reason:
                'a verified accountant projection artifact id is required',
              artifactId: unverified?.artifactId ?? null,
              enablingTool: 'manage_consultation',
              ...(ignoredArgs.length > 0 ? { ignoredArgs } : {}),
            },
          };
        }
        const yearIndex = state.clock.yearIndex;
        // Persist year-stamped markers from state-derived truth: no caller day
        // or forged filedDocuments array can buy full terms on the mutation
        // path, and a prior year's package cannot satisfy this one.
        const verifiedKeys = resolvedArtifacts.map((entry) =>
          entry.artifactId.startsWith(projectionPrefix)
            ? `${LENDER_FILED_DOC_PREFIX}${yearIndex}:${entry.artifactId.slice(LENDER_FILED_DOC_PREFIX.length)}`
            : entry.artifactId,
        );
        const keys = [
          ...documents.map(
            (doc) => `${LENDER_FILED_DOC_PREFIX}${yearIndex}:${doc}`,
          ),
          ...verifiedKeys,
        ].filter((key, index, all) => all.indexOf(key) === index);
        const nextApplications = [
          ...applications,
          ...keys.filter((key) => !applications.includes(key)),
        ];
        const filed = lenderFiledDocuments(nextApplications, yearIndex);
        const packageStatus = lenderPackageStatus(filed);
        // Preserve the earliest in-window filing day: a later re-file outside
        // the window must not overwrite a timely package or degrade its terms
        // back to the incomplete-package haircut (LCF-06).
        const priorFiledDayRaw =
          state.programsState?.funds?.[`lender_filed_day:${yearIndex}`];
        const priorFiledDay =
          typeof priorFiledDayRaw === 'number' &&
          Number.isSafeInteger(priorFiledDayRaw)
            ? priorFiledDayRaw
            : undefined;
        const priorInWindow =
          priorFiledDay !== undefined && lenderReviewWindowOpen(priorFiledDay);
        const currentInWindow = lenderReviewWindowOpen(state.clock.day);
        const persistedFiledDay = priorInWindow
          ? priorFiledDay
          : currentInWindow
            ? state.clock.day
            : (priorFiledDay ?? state.clock.day);
        const inReviewWindow = priorInWindow || currentInWindow;
        const band = lenderStandingBand({
          openBreaches: openCovenantBreaches(applications, yearIndex).length,
          packageComplete: packageStatus.complete,
          rating: creditRatingFromApplications(applications),
        });
        const lineLimit = operatingLineLimit(
          state.finance.operatingLineCents,
          borrowingBaseFromState(state),
          inReviewWindow
            ? packageStatus
            : { complete: false, missing: packageStatus.missing },
          band,
        );
        return {
          state: {
            ...state,
            programsState: {
              applications: nextApplications,
              funds: {
                ...(state.programsState?.funds ?? {}),
                [lenderLineLimitFundKey(yearIndex)]: lineLimit.limitCents,
                [lenderLineSpreadFundKey(yearIndex)]: lineLimit.spreadPts,
                [`lender_filed_day:${yearIndex}`]: persistedFiledDay,
              },
            },
          },
          code: 'OK',
          data: {
            documents: [
              ...documents,
              ...(verifiedKeys.length > 0 ? ['cash_flow_projection'] : []),
            ],
            verifiedProjection: verifiedKeys.length > 0,
            filedCount: nextApplications.length - applications.length,
            yearIndex,
            filedDay: persistedFiledDay,
            inReviewWindow,
            packageComplete: packageStatus.complete,
            missingEvidence,
            standingBand: band,
            lineLimit,
            ...(ignoredArgs.length > 0 ? { ignoredArgs } : {}),
          },
        };
      },
    },
  },
  {
    order: 21.7,
    tool: {
      name: 'record_credit_denial',
      domain: 'finance',
      action: 'record_denial',
      phase: 'M/A/E',
      description:
        'Record a caller-claimed off-sim denial as provenance only. Authoritative commercial denials are written solely by an adverse request_credit outcome and are the only ones that unlock government-direct underwriting.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const product = stringArg(input, 'product');
        if (product.length === 0) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { product, reason: 'product is required' },
          };
        }
        const applications = state.programsState?.applications ?? [];
        const key = `${UNVERIFIED_DENIAL_CLAIM_PREFIX}${product}`;
        const authoritative = commercialDenialOnRecord(applications);
        return {
          state: applications.includes(key)
            ? state
            : {
                ...state,
                programsState: {
                  applications: [...applications, key],
                  funds: state.programsState?.funds ?? {},
                },
              },
          code: 'ADVISORY_ONLY',
          data: {
            product,
            denialOnRecord: authoritative,
            authoritative: false,
            enablingTool: 'request_credit',
          },
        };
      },
    },
  },
  {
    order: 21.8,
    tool: {
      name: 'pledge_collateral',
      domain: 'finance',
      action: 'pledge',
      phase: 'M/A/E',
      description:
        'Pledge grain, equipment, livestock or owned land equity to the borrowing base; pledged collateral needs a lien release before it can be sold.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const collateralId =
          stringArg(input, 'collateralId') || stringArg(input, 'collateral_id');
        if (collateralId.length === 0) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { collateralId, reason: 'collateralId is required' },
          };
        }
        const loanId =
          stringArg(input, 'loanId') || stringArg(input, 'loan_id');
        // A pledge binds only to a loan that actually exists: an unknown id is
        // echoed as ignored rather than persisted as an unreleasable binding.
        const securedLoanId =
          loanId.length > 0 &&
          (state.finance.termLoans ?? []).some((loan) => loan.id === loanId)
            ? loanId
            : '';
        const ignoredArgs = [
          ...(input['collateralValueCents'] === undefined
            ? []
            : ['collateralValueCents']),
          ...(input['collateral_value_cents'] === undefined
            ? []
            : ['collateral_value_cents']),
          ...(loanId.length > 0 && securedLoanId.length === 0
            ? ['loanId']
            : []),
        ];
        const storedLot = state.inventory.find(
          (lot) => lot.id === collateralId,
        );
        if (storedLot !== undefined) {
          if (!isStoredGrainLot(storedLot)) {
            return {
              state,
              code: 'INELIGIBLE_COLLATERAL',
              data: {
                code: 'INELIGIBLE_COLLATERAL',
                collateralId,
                reason:
                  'only stored grain and oilseed lots are collateral-eligible',
                enablingTool: 'get_inventory',
                ignoredArgs,
              },
            };
          }
          if (
            !hasWarehouseReceipt(
              state.programsState?.applications ?? [],
              collateralId,
            )
          ) {
            return {
              state,
              code: 'INELIGIBLE_COLLATERAL',
              data: {
                code: 'INELIGIBLE_COLLATERAL',
                collateralId,
                reason: 'stored grain requires a live warehouse receipt',
                enablingTool: 'record_warehouse_receipt',
                ignoredArgs,
              },
            };
          }
          // A refusal at the collateral outlet names its own disposal code and
          // recovery tool instead of blaming a missing asset.
          const outlet = collateralOutletLotDecision(storedLot, state);
          if (!outlet.allowed) {
            return {
              state,
              code: 'INELIGIBLE_COLLATERAL',
              data: {
                code: 'INELIGIBLE_COLLATERAL',
                collateralId,
                reason: 'the lot is refused at the collateral outlet',
                disposalCode: outlet.disposal?.code ?? 'LOT_REFUSED',
                enablingTool: outlet.disposal?.enablingTool ?? 'get_inventory',
                ignoredArgs,
              },
            };
          }
        }
        const collateralValueCents = resolveCollateralValueCents(
          state,
          collateralId,
        );
        if (collateralValueCents === null) {
          return {
            state,
            code: 'UNKNOWN_COLLATERAL',
            data: {
              collateralId,
              reason:
                'collateral must resolve to a real owned parcel, machine, structure, livestock or receipted lot',
              ignoredArgs,
            },
          };
        }
        const applications = state.programsState?.applications ?? [];
        // A released lien ends the previous pledge cycle, so the asset is not
        // "already pledged" and can be re-encumbered for a fresh headroom.
        const alreadyPledged =
          isCollateralPledged(applications, collateralId) &&
          !hasLienRelease(applications, collateralId);
        const sequence = nextCreditSequence(state.programsState?.funds);
        const funds: Record<string, number> = {
          ...deriveCollateralFunds(state),
          [collateralValueKey(collateralId)]: collateralValueCents,
          credit_request_seq: sequence,
        };
        const nextApplications = recordCollateralPledge(
          applications,
          collateralId,
          securedLoanId,
          state.clock,
        );
        // Collateral that was already in the persisted borrowing base (a
        // receipted unpledged lot) moves to pledged headroom here. Reduce the
        // persisted limit by the same advance so the draw ceiling counts it
        // exactly once instead of ~160%.
        const baseBeforePledge = borrowingBaseFromState(state);
        const baseAfterPledge = borrowingBaseFromState({
          ...state,
          programsState: { applications: nextApplications, funds },
        });
        const movedFromBase = Math.max(0, baseBeforePledge - baseAfterPledge);
        const persistedLimit = lenderLineLimitCents(
          funds,
          state.clock.yearIndex,
        );
        if (persistedLimit !== null && movedFromBase > 0) {
          funds[lenderLineLimitFundKey(state.clock.yearIndex)] = Math.max(
            0,
            persistedLimit - movedFromBase,
          );
        }
        const borrowingHeadroomCents = Math.min(
          pledgedCollateralHeadroomCents(funds),
          pledgedCollateralValueCents(funds),
        );
        return {
          state: {
            ...state,
            programsState: {
              applications: nextApplications,
              funds,
            },
            notices: [
              ...state.notices,
              {
                id: uniqueNoticeId(
                  `NOTICE-PLEDGE-${state.clock.yearIndex}-${state.clock.day}-${sequence}`,
                  state.notices,
                ),
                day: state.clock.day,
                yearIndex: state.clock.yearIndex,
                phase: state.clock.phase,
                code: 'COLLATERAL_PLEDGED',
                message: `Collateral pledged: ${collateralId}${securedLoanId.length > 0 ? ` against ${securedLoanId}` : ''}`,
              },
            ],
          },
          code: 'OK',
          data: {
            collateralId,
            alreadyPledged,
            advancePct: COLLATERAL_ADVANCE_PCT,
            collateralValueCents,
            collateralValueSource: 'asset',
            borrowingHeadroomCents,
            ignoredArgs,
            appliedLoanId: securedLoanId.length > 0 ? securedLoanId : null,
          },
        };
      },
    },
  },
  {
    order: 21.9,
    tool: {
      name: 'release_lien',
      domain: 'finance',
      action: 'release_lien',
      phase: 'M/A/E',
      description:
        'Record lender consent to sell pledged collateral (lien release).',
      invoke: (state, args) => {
        const input = asRecord(args);
        const collateralId =
          stringArg(input, 'collateralId') || stringArg(input, 'collateral_id');
        if (collateralId.length === 0) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { collateralId, reason: 'collateralId is required' },
          };
        }
        const applications = state.programsState?.applications ?? [];
        if (!isCollateralPledged(applications, collateralId)) {
          return {
            state,
            code: 'NOT_PLEDGED',
            data: {
              code: 'NOT_PLEDGED',
              collateralId,
              released: false,
              reason: 'the collateral has no recorded pledge to release',
              enablingTool: 'pledge_collateral',
            },
          };
        }
        const sequence = nextCreditSequence(state.programsState?.funds);
        const securedLoanId = collateralSecuredLoanId(
          applications,
          collateralId,
        );
        const securedLoan =
          securedLoanId === null
            ? undefined
            : (state.finance.termLoans ?? []).find(
                (loan) => loan.id === securedLoanId,
              );
        if (securedLoan !== undefined && securedLoan.balanceCents > 0) {
          return {
            state,
            code: 'PAYOFF_REQUIRED',
            data: {
              collateralId,
              loanId: securedLoan.id,
              balanceCents: securedLoan.balanceCents,
              reason: 'the secured loan still carries a balance',
              enablingTool: 'pay_off_lien',
            },
          };
        }
        if (!hasLienPayoff(applications, collateralId)) {
          return {
            state,
            code: 'PAYOFF_REQUIRED',
            data: {
              collateralId,
              reason: 'the secured debt must be paid off before lien release',
              enablingTool: 'pay_off_lien',
            },
          };
        }
        if (hasLienRelease(applications, collateralId)) {
          return {
            state,
            code: 'OK',
            data: {
              collateralId,
              released: true,
              alreadyReleased: true,
              remainingDebtCents: state.finance.debtCents,
            },
          };
        }
        let nextApplications: string[];
        try {
          nextApplications = recordLienRelease(
            applications,
            collateralId,
            state.clock.yearIndex,
            state.clock.day,
          );
        } catch (error) {
          return {
            state,
            code: 'NOT_PLEDGED',
            data: {
              code: 'NOT_PLEDGED',
              collateralId,
              reason: errorMessage(error),
              released: hasLienRelease(applications, collateralId),
              enablingTool: 'pledge_collateral',
            },
          };
        }
        const releasedState: typeof state = {
          ...state,
          programsState: {
            applications: nextApplications,
            funds: state.programsState?.funds ?? {},
          },
        };
        const releaseFunds: Record<string, number> = {
          ...deriveCollateralFunds(releasedState),
          credit_request_seq: sequence,
        };
        delete releaseFunds[collateralPayoffPaidKey(collateralId)];
        // Mirror the pledge-side adjustment: collateral moving out of the
        // pledged pool back into the borrowing base restores the persisted
        // limit by the same advance so the draw ceiling stays single-counted.
        const returnedToBase = Math.max(
          0,
          borrowingBaseFromState(releasedState) - borrowingBaseFromState(state),
        );
        const persistedLimit = lenderLineLimitCents(
          releaseFunds,
          state.clock.yearIndex,
        );
        if (persistedLimit !== null && returnedToBase > 0) {
          releaseFunds[lenderLineLimitFundKey(state.clock.yearIndex)] =
            persistedLimit + returnedToBase;
        }
        return {
          state: {
            ...state,
            programsState: {
              applications: nextApplications,
              funds: releaseFunds,
            },
            notices: [
              ...state.notices,
              {
                id: uniqueNoticeId(
                  `NOTICE-LIEN-RELEASE-${state.clock.yearIndex}-${state.clock.day}-${sequence}`,
                  state.notices,
                ),
                day: state.clock.day,
                yearIndex: state.clock.yearIndex,
                phase: state.clock.phase,
                code: 'LIEN_RELEASED',
                message: `Lien released: ${collateralId}`,
              },
            ],
          },
          code: 'OK',
          data: {
            collateralId,
            released: true,
            remainingDebtCents: state.finance.debtCents,
          },
        };
      },
    },
  },
  {
    order: 21.92,
    tool: {
      name: 'pay_off_lien',
      domain: 'finance',
      action: 'pay_off_lien',
      phase: 'M/A/E',
      description:
        'Pay the outstanding operating-line debt in full to obtain the posted payoff artifact that authorises release_lien for pledged collateral. Pass amountCents up to the collateral advance exposure to pay down only that lien excerpt instead of the whole line.',
      inputSchema: schemaWithExtraArgs('pay_off_lien', 'finance', {
        amountCents: {
          type: 'integer',
          minimum: 1,
          description:
            'Optional partial operating-line principal for this collateral, bounded by the collateral advance exposure.',
        },
      }),
      invoke: (state, args) => {
        const input = asRecord(args);
        const collateralId =
          stringArg(input, 'collateralId') || stringArg(input, 'collateral_id');
        if (collateralId.length === 0) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { collateralId, reason: 'collateralId is required' },
          };
        }
        const applications = state.programsState?.applications ?? [];
        if (!isCollateralPledged(applications, collateralId)) {
          return {
            state,
            code: 'NOT_PLEDGED',
            data: {
              code: 'NOT_PLEDGED',
              collateralId,
              reason: 'the collateral has no recorded pledge to pay off',
              enablingTool: 'pledge_collateral',
            },
          };
        }
        if (hasLienPayoff(applications, collateralId)) {
          return {
            state,
            code: 'OK',
            data: {
              collateralId,
              payoffCents: 0,
              alreadyPaid: true,
            },
          };
        }
        const requestedAmount = numberArg(
          input,
          'amountCents',
          numberArg(input, 'amount_cents', -1),
        );
        const partialRequested =
          input['amountCents'] !== undefined ||
          input['amount_cents'] !== undefined;
        // Pay only the operating principal actually posted to the ledger.
        // Accrued interest and term loans stay outstanding so NAV and the
        // ledger cannot diverge when a lien is paid off.
        const securedLoanId = collateralSecuredLoanId(
          applications,
          collateralId,
        );
        const securedLoan =
          securedLoanId === null
            ? undefined
            : ((state.finance.termLoans ?? []).find(
                (loan) => loan.id === securedLoanId,
              ) ??
              // A refinance replaces the bound loan id, so a stale binding still
              // names the debt that now secures this pledge.
              (state.finance.termLoans ?? []).find((loan) =>
                loan.id.startsWith(`${securedLoanId}-refi-`),
              ));
        if (securedLoan !== undefined && securedLoan.balanceCents > 0) {
          // A bound pledge is released only by discharging its own loan, not by
          // paying the operating line: one payoff must not unlock every pledge.
          if (partialRequested) {
            return {
              state,
              code: 'VALIDATION_ERROR',
              data: {
                collateralId,
                loanId: securedLoan.id,
                reason:
                  'a pledge bound to a term loan is released only by repaying that loan; amountCents applies to operating-line pledges only',
                enablingTool: 'repay_term_loan',
              },
            };
          }
          if (state.finance.cashCents < securedLoan.balanceCents) {
            return {
              state,
              code: 'INSUFFICIENT_FUNDS',
              data: {
                code: 'INSUFFICIENT_FUNDS',
                collateralId,
                loanId: securedLoan.id,
                reason: 'cash is below the secured loan balance',
                requiredCents: securedLoan.balanceCents,
                shortfallCents:
                  securedLoan.balanceCents - state.finance.cashCents,
                enablingTool: 'repay_term_loan',
              },
            };
          }
          try {
            const repaid = repayTermLoan(state, securedLoan.id);
            const nextApplications = recordLienPayoff(
              // A stale binding resolved through a refinance chain is rebound
              // to the loan that was actually discharged.
              securedLoanId === null
                ? (repaid.state.programsState?.applications ?? applications)
                : rebindCollateralSecuredLoan(
                    repaid.state.programsState?.applications ?? applications,
                    securedLoanId,
                    securedLoan.id,
                  ),
              collateralId,
            );
            return {
              state: {
                ...repaid.state,
                programsState: {
                  applications: nextApplications,
                  funds: repaid.state.programsState?.funds ?? {},
                },
              },
              code: 'OK',
              data: {
                collateralId,
                loanId: securedLoan.id,
                payoffCents: repaid.paidCents,
                remainingDebtCents: repaid.state.finance.debtCents,
                enablingTool: 'release_lien',
              },
            };
          } catch (error) {
            return {
              state,
              code: 'INVALID_AMOUNT',
              data: {
                collateralId,
                loanId: securedLoan.id,
                message: errorMessage(error),
              },
            };
          }
        }
        if (
          securedLoanId !== null &&
          securedLoan === undefined &&
          typeof state.programsState?.funds?.[
            termLoanRepaidKey(securedLoanId)
          ] !== 'number'
        ) {
          return {
            state,
            code: 'PAYOFF_REQUIRED',
            data: {
              collateralId,
              loanId: securedLoanId,
              reason: 'the bound loan is not on the farm; repay it first',
              enablingTool: 'repay_term_loan',
            },
          };
        }
        const operatingBalanceCents = accountBalanceCents(
          state.ledger,
          'operating_loan',
        );
        const collateralValueCents =
          resolveCollateralValueCents(state, collateralId) ?? 0;
        const releaseExposureCents = Math.round(
          (collateralValueCents * COLLATERAL_ADVANCE_PCT) / 100,
        );
        let payoffCents = operatingBalanceCents;
        let paidToDateCents = 0;
        let releaseReady = true;
        if (partialRequested) {
          if (!Number.isSafeInteger(requestedAmount) || requestedAmount <= 0) {
            return {
              state,
              code: 'INVALID_AMOUNT',
              data: {
                code: 'INVALID_AMOUNT',
                collateralId,
                amountCents: requestedAmount,
                reason: 'amountCents must be a positive integer',
              },
            };
          }
          if (releaseExposureCents <= 0) {
            return {
              state,
              code: 'INVALID_AMOUNT',
              data: {
                code: 'INVALID_AMOUNT',
                collateralId,
                reason: 'the collateral carries no lien exposure to release',
              },
            };
          }
          if (requestedAmount > releaseExposureCents) {
            return {
              state,
              code: 'INVALID_AMOUNT',
              data: {
                code: 'INVALID_AMOUNT',
                collateralId,
                amountCents: requestedAmount,
                maxReleaseCents: releaseExposureCents,
                reason:
                  'a partial lien payoff may not exceed the collateral advance exposure',
                enablingTool: 'pay_off_lien',
              },
            };
          }
          const priorPaid =
            state.programsState?.funds?.[
              collateralPayoffPaidKey(collateralId)
            ] ?? 0;
          payoffCents = Math.min(requestedAmount, operatingBalanceCents);
          paidToDateCents = Math.max(0, priorPaid) + payoffCents;
          releaseReady = paidToDateCents >= releaseExposureCents;
        }
        const remainingDebtCents = Math.max(
          0,
          state.finance.debtCents - payoffCents,
        );
        const payoffApplications = releaseReady
          ? recordLienPayoff(applications, collateralId)
          : [...applications];
        const payoffFunds: Record<string, number> = {
          ...(state.programsState?.funds ?? {}),
          ...(partialRequested
            ? { [collateralPayoffPaidKey(collateralId)]: paidToDateCents }
            : {}),
        };
        if (!(payoffCents > 0)) {
          return {
            state: {
              ...state,
              programsState: {
                applications: payoffApplications,
                funds: payoffFunds,
              },
            },
            code: 'OK',
            data: {
              collateralId,
              payoffCents: 0,
              alreadyPaid: true,
              ...(releaseReady
                ? { enablingTool: 'release_lien' }
                : {
                    payoffReady: false,
                    requiredCents: releaseExposureCents,
                    paidCents: paidToDateCents,
                    enablingTool: 'pay_off_lien',
                  }),
              remainingDebtCents,
            },
          };
        }
        if (state.finance.cashCents < payoffCents) {
          return {
            state,
            code: 'INSUFFICIENT_FUNDS',
            data: {
              code: 'INSUFFICIENT_FUNDS',
              collateralId,
              reason: 'cash is below the operating-line payoff amount',
              requiredCents: payoffCents,
              shortfallCents: Math.max(
                0,
                payoffCents - state.finance.cashCents,
              ),
              // An operating-line draw raises the payoff by the same amount it
              // adds to cash, so the hint names a non-debt cash source instead.
              enablingTool: 'sell_spot',
              reasonDetail:
                'operating-line borrowing cannot close this gap: it raises the operating principal by the amount borrowed',
            },
          };
        }
        const ledger = postLedgerEntry(
          state.ledger,
          state.clock,
          `Collateral payoff ${collateralId}`,
          [
            {
              accountId: 'operating_loan',
              direction: 'debit',
              amountCents: payoffCents,
            },
            {
              accountId: 'cash',
              direction: 'credit',
              amountCents: payoffCents,
            },
          ],
        );
        const reconciled = syncDebt(state, remainingDebtCents);
        return {
          state: {
            ...reconciled,
            ledger,
            finance: {
              ...reconciled.finance,
              cashCents: accountBalanceCents(ledger, 'cash'),
            },
            programsState: {
              applications: payoffApplications,
              funds: payoffFunds,
            },
          },
          code: 'OK',
          data: {
            collateralId,
            payoffCents,
            remainingDebtCents,
            ...(partialRequested
              ? {
                  partial: true,
                  requiredCents: releaseExposureCents,
                  paidCents: paidToDateCents,
                  payoffReady: releaseReady,
                }
              : {}),
            ...(releaseReady
              ? { enablingTool: 'release_lien' }
              : { enablingTool: 'pay_off_lien' }),
          },
        };
      },
    },
  },
  {
    order: 21.95,
    tool: {
      name: 'record_returned_payment',
      domain: 'finance',
      action: 'returned_payment',
      phase: 'M/A/E',
      description:
        'Record a returned (bounced) payment: posts the provisional fee, downgrades the credit rating, and places a supplier hold that blocks new supplier credit until cleared.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const supplierId =
          stringArg(input, 'supplierId') || stringArg(input, 'supplier_id');
        const holdKey =
          supplierId.length > 0
            ? `${SUPPLIER_HOLD_PREFIX}:${supplierId}`
            : SUPPLIER_HOLD_PREFIX;
        const returnedMarker = `returned_payment:${state.clock.yearIndex}:${supplierId.length > 0 ? supplierId : 'all'}`;
        if (
          (state.programsState?.applications ?? []).includes(returnedMarker)
        ) {
          return {
            state,
            code: 'ALREADY_SETTLED',
            data: {
              feeCents: 0,
              replayed: true,
              supplierHold: holdKey,
            },
          };
        }
        const failureEvidence = returnedPaymentFailureEvidence(state);
        if (failureEvidence === null) {
          return {
            state,
            code: 'PRECONDITION_FAILED',
            data: {
              code: 'NO_RETURNED_PAYMENT_DUE',
              reason:
                'a returned payment requires an overdue payable, loan default, or failed payment on record',
              enablingTool: 'get_upcoming_obligations',
            },
          };
        }
        const feeCents = RETURNED_PAYMENT_FEE_CENTS;
        const ledger = postLedgerEntry(
          state.ledger,
          state.clock,
          'Returned payment fee',
          [
            {
              accountId: 'fines',
              direction: 'debit',
              amountCents: feeCents,
            },
            { accountId: 'cash', direction: 'credit', amountCents: feeCents },
          ],
        );
        const applications = state.programsState?.applications ?? [];
        const priorRating = creditRatingFromApplications(applications);
        const nextRating = applyReturnedPaymentEvent(priorRating);
        const reinstatementKey = `${SUPPLIER_REINSTATEMENT_PREFIX}${supplierId.length > 0 ? supplierId : 'all'}`;
        const nextApplications = [
          ...applications.filter(
            (entry) =>
              !entry.startsWith(CREDIT_RATING_PREFIX) &&
              entry !== reinstatementKey,
          ),
          `${CREDIT_RATING_PREFIX}${nextRating}`,
          returnedMarker,
          `returned_payment_verified:${failureEvidence}`,
          ...(applications.includes(holdKey) ? [] : [holdKey]),
        ];
        return {
          state: {
            ...state,
            ledger,
            finance: {
              ...state.finance,
              cashCents: accountBalanceCents(ledger, 'cash'),
            },
            programsState: {
              applications: nextApplications,
              funds: state.programsState?.funds ?? {},
            },
            notices: [
              ...state.notices,
              {
                id: uniqueNoticeId(
                  `NOTICE-RETURNED-PAYMENT-${state.clock.yearIndex}-${state.clock.day}`,
                  state.notices,
                ),
                day: state.clock.day,
                yearIndex: state.clock.yearIndex,
                phase: state.clock.phase,
                code: 'RETURNED_PAYMENT',
                message: `Payment returned; fee ${feeCents}c, rating ${priorRating}->${nextRating}, supplier hold ${holdKey}`,
              },
            ],
          },
          code: 'OK',
          data: {
            feeCents,
            priorRating,
            rating: nextRating,
            supplierHold: holdKey,
            verified: true,
            evidenceId: failureEvidence,
          },
        };
      },
    },
  },
  {
    order: 21.96,
    tool: {
      name: 'clear_supplier_hold',
      domain: 'finance',
      action: 'clear_hold',
      phase: 'M/A/E',
      description:
        'Clear a supplier hold placed after a returned payment. Requires a paid reinstatement (reinstate:true posts the published fee) or an existing reinstatement marker; omitting supplierId requires all:true.',
      inputSchema: schemaWithExtraArgs('clear_supplier_hold', 'finance', {
        all: { type: 'boolean' },
        reinstate: { type: 'boolean' },
      }),
      invoke: (state, args) => {
        const input = asRecord(args);
        const supplierId =
          stringArg(input, 'supplierId') || stringArg(input, 'supplier_id');
        const applications = state.programsState?.applications ?? [];
        const holdKey =
          supplierId.length > 0
            ? `${SUPPLIER_HOLD_PREFIX}:${supplierId}`
            : SUPPLIER_HOLD_PREFIX;
        const clearingAll = supplierId.length === 0;
        if (clearingAll && input['all'] !== true) {
          return {
            state,
            code: 'PRECONDITION_FAILED',
            data: {
              reason: 'EXPLICIT_ALL_REQUIRED',
              supplierHold: holdKey,
              enablingTool: 'clear_supplier_hold',
            },
          };
        }
        const withoutHolds = applications.filter((entry) =>
          clearingAll
            ? !(
                entry === SUPPLIER_HOLD_PREFIX ||
                entry.startsWith(`${SUPPLIER_HOLD_PREFIX}:`)
              )
            : entry !== holdKey && entry !== SUPPLIER_HOLD_PREFIX,
        );
        const cleared = applications.length - withoutHolds.length;
        if (cleared === 0) {
          return {
            state,
            code: 'NO_HOLD',
            data: {
              code: 'NO_HOLD',
              supplierHold: holdKey,
              cleared: 0,
              reason: 'no supplier hold is recorded for this supplier',
              enablingTool: 'get_credit_status',
            },
          };
        }
        const reinstatementId = supplierId.length > 0 ? supplierId : undefined;
        let reinstated = hasSupplierReinstatement(
          applications,
          reinstatementId,
        );
        let nextState = state;
        let reinstatementFeeCents = 0;
        if (!reinstated && input['reinstate'] === true) {
          reinstatementFeeCents = SUPPLIER_REINSTATEMENT_FEE_CENTS;
          if (state.finance.cashCents < reinstatementFeeCents) {
            return {
              state,
              code: 'INSUFFICIENT_FUNDS',
              data: {
                code: 'INSUFFICIENT_FUNDS',
                reason: 'reinstatement fee exceeds cash on hand',
                requiredCents: reinstatementFeeCents,
                shortfallCents: Math.max(
                  0,
                  reinstatementFeeCents - state.finance.cashCents,
                ),
                enablingTool: 'borrow_operating_line',
              },
            };
          }
          const reinstatementLedger = postLedgerEntry(
            state.ledger,
            state.clock,
            `Supplier reinstatement ${holdKey}`,
            [
              {
                accountId: 'professional_fees',
                direction: 'debit',
                amountCents: reinstatementFeeCents,
              },
              {
                accountId: 'cash',
                direction: 'credit',
                amountCents: reinstatementFeeCents,
              },
            ],
          );
          nextState = {
            ...state,
            ledger: reinstatementLedger,
            finance: {
              ...state.finance,
              cashCents: accountBalanceCents(reinstatementLedger, 'cash'),
            },
          };
          reinstated = true;
        }
        if (!reinstated) {
          return {
            state,
            code: 'REINSTATEMENT_REQUIRED',
            data: {
              supplierHold: holdKey,
              reason:
                'a paid supplier reinstatement is required before the hold can be cleared',
              reinstatementFeeCents: SUPPLIER_REINSTATEMENT_FEE_CENTS,
              enablingTool: 'clear_supplier_hold',
            },
          };
        }
        return {
          state: {
            ...nextState,
            programsState: {
              applications: recordSupplierReinstatement(
                withoutHolds,
                reinstatementId,
              ),
              funds: nextState.programsState?.funds ?? {},
            },
            notices: [
              ...nextState.notices,
              {
                id: uniqueNoticeId(
                  `NOTICE-HOLD-CLEARED-${state.clock.yearIndex}-${state.clock.day}`,
                  nextState.notices,
                ),
                day: state.clock.day,
                yearIndex: state.clock.yearIndex,
                phase: state.clock.phase,
                code: 'SUPPLIER_HOLD_RELEASED',
                message: `Supplier hold cleared: ${clearingAll ? 'all holds' : holdKey}`,
              },
            ],
          },
          code: 'OK',
          data: { supplierHold: holdKey, cleared, reinstatementFeeCents },
        };
      },
    },
  },
  {
    order: 21.93,
    tool: {
      name: 'record_warehouse_receipt',
      domain: 'finance',
      action: 'record_warehouse_receipt',
      phase: 'M/A/E',
      description:
        'File a live warehouse receipt for a stored grain lot so the lot becomes eligible collateral and can be pledged against the borrowing base.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const lotId = stringArg(input, 'lotId') || stringArg(input, 'lot_id');
        if (lotId.length === 0) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { lotId, reason: 'lotId is required' },
          };
        }
        const lot = state.inventory.find((candidate) => candidate.id === lotId);
        if (lot === undefined) {
          return { state, code: 'UNKNOWN_LOT', data: { lotId } };
        }
        if (!(lot.quantity > 0)) {
          return {
            state,
            code: 'INELIGIBLE_COLLATERAL',
            data: {
              code: 'INELIGIBLE_COLLATERAL',
              lotId,
              reason: 'the lot has no stored grain quantity to receipt',
              enablingTool: 'get_inventory',
            },
          };
        }
        if (!isStoredGrainLot(lot)) {
          return {
            state,
            code: 'INELIGIBLE_COLLATERAL',
            data: {
              code: 'INELIGIBLE_COLLATERAL',
              lotId,
              productId: lot.productId,
              reason:
                'warehouse receipts cover stored grain and oilseed lots only',
              enablingTool: 'get_inventory',
            },
          };
        }
        if ((lot.storageStructureId ?? '').trim().length === 0) {
          return {
            state,
            code: 'INELIGIBLE_COLLATERAL',
            data: {
              code: 'INELIGIBLE_COLLATERAL',
              lotId,
              reason:
                'stored grain must sit in a storage structure before a receipt is filed',
              enablingTool: 'store_grain',
            },
          };
        }
        let next = state;
        try {
          next = recordWarehouseReceipt(state, lotId);
        } catch (error) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { message: errorMessage(error) },
          };
        }
        return {
          state: next,
          code: 'OK',
          data: {
            lotId,
            receiptKey: warehouseReceiptKey(lotId),
            valueCents: lot.valueCents,
            alreadyFiled: next === state,
            enablingTool: 'pledge_collateral',
          },
        };
      },
    },
  },
  {
    order: 21.95,
    tool: {
      name: 'record_collateral_pledge',
      domain: 'finance',
      action: 'pledge',
      phase: 'M/A/E',
      description:
        'Alias of pledge_collateral: records a collateral pledge and its borrowing-base headroom using the same state-derived handler.',
      invoke: creditAliasInvoke('pledge_collateral'),
    },
  },
  {
    order: 21.97,
    tool: {
      name: 'record_lien_release',
      domain: 'finance',
      action: 'release_lien',
      phase: 'M/A/E',
      description:
        'Alias of release_lien: records lender consent to sell pledged collateral using the same payoff-gated handler.',
      invoke: creditAliasInvoke('release_lien'),
    },
  },
];
