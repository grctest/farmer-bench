/** Defines agent tools for credit products, collateral pledges, and supplier holds. */
import { errorMessage } from '../../core/errors.ts';
import { uniqueNoticeId } from '../../core/ids.ts';

import {
  CALIBRATED_LENDERS,
  commercialDenialReason,
  fsaFallbackProduct,
} from '../../engine/calibrated-finance.ts';
import { COMPLIANCE_FILED_PREFIX } from '../../engine/compliance.ts';
import {
  applyReturnedPaymentEvent,
  COLLATERAL_ADVANCE_PCT,
  COMMERCIAL_CREDIT_MAX_CENTS,
  COMMERCIAL_DENIAL_PREFIX,
  CREDIT_DISBURSEMENT_KIND,
  CREDIT_RATING_PREFIX,
  type CreditProduct,
  collateralValueKey,
  commercialDenialOnRecord,
  creditAbsoluteDay,
  creditDecision,
  creditDisbursementRateKey,
  creditProcessingLagDays,
  creditProductCapCents,
  creditRateBps,
  creditRatingFromApplications,
  creditYearAndDay,
  DEFAULT_PRIME_PCT,
  pledgedCollateralHeadroomCents,
  pledgedCollateralValueCents,
  STORAGE_FACILITY_DOWN_PAYMENT_PCT,
  SUPPLIER_HOLD_PREFIX,
  supplierHoldOnRecord,
  UNVERIFIED_DENIAL_CLAIM_PREFIX,
} from '../../engine/credit.ts';
import { accountBalanceCents, postLedgerEntry } from '../../engine/ledger.ts';
import {
  borrowingBaseFromState,
  deriveCollateralFunds,
  guaranteePricingCents,
  hasLienPayoff,
  hasLienRelease,
  isCollateralPledged,
  LENDER_FILED_DOC_PREFIX,
  LENDER_PACKAGE_DOCUMENTS,
  RETURNED_PAYMENT_FEE_CENTS,
  recordCollateralPledge,
  recordLienPayoff,
  recordLienRelease,
  recordPendingPledge,
  resolveCollateralValueCents,
} from '../../engine/lender.ts';
import { computeNav } from '../../engine/scoring.ts';
import {
  asRecord,
  numberArg,
  type OrderedToolDefinition,
  stringArg,
} from '../registry-types.ts';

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

