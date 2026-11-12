/** Specialty-contract settlement market tools (split from markets.ts). */
import { accountBalanceCents, postLedgerEntry } from '../../engine/ledger.ts';
import {
  cleanoutComplete,
  contaminationDowngrade,
  contractSettlementCents,
  identityPreservedSettlementCents,
  maltingBarleySettlementCents,
  maltingContractClaimStatus,
  offTypeToleranceMet,
  plantingBlocked,
} from '../../engine/specialty-contracts.ts';
import type { FarmState } from '../../engine/state/types.ts';
import {
  asRecord,
  numberArg,
  type OrderedToolDefinition,
  stringArg,
} from '../registry-types.ts';

/** Shared specialty market tool entries constant used across markets specialty calculations. */
export const specialtyMarketToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 33,
    tool: {
      name: 'settle_specialty_contract',
      domain: 'markets',
      action: 'settle_specialty',
      phase: 'M/A/E',
      description: 'Settle a specialty contract.',
      invoke: (state, args) => {
        const input = asRecord(args);
        // Licence block enforced at the owned seed-order/contract tool:
        // saved patented-trait seed refuses contract settlement here.
        // (The planting work-order activation-side check belongs to the
        // planting activation file — Track C follow-up.)
        if (
          plantingBlocked(
            input.usedSavedTraitSeed === true || input.savedTraitSeed === true,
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
        const quantity = numberArg(input, 'quantity', 0);
        const price = numberArg(input, 'priceCentsPerUnit', 0);
        const amount = contractSettlementCents(
          quantity,
          price,
          numberArg(input, 'discountCents', 0),
        );
        const grade = contaminationDowngrade(
          stringArg(input, 'grade') || 'grade_1',
          input.contaminated === true,
        );
        const ipSettlementCents = identityPreservedSettlementCents({
          quantityBu: quantity,
          commodityPriceCentsPerBu: price,
          ipPremiumCentsPerBu: numberArg(input, 'ipPremiumCentsPerBu', 0),
          passedSpec: input.passedSpec === true,
        });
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
          typeof input.contractKind === 'string'
            ? (input.contractKind as string)
            : typeof input.crop === 'string'
              ? (input.crop as string)
              : undefined;
        const wantsMalting =
          contractKind === 'malting_barley' ||
          contractKind === 'barley' ||
          input.malting === true;
        const contractLabel =
          typeof contractKind === 'string' && contractKind.length > 0
            ? contractKind
            : 'specialty';
        if (wantsMalting) {
          const claim = maltingContractClaimStatus({
            ...(typeof input.proteinPct === 'number'
              ? { proteinPct: input.proteinPct as number }
              : {}),
            ...(typeof input.moisturePct === 'number'
              ? { moisturePct: input.moisturePct as number }
              : {}),
            ...(typeof input.germinationPct === 'number'
              ? { germinationPct: input.germinationPct as number }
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
          const feedPrice =
            typeof input.feedPriceCentsPerBu === 'number' &&
            Number.isFinite(input.feedPriceCentsPerBu)
              ? (input.feedPriceCentsPerBu as number)
              : price;
          const maltingSettlementCents = maltingBarleySettlementCents({
            quantity,
            contractPriceCents:
              typeof input.maltingPriceCentsPerBu === 'number' &&
              Number.isFinite(input.maltingPriceCentsPerBu)
                ? (input.maltingPriceCentsPerBu as number)
                : price,
            feedPriceCents: feedPrice,
            discountCents: numberArg(input, 'discountCents', 0),
            specsMet: claim.specsMet === true,
          });
          return postSpecialtySettlement(
            state,
            input,
            contractLabel,
            maltingSettlementCents,
            {
              settlementCents: amount,
              grade: claim.specsMet === true ? 'malting' : 'feed',
              maltingSettlementCents,
              maltingSpecsMet: claim.specsMet,
              ipSettlementCents,
              cleanoutMet,
              offTypeMet,
            },
          );
        }
        return postSpecialtySettlement(state, input, contractLabel, amount, {
          settlementCents: amount,
          grade,
          ipSettlementCents,
          cleanoutMet,
          offTypeMet,
        });
      },
    },
  },
];

/**
 * Posts the specialty settlement as a cash/crop_sales ledger memo and
 * consumes one processor delivery slot when buyer + deliverySlot are given
 * (slot counts live in marketSalePaths.directSales under slot:buyer:slot).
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
    typeof input.buyer === 'string' && input.buyer.length > 0
      ? input.buyer
      : null;
  const slot =
    typeof input.deliverySlot === 'string' && input.deliverySlot.length > 0
      ? input.deliverySlot
      : null;
  let slotConsumed: { readonly buyer: string; readonly slot: string } | null =
    null;
  if (buyer !== null && slot !== null) {
    const prior = next.extendedSystems?.marketSalePaths;
    const key = `slot:${buyer}:${slot}`;
    next = {
      ...next,
      extendedSystems: {
        ...next.extendedSystems,
        marketSalePaths: {
          contracts: prior?.contracts ?? 0,
          ...prior,
          directSales: {
            ...(prior?.directSales ?? {}),
            [key]: (prior?.directSales?.[key] ?? 0) + 1,
          },
        },
      },
    };
    slotConsumed = { buyer, slot };
  }
  return {
    state: next,
    code: 'OK',
    data: {
      ...data,
      payableCents: payable,
      ...(slotConsumed === null ? {} : { slotConsumed }),
    },
  };
}
