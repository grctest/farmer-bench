/** Specialty-contract settlement market tools (split from markets.ts). */
import { accountBalanceCents, postLedgerEntry } from '../../engine/ledger.ts';
import {
  MALTING_FEED_DISCOUNT_CENTS_PER_BU,
  MALTING_PREMIUM_CENTS_PER_BU,
  MAX_IP_PREMIUM_CENTS_PER_BU,
  settledLotPriceCents,
} from '../../engine/market-sale-paths.ts';
import {
  createMarketState,
  marketCrop,
  marketPrice,
} from '../../engine/markets.ts';
import {
  cleanoutComplete,
  contaminationDowngrade,
  contractSettlementCents,
  identityPreservedSettlementCents,
  maltingBarleySettlementCents,
  maltingContractClaimStatus,
  offTypeToleranceMet,
  plantingBlocked,
  SPECIALTY_PROGRAMME_TERMS,
  specialtyProgrammeTerms,
} from '../../engine/specialty-contracts.ts';
import type { FarmState } from '../../engine/state/types.ts';
import { consumeInventoryQuantity } from '../../engine/storage-logistics.ts';
import {
  asRecord,
  numberArg,
  type OrderedToolDefinition,
  stringArg,
  stringArgAny,
} from '../registry-types.ts';

// @lat: [[tool-catalog#Tool catalog#Markets and logistics]]
/** Shared specialty market tool entries constant used across markets specialty calculations. */
export const specialtyMarketToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 32,
    tool: {
      name: 'get_specialty_terms',
      domain: 'markets',
      action: 'get_specialty_terms',
      phase: '*',
      description:
        'Read the full contract-doc text (paperwork, premium, obligations, traps) for a premium programme, or all programmes when no id is given.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const programmeId =
          typeof input['programmeId'] === 'string' &&
          input['programmeId'].length > 0
            ? input['programmeId']
            : typeof input['programme'] === 'string' &&
                input['programme'].length > 0
              ? (input['programme'] as string)
              : null;
        if (programmeId === null) {
          return {
            state,
            code: 'OK',
            data: {
              programmes: SPECIALTY_PROGRAMME_TERMS.map(
                (entry) => entry.programmeId,
              ),
            },
          };
        }
        try {
          return {
            state,
            code: 'OK',
            data: { ...specialtyProgrammeTerms(programmeId) },
          };
        } catch {
          return {
            state,
            code: 'UNKNOWN_PROGRAMME',
            data: { programmeId },
          };
        }
      },
    },
  },
  {
    order: 33,
    tool: {
      name: 'settle_specialty_contract',
      domain: 'markets',
      action: 'settle_specialty',
      phase: 'M/A/E',
      description:
        'Settle a specialty contract against a real inventory lot (lotId required; quantity capped at the lot and decremented). Prices mark to the engine market; caller price marks are accepted but ignored (see ignoredArgs).',
      invoke: (state, args) => {
        const input = asRecord(args);
        // Licence block enforced at the owned seed-order/contract tool:
        // saved patented-trait seed refuses contract settlement here.
        // (The planting work-order activation-side check belongs to the
        // planting activation file — Track C follow-up.)
        if (
          plantingBlocked(
            input['usedSavedTraitSeed'] === true ||
              input['savedTraitSeed'] === true,
          )
        ) {
          return {
            state,
            code: 'PLANTING_BLOCKED',
            data: {
              reason:
                'saved patented-trait seed is licence-blocked; settlement refused',
              settlementCents: 0,
            },
          };
        }
        // Processor slot reservation: records priority intent without cash.
        // The settle below consumes one reservation when present; walk-ins
        // settle with a walkIn flag. Slot caps are catalog-driven (Lane A).
        if (input['reserveSlot'] === true) {
          const reserveBuyer =
            typeof input['buyer'] === 'string' && input['buyer'].length > 0
              ? input['buyer']
              : null;
          const reserveSlot =
            typeof input['deliverySlot'] === 'string' &&
            input['deliverySlot'].length > 0
              ? input['deliverySlot']
              : null;
          if (reserveBuyer === null || reserveSlot === null) {
            return {
              state,
              code: 'VALIDATION_ERROR',
              data: {
                reason: 'slot reservation requires buyer and deliverySlot',
              },
            };
          }
          return reserveProcessorSlot(state, reserveBuyer, reserveSlot);
        }
        // Settlement consumes a real inventory lot: uncapped caller quantities
        // mint cash from nothing. The base price is the engine market price
        // for the lot's crop; caller price marks are accepted for
        // compatibility but never used (no counterparty/OTC path exists —
        // any future off-market settlement needs a contract record and a
        // published band).
        const lotId = stringArgAny(input, 'lotId', 'lot_id') || undefined;
        if (lotId === undefined) {
          return {
            state,
            code: 'UNKNOWN_LOT',
            data: {
              reason: 'specialty settlement requires a lotId',
            },
          };
        }
        const lot = state.inventory.find((candidate) => candidate.id === lotId);
        if (lot === undefined) {
          return { state, code: 'UNKNOWN_LOT', data: { lotId } };
        }
        const requested = numberArg(input, 'quantity', 0);
        if (!Number.isFinite(requested) || requested <= 0) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { reason: 'quantity must be finite and positive' },
          };
        }
        const quantity = Math.min(requested, lot.quantity);
        if (!(quantity > 0)) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { reason: 'lot is empty', lotId },
          };
        }
        const market = state.market ?? createMarketState();
        const marketPriceCents =
          marketPrice(market, marketCrop(lot.productId)) ?? 0;
        if (!(marketPriceCents > 0)) {
          return {
            state,
            code: 'INVALID_SALE',
            data: { lotId, reason: 'no market price available' },
          };
        }
        const callerPrice = numberArg(input, 'priceCentsPerUnit', 0);
        const gradeInput = stringArg(input, 'grade') || 'grade_1';
        const grade = contaminationDowngrade(
          gradeInput,
          input['contaminated'] === true,
        );
        // The settled lot value carries the earned quality/IP premium; the
        // graded market quote is the floor and the no-value fallback. A caller
        // price mark is never used.
        const settledPricing = settledLotPriceCents({
          quantity: lot.quantity,
          ...(typeof lot.valueCents === 'number' && lot.valueCents > 0
            ? { valueCents: lot.valueCents }
            : {}),
          ...(typeof (lot as { valueCentsPerUnit?: unknown })
            .valueCentsPerUnit === 'number'
            ? {
                valueCentsPerUnit: (
                  lot as { valueCentsPerUnit?: number | null }
                ).valueCentsPerUnit,
              }
            : {}),
          ...(typeof (lot as { settledValueFactor?: unknown })
            .settledValueFactor === 'number'
            ? {
                settledValueFactor: (
                  lot as { settledValueFactor?: number | null }
                ).settledValueFactor,
              }
            : {}),
          ...(typeof (lot as { qualityIndex?: unknown }).qualityIndex ===
          'number'
            ? {
                qualityIndex: (lot as { qualityIndex?: number | null })
                  .qualityIndex,
              }
            : {}),
          basePriceCentsPerUnit: marketPriceCents,
          grade: lot.grade ?? gradeInput,
          marketPriceCentsPerUnit: marketPriceCents,
        });
        const price = settledPricing.priceCentsPerUnit;
        const ignoredArgs: string[] = [
          ...(callerPrice > 0 ? ['priceCentsPerUnit'] : []),
        ];
        const amount = contractSettlementCents(
          quantity,
          price,
          numberArg(input, 'discountCents', 0),
        );
        // Caller IP premiums are bounded by the engine so they cannot mint
        // cash; the settled lot value is the state-derived source of the premium.
        const callerIpPremium = numberArg(input, 'ipPremiumCentsPerBu', 0);
        const ipPremiumCentsPerBu = Math.max(
          0,
          Math.min(
            Number.isFinite(callerIpPremium) ? callerIpPremium : 0,
            MAX_IP_PREMIUM_CENTS_PER_BU,
          ),
        );
        if (callerIpPremium > MAX_IP_PREMIUM_CENTS_PER_BU) {
          ignoredArgs.push('ipPremiumCentsPerBu');
        }
        const ipSettlementCents = identityPreservedSettlementCents({
          quantityBu: quantity,
          commodityPriceCentsPerBu: price,
          ipPremiumCentsPerBu,
          passedSpec: input['passedSpec'] === true,
        });
        // The premium-bearing IP settlement is what actually posts to cash,
        // not the flat commodity amount that was previously only reported.
        const ipPayableCents = Math.max(amount, ipSettlementCents);
        const cleanoutMet = cleanoutComplete(
          numberArg(input, 'cleanoutHoursLogged', 0),
          numberArg(input, 'cleanoutHoursRequired', 0),
        );
        const offTypeMet = offTypeToleranceMet(
          numberArg(input, 'offTypePct', 0),
        );
        // Malting-barley contract wiring: the published 9-12.5% protein band,
        // moisture and germination decide premium vs feed fallback; a claim
        // without spec is rejected instead of paid as malting.
        const contractKind =
          typeof input['contractKind'] === 'string'
            ? (input['contractKind'] as string)
            : typeof input['crop'] === 'string'
              ? (input['crop'] as string)
              : undefined;
        const wantsMalting =
          contractKind === 'malting_barley' ||
          contractKind === 'barley' ||
          input['malting'] === true;
        const contractLabel =
          typeof contractKind === 'string' && contractKind.length > 0
            ? contractKind
            : 'specialty';
        if (wantsMalting) {
          const claim = maltingContractClaimStatus({
            ...(typeof input['proteinPct'] === 'number'
              ? { proteinPct: input['proteinPct'] as number }
              : {}),
            ...(typeof input['moisturePct'] === 'number'
              ? { moisturePct: input['moisturePct'] as number }
              : {}),
            ...(typeof input['germinationPct'] === 'number'
              ? { germinationPct: input['germinationPct'] as number }
              : {}),
          });
          if (claim.missingSpec) {
            return {
              state,
              code: 'MALTING_SPEC_REQUIRED',
              data: {
                reason: claim.reason,
                settlementCents: 0,
                grade,
                ipSettlementCents,
                cleanoutMet,
                offTypeMet,
              },
            };
          }
          // Caller price marks are ignored. The engine pays an in-spec
          // contract premium over the settled price and a lower feed price for
          // failed spec, so the two outcomes cannot settle at the same cash.
          if (
            typeof input['feedPriceCentsPerBu'] === 'number' &&
            Number.isFinite(input['feedPriceCentsPerBu']) &&
            input['feedPriceCentsPerBu'] > 0
          ) {
            ignoredArgs.push('feedPriceCentsPerBu');
          }
          if (
            typeof input['maltingPriceCentsPerBu'] === 'number' &&
            Number.isFinite(input['maltingPriceCentsPerBu']) &&
            input['maltingPriceCentsPerBu'] > 0
          ) {
            ignoredArgs.push('maltingPriceCentsPerBu');
          }
          const feedPrice = Math.max(
            1,
            price - MALTING_FEED_DISCOUNT_CENTS_PER_BU,
          );
          const contractPrice = price + MALTING_PREMIUM_CENTS_PER_BU;
          const maltingSettlementCents = maltingBarleySettlementCents({
            quantity,
            contractPriceCents: contractPrice,
            feedPriceCents: feedPrice,
            discountCents: numberArg(input, 'discountCents', 0),
            specsMet: claim.specsMet === true,
          });
          return postSpecialtySettlement(
            {
              ...state,
              inventory: consumeInventoryQuantity(
                state.inventory,
                lotId,
                quantity,
              ),
            },
            input,
            contractLabel,
            maltingSettlementCents,
            {
              settlementCents: amount,
              lotId,
              ignoredArgs,
              grade: claim.specsMet === true ? 'malting' : 'feed',
              maltingSettlementCents,
              maltingSpecsMet: claim.specsMet,
              maltingPriceCentsPerBu: contractPrice,
              feedPriceCentsPerBu: feedPrice,
              ipSettlementCents,
              cleanoutMet,
              offTypeMet,
            },
          );
        }
        return postSpecialtySettlement(
          {
            ...state,
            inventory: consumeInventoryQuantity(
              state.inventory,
              lotId,
              quantity,
            ),
          },
          input,
          contractLabel,
          ipPayableCents,
          {
            settlementCents: ipPayableCents,
            lotId,
            ignoredArgs,
            grade,
            priceCentsPerUnit: price,
            ipPremiumCentsPerBu,
            ipSettlementCents,
            cleanoutMet,
            offTypeMet,
          },
        );
      },
    },
  },
];