// @lat: [[tool-catalog#Tool catalog#Money and risk]]
/** Shared finance-credit tool entries constant. */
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
        const applications = state.programsState?.applications ?? [];
        const ignoredArgs: string[] = [];
        const ratingRaw = creditRatingFromApplications(applications);
        const primePct = DEFAULT_PRIME_PCT;
        if (stringArg(input, 'rating').length > 0) ignoredArgs.push('rating');
        if (input['primePct'] !== undefined) ignoredArgs.push('primePct');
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
        ]) {
          if (input[key] !== undefined) ignoredArgs.push(key);
        }
        const cashFlowProjectionFiled = applications.some(
          (entry) =>
            entry.startsWith(
              `${COMPLIANCE_FILED_PREFIX}cash_flow_projection:`,
            ) || entry === `${LENDER_FILED_DOC_PREFIX}cash_flow_projection`,
        );
        const farmPlanFiled =
          (state.extendedSystems?.farmPlan?.plans?.length ?? 0) > 0 ||
          applications.some(
            (entry) =>
              entry.startsWith(`${COMPLIANCE_FILED_PREFIX}farm_plan:`) ||
              entry === `${LENDER_FILED_DOC_PREFIX}crop_plan`,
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
        const supplierId =
          stringArg(input, 'supplierId') || stringArg(input, 'supplier_id');
        const denialOnRecord = commercialDenialOnRecord(applications);
        const holdOnRecord = supplierHoldOnRecord(
          applications,
          supplierId.length > 0 ? supplierId : undefined,
        );
        const navCents = Math.max(0, computeNav(state).total);
        const currentLiabilitiesCents = Math.max(1, state.finance.debtCents);
        const debtToAsset =
          navCents > 0 ? state.finance.debtCents / navCents : 1;
        const workingCapitalRatio =
          state.finance.cashCents / currentLiabilitiesCents;
        const dscr = navCents > 0 ? state.finance.cashCents / navCents : 0;
        const screen = commercialDenialReason({
          workingCapitalRatio,
          debtToAsset,
          dscr,
        });
        const fallbackProduct = fsaFallbackProduct({
          workingCapitalRatio,
          debtToAsset,
          dscr,
        });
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
                  {
                    commercialDenialOnRecord: denialOnRecord,
                    commercialDenialScreen: screen,
                    cashFlowProjectionFiled,
                    farmPlanFiled,
                    downPaymentPct: STORAGE_FACILITY_DOWN_PAYMENT_PCT * 100,
                    newStorage,
                    promotionalRateOffered,
                    supplierHold: holdOnRecord,
                  },
                );
        if (!decision.approved) {
          let nextApplications = [...applications];
          if (COMMERCIAL_CREDIT_PRODUCTS.has(product) && !denialOnRecord) {
            nextApplications = [
              ...nextApplications,
              `${COMMERCIAL_DENIAL_PREFIX}${product}`,
            ];
          }
          const deniedState =
            nextApplications.length === applications.length
              ? state
              : {
                  ...state,
                  programsState: {
                    applications: nextApplications,
                    funds: state.programsState?.funds ?? {},
                  },
                };
          return {
            state: deniedState,
            code: 'CREDIT_DENIED',
            data: {
              ...decision,
              denialOnRecord:
                denialOnRecord || nextApplications.length > applications.length,
              ...(screen !== null ? { commercialScreen: screen } : {}),
              ...(fallbackProduct !== null
                ? { fsaFallbackProduct: fallbackProduct }
                : {}),
              ignoredArgs,
              borrowingBaseCents: borrowingBaseFromState(state),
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
        const approvedAmountCents = Math.min(
          amountCents + (guarantee?.guaranteedCents ?? 0),
          COMMERCIAL_CREDIT_MAX_CENTS,
        );
        const scheduledIdBase = `CRD-${state.clock.yearIndex}-${state.clock.day}-${state.scheduled.length + 1}`;
        const feeMarker = `guarantee_fee_paid:${scheduledIdBase}`;
        let feeLedger = state.ledger;
        let feePaidCents = 0;
        if (guarantee !== undefined && guarantee.feeCents > 0) {
          if (!applications.includes(feeMarker)) {
            feePaidCents = guarantee.feeCents;
            if (state.finance.cashCents < feePaidCents) {
              return {
                state,
                code: 'INSUFFICIENT_FUNDS',
                data: {
                  requiredCents: feePaidCents,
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
        const disbursement = creditYearAndDay(
          creditAbsoluteDay(state.clock.yearIndex, state.clock.day) +
            decision.lagDays,
        );
        const scheduledId = scheduledIdBase;
        const collateralId =
          stringArg(input, 'collateralId') || stringArg(input, 'collateral_id');
        let nextApplications = [
          ...applications,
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
                feePaidCents > 0
                  ? accountBalanceCents(feeLedger, 'cash')
                  : state.finance.cashCents,
            },
            programsState: {
              applications: nextApplications,
              funds: {
                ...(state.programsState?.funds ?? {}),
                [creditDisbursementRateKey(scheduledId)]: rateBps,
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
            rateBps,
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
            ...(product === 'storage_facility'
              ? {
                  requiredDownPaymentCents: Math.round(
                    amountCents * STORAGE_FACILITY_DOWN_PAYMENT_PCT,
                  ),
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
        'File the annual lender-review document package; these markers activate covenant checking at the covenant review day.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const applications = state.programsState?.applications ?? [];
        const known = new Set<string>(LENDER_PACKAGE_DOCUMENTS);
        const requested = Array.isArray(input['documents'])
          ? (input['documents'] as unknown[])
          : [];
        const documents = requested
          .filter((entry): entry is string => typeof entry === 'string')
          .filter((entry) => known.has(entry));
        if (documents.length === 0) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { reason: 'no recognized lender documents supplied' },
          };
        }
        const keys = documents.map((doc) => `${LENDER_FILED_DOC_PREFIX}${doc}`);
        const nextApplications = [
          ...applications,
          ...keys.filter((key) => !applications.includes(key)),
        ];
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
            documents,
            filedCount: nextApplications.length - applications.length,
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
        'Pledge grain, equipment or livestock collateral to the borrowing base; pledged collateral needs a lien release before it can be sold.',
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
        const ignoredArgs = [
          ...(input['collateralValueCents'] === undefined
            ? []
            : ['collateralValueCents']),
          ...(input['collateral_value_cents'] === undefined
            ? []
            : ['collateral_value_cents']),
        ];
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
                'collateral must resolve to a real machine, structure or lot',
              ignoredArgs,
            },
          };
        }
        const applications = state.programsState?.applications ?? [];
        const alreadyPledged = isCollateralPledged(applications, collateralId);
        const funds: Record<string, number> = {
          ...deriveCollateralFunds(state),
          [collateralValueKey(collateralId)]: collateralValueCents,
        };
        const borrowingHeadroomCents = Math.min(
          pledgedCollateralHeadroomCents(funds),
          pledgedCollateralValueCents(funds),
        );
        return {
          state: {
            ...state,
            programsState: {
              applications: recordCollateralPledge(applications, collateralId),
              funds,
            },
            notices: [
              ...state.notices,
              {
                id: `NOTICE-PLEDGE-${state.clock.yearIndex}-${state.clock.day}-${applications.length}`,
                day: state.clock.day,
                yearIndex: state.clock.yearIndex,
                phase: state.clock.phase,
                code: 'COLLATERAL_PLEDGED',
                message: `Collateral pledged: ${collateralId}${loanId.length > 0 ? ` against ${loanId}` : ''}`,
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
            ...(loanId.length > 0 ? { loanId } : {}),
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
            data: { collateralId, released: false },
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
        let nextApplications: string[];
        try {
          nextApplications = recordLienRelease(applications, collateralId);
        } catch (error) {
          return {
            state,
            code: 'NOT_PLEDGED',
            data: {
              collateralId,
              reason: errorMessage(error),
              released: hasLienRelease(applications, collateralId),
            },
          };
        }
        return {
          state: {
            ...state,
            programsState: {
              applications: nextApplications,
              funds: state.programsState?.funds ?? {},
            },
            notices: [
              ...state.notices,
              {
                id: `NOTICE-LIEN-RELEASE-${state.clock.yearIndex}-${state.clock.day}-${applications.length}`,
                day: state.clock.day,
                yearIndex: state.clock.yearIndex,
                phase: state.clock.phase,
                code: 'LIEN_RELEASED',
                message: `Lien released: ${collateralId}`,
              },
            ],
          },
          code: 'OK',
          data: { collateralId, released: true },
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
        'Pay the outstanding operating-line debt in full to obtain the posted payoff artifact that authorises release_lien for pledged collateral.',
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
          return { state, code: 'NOT_PLEDGED', data: { collateralId } };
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
        const payoffCents = state.finance.debtCents;
        if (!(payoffCents > 0)) {
          return {
            state: {
              ...state,
              programsState: {
                applications: recordLienPayoff(applications, collateralId),
                funds: state.programsState?.funds ?? {},
              },
            },
            code: 'OK',
            data: {
              collateralId,
              payoffCents: 0,
              alreadyPaid: true,
              enablingTool: 'release_lien',
            },
          };
        }
        if (state.finance.cashCents < payoffCents) {
          return {
            state,
            code: 'INSUFFICIENT_FUNDS',
            data: {
              collateralId,
              requiredCents: payoffCents,
              enablingTool: 'borrow_operating_line',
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
        return {
          state: {
            ...state,
            ledger,
            finance: {
              ...state.finance,
              debtCents: 0,
              cashCents: accountBalanceCents(ledger, 'cash'),
            },
            programsState: {
              applications: recordLienPayoff(applications, collateralId),
              funds: state.programsState?.funds ?? {},
            },
          },
          code: 'OK',
          data: {
            collateralId,
            payoffCents,
            enablingTool: 'release_lien',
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
        const holdKey =
          supplierId.length > 0
            ? `${SUPPLIER_HOLD_PREFIX}:${supplierId}`
            : SUPPLIER_HOLD_PREFIX;
        const nextApplications = [
          ...applications.filter(
            (entry) => !entry.startsWith(CREDIT_RATING_PREFIX),
          ),
          `${CREDIT_RATING_PREFIX}${nextRating}`,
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
        'Clear a supplier hold placed after a returned payment, restoring supplier-credit eligibility.',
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
        const nextApplications = applications.filter((entry) =>
          clearingAll
            ? !(
                entry === SUPPLIER_HOLD_PREFIX ||
                entry.startsWith(`${SUPPLIER_HOLD_PREFIX}:`)
              )
            : entry !== holdKey,
        );
        const cleared = applications.length - nextApplications.length;
        if (cleared === 0) {
          return {
            state,
            code: 'NO_HOLD',
            data: { supplierHold: holdKey, cleared: 0 },
          };
        }
        return {
          state: {
            ...state,
            programsState: {
              applications: nextApplications,
              funds: state.programsState?.funds ?? {},
            },
            notices: [
              ...state.notices,
              {
                id: uniqueNoticeId(
                  `NOTICE-HOLD-CLEARED-${state.clock.yearIndex}-${state.clock.day}`,
                  state.notices,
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
          data: { supplierHold: holdKey, cleared },
        };
      },
    },
  },
];