/**
 * Reserve keys counts the reservations consumed below; slot keys count usage.
 */
function slotReservationKey(buyer: string, slot: string): string {
  return `reserved:${buyer}:${slot}`;
}

/** Slot usage key. */
function slotUsageKey(buyer: string, slot: string): string {
  return `slot:${buyer}:${slot}`;
}

/**
 * Records a processor delivery-slot reservation (intent without cash).
 * Slot counts live in marketSalePaths.directSales under slot keys.
 */
function reserveProcessorSlot(
  state: FarmState,
  buyer: string,
  slot: string,
): {
  readonly state: FarmState;
  readonly code: string;
  readonly data: unknown;
} {
  const prior = state.extendedSystems?.marketSalePaths;
  const key = slotReservationKey(buyer, slot);
  const reservations = (prior?.directSales?.[key] ?? 0) + 1;
  return {
    state: {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        marketSalePaths: {
          contracts: prior?.contracts ?? 0,
          ...prior,
          directSales: { ...(prior?.directSales ?? {}), [key]: reservations },
        },
      },
    },
    code: 'SLOT_RESERVED',
    data: { buyer, slot, reservations },
  };
}

/**
 * Posts the specialty settlement as a cash/crop_sales ledger memo and
 * consumes one processor delivery slot when buyer + deliverySlot are given:
 * an outstanding reservation is consumed first, otherwise the settle is a
 * walk-in (slot counts live in marketSalePaths.directSales under slot keys).
 */
function postSpecialtySettlement(
  state: FarmState,
  input: Record<string, unknown>,
  label: string,
  payableCents: number,
  data: Record<string, unknown>,
): {
  readonly state: FarmState;
  readonly code: string;
  readonly data: unknown;
} {
  let next = state;
  const payable = Math.max(0, Math.round(payableCents));
  if (payable > 0) {
    const ledger = postLedgerEntry(
      next.ledger,
      next.clock,
      `Specialty settlement ${label}`,
      [
        { accountId: 'cash', direction: 'debit', amountCents: payable },
        {
          accountId: 'crop_sales',
          direction: 'credit',
          amountCents: payable,
        },
      ],
    );
    next = {
      ...next,
      ledger,
      finance: {
        ...next.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
    };
  }
  const buyer =
    typeof input['buyer'] === 'string' && input['buyer'].length > 0
      ? input['buyer']
      : null;
  const slot =
    typeof input['deliverySlot'] === 'string' &&
    input['deliverySlot'].length > 0
      ? input['deliverySlot']
      : null;
  let slotConsumed: { readonly buyer: string; readonly slot: string } | null =
    null;
  let slotWalkIn = false;
  if (buyer !== null && slot !== null) {
    const prior = next.extendedSystems?.marketSalePaths;
    const reserveKey = slotReservationKey(buyer, slot);
    const usageKey = slotUsageKey(buyer, slot);
    const outstanding = prior?.directSales?.[reserveKey] ?? 0;
    const usage = (prior?.directSales?.[usageKey] ?? 0) + 1;
    slotWalkIn = outstanding <= 0;
    next = {
      ...next,
      extendedSystems: {
        ...next.extendedSystems,
        marketSalePaths: {
          contracts: prior?.contracts ?? 0,
          ...prior,
          directSales: {
            ...(prior?.directSales ?? {}),
            [usageKey]: usage,
            ...(outstanding > 0 ? { [reserveKey]: outstanding - 1 } : {}),
          },
        },
      },
    };
    slotConsumed = { buyer, slot };
  }
  // Contract-doc text: when the settled kind names a premium programme, the
  // full terms ride the response so offers carry paperwork, not just ids.
  let programmeTerms: Record<string, unknown> | null = null;
  if (typeof input['contractKind'] === 'string') {
    try {
      programmeTerms = { ...specialtyProgrammeTerms(input['contractKind']) };
    } catch {
      programmeTerms = null;
    }
  }
  return {
    state: next,
    code: 'OK',
    data: {
      ...data,
      payableCents: payable,
      ...(slotConsumed === null
        ? {}
        : { slotConsumed, ...(slotWalkIn ? { slotWalkIn: true } : {}) }),
      ...(programmeTerms === null ? {} : { programmeTerms }),
    },
  };
}
