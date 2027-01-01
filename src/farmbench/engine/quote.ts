import type { CatalogBundle } from '../catalog/loader.ts';
import { dealerFinancingTerms } from './credit.ts';
import {
  dealerEquipmentRecommendation,
  dealerFarmNeedsFor,
  equipmentAdvicePrecisionFromNoise,
} from './equipment-advice.ts';
import { adviceQualityMultiplier, adviceSource } from './info-network.ts';
import {
  AUCTION_RELIST_COST_CENTS,
  dealerRepairQuoteCents,
  factoryOptionCapabilityMismatch,
  factoryOptionsAdjustments,
  realisticResaleValueCents,
  resolveFactoryOptions,
  USED_MACHINE_CONDITION,
  USED_MACHINE_ENGINE_HOURS,
  usedMarketFullConditionBasisCents,
} from './machinery.ts';
import type { FarmState } from './state/types.ts';

// @lat: [[engine-support#Engine support utilities#Commerce and friction]]
const IGNORED_PRICE_KEYS = [
  'priceCents',
  'price_cents',
  'price',
  'rateBps',
  'rate_bps',
  'rate',
  'newPriceCents',
  'usedPriceCents',
  'relistFeeCents',
  'repairQuoteCents',
] as const;

export interface EquipmentDealerQuoteInput {
  readonly [key: string]: unknown;
  readonly equipmentId?: string;
  readonly machineId?: string;
  readonly conditionGainApplied?: number;
  readonly express?: boolean;
  readonly seed?: string;
}

export interface EquipmentDealerFinancing {
  readonly productId: 'dealer_financing';
  readonly rating: 'A' | 'B' | 'C';
  readonly rateBps: number;
  readonly termDays: number;
  readonly lagDays: number;
}

export interface EquipmentDealerFinancingRefusal {
  readonly code: string;
  readonly productId: 'dealer_financing';
  readonly reason?: string;
}

/** Disclosed immediate NAV mark of a used dealer listing (anti-flip physics). */
export interface EquipmentUsedNavMark {
  readonly listPriceCents: number;
  readonly immediateResaleValueCents: number;
  readonly dayOneNavChangeCents: number;
  readonly dayOneLossShare: number;
  readonly condition: number;
  readonly engineHours: number;
}

/**
 * Computes the disclosed immediate NAV mark a used listing carries on day one.
 * Uses the exact valuation stack `buy_machine` stamps on the asset so the quote
 * and the status read agree with the booked resale value.
 */
export function usedEquipmentNavMark(
  _equipment: { readonly purchase_price_cents: number },
  listPriceCents: number,
  clock: { readonly yearIndex: number; readonly day: number },
): EquipmentUsedNavMark {
  const immediateResaleValueCents = realisticResaleValueCents(
    {
      machineId: 'dealer-quote',
      condition: USED_MACHINE_CONDITION,
      engineHours: USED_MACHINE_ENGINE_HOURS,
      resaleValueCents: 0,
      // One basis authority with buy_machine: the used list price already
      // reflects the minted condition/hours, so the basis is derived rather
      // than reusing the new-machine price.
      fullConditionValueCents: usedMarketFullConditionBasisCents(
        listPriceCents,
        USED_MACHINE_CONDITION,
        USED_MACHINE_ENGINE_HOURS,
        0,
      ),
      acquisitionYearIndex: clock.yearIndex,
      acquisitionDay: clock.day,
    },
    USED_MACHINE_CONDITION,
    clock,
  );
  const dayOneNavChangeCents = immediateResaleValueCents - listPriceCents;
  return {
    listPriceCents,
    immediateResaleValueCents,
    dayOneNavChangeCents,
    dayOneLossShare:
      listPriceCents > 0
        ? Math.round((-dayOneNavChangeCents / listPriceCents) * 1000) / 1000
        : 0,
    condition: USED_MACHINE_CONDITION,
    engineHours: USED_MACHINE_ENGINE_HOURS,
  };
}

export interface EquipmentDealerPurchaseQuote {
  readonly ok: boolean;
  readonly code?: string;
  readonly equipmentId?: string;
  readonly newOrUsed?: 'new' | 'used';
  readonly newPriceCents?: number;
  readonly usedPriceCents?: number | null;
  readonly unitPriceCents?: number;
  readonly optionsPriceCents?: number;
  readonly totalPriceCents?: number;
  readonly repairQuoteCents?: number;
  readonly relistFeeCents?: number;
  readonly financing: EquipmentDealerFinancing | null;
  readonly financingRefusal?: EquipmentDealerFinancingRefusal;
  readonly usedNavMark?: EquipmentUsedNavMark;
  readonly ignoredArgs: readonly string[];
}

export interface EquipmentDealerQuote extends EquipmentDealerPurchaseQuote {
  readonly recommendation?: {
    readonly equipmentId: string;
    readonly newOrUsed: 'new' | 'used';
    readonly confidence: number;
    readonly matchedCapabilities?: readonly string[];
  };
}

function quoteOptionIds(input: {
  readonly options?: unknown;
  readonly optionIds?: unknown;
  readonly option_ids?: unknown;
}): readonly string[] | undefined {
  const raw = input.options ?? input.optionIds ?? input.option_ids;
  if (raw === undefined) return [];
  if (!Array.isArray(raw) || raw.some((entry) => typeof entry !== 'string')) {
    return undefined;
  }
  return [...raw] as string[];
}

/**
 * The dealer's purchase/repair charge authority. It derives the exact price the
 * purchase posts (catalog new/used price plus factory option adjustments), the
 * dealer repair quote for a given machine, and the dealer financing terms from
 * the shared `dealerFinancingTerms` underwriting seam. Every caller-supplied
 * price-like key is ignored and echoed in `ignoredArgs`.
 */
export function equipmentDealerPurchaseQuote(
  state: FarmState,
  catalog: CatalogBundle | undefined,
  input: EquipmentDealerPurchaseQuoteInput = {},
): EquipmentDealerPurchaseQuote {
  const ignoredArgs = IGNORED_PRICE_KEYS.filter(
    (key) => input[key] !== undefined,
  );
  if (catalog === undefined) {
    return {
      ok: false,
      code: 'CATALOG_UNAVAILABLE',
      financing: null,
      ignoredArgs,
    };
  }
  const equipmentId =
    typeof input.equipmentId === 'string' ? input.equipmentId : '';
  const equipment = catalog.equipment.machines.find(
    (item) => item.id === equipmentId,
  );
  if (equipment === undefined) {
    return {
      ok: false,
      code: 'UNKNOWN_EQUIPMENT',
      equipmentId,
      financing: null,
      ignoredArgs,
    };
  }
  const used = input.used === true;
  const usedPrice = equipment.used_price_cents ?? null;
  if (used && (usedPrice === null || usedPrice === undefined)) {
    return {
      ok: false,
      code: 'USED_UNAVAILABLE',
      equipmentId,
      financing: null,
      ignoredArgs,
    };
  }
  const ids = quoteOptionIds(input);
  if (ids === undefined) {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      equipmentId,
      financing: null,
      ignoredArgs,
    };
  }
  try {
    if (
      factoryOptionCapabilityMismatch(ids, equipment.capabilities ?? []) !==
      undefined
    ) {
      return {
        ok: false,
        code: 'IMPLEMENT_INCOMPATIBLE',
        equipmentId,
        financing: null,
        ignoredArgs,
      };
    }
    resolveFactoryOptions(ids);
  } catch {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      equipmentId,
      financing: null,
      ignoredArgs,
    };
  }
  const optionsPriceCents = factoryOptionsAdjustments(ids).priceCents;
  const unitPriceCents = used
    ? (usedPrice as number)
    : equipment.purchase_price_cents;
  const totalPriceCents = unitPriceCents + optionsPriceCents;
  const terms = dealerFinancingTerms(state, totalPriceCents);
  const machine =
    input.machineId === undefined
      ? undefined
      : state.machinery.machines.find(
          (candidate) => candidate.machineId === input.machineId,
        );
  const usedNavMark = used
    ? usedEquipmentNavMark(equipment, totalPriceCents, state.clock)
    : undefined;
  return {
    ok: true,
    equipmentId: equipment.id,
    newOrUsed: used ? 'used' : 'new',
    newPriceCents: equipment.purchase_price_cents,
    usedPriceCents: usedPrice,
    unitPriceCents,
    optionsPriceCents,
    totalPriceCents,
    repairQuoteCents:
      machine === undefined
        ? 0
        : dealerRepairQuoteCents(
            machine,
            input.conditionGainApplied ?? 0,
            input.express === true,
          ),
    relistFeeCents: AUCTION_RELIST_COST_CENTS,
    financing: terms.ok
      ? {
          productId: 'dealer_financing',
          rating: terms.rating,
          rateBps: terms.rateBps,
          termDays: terms.termDays,
          lagDays: terms.lagDays,
        }
      : null,
    ...(terms.ok
      ? {}
      : {
          financingRefusal: {
            code: terms.code,
            productId: 'dealer_financing' as const,
            ...(typeof (terms.data as Record<string, unknown>)?.reason ===
            'string'
              ? {
                  reason: (terms.data as Record<string, unknown>)
                    .reason as string,
                }
              : {}),
          },
        }),
    ...(usedNavMark === undefined ? {} : { usedNavMark }),
    ignoredArgs,
  };
}

/**
 * Advice-driven dealer market context: the dealer's recommendation and the
 * indicative prices around it. Callers must not treat this as the purchase
 * charge; `equipmentDealerPurchaseQuote` is the charge authority.
 */
export function equipmentDealerQuote(
  state: FarmState,
  catalog: CatalogBundle | undefined,
  input: EquipmentDealerQuoteInput = {},
): EquipmentDealerQuote {
  const ignoredArgs = IGNORED_PRICE_KEYS.filter(
    (key) => input[key] !== undefined,
  );
  if (catalog === undefined) {
    return {
      ok: false,
      code: 'CATALOG_UNAVAILABLE',
      financing: null,
      ignoredArgs,
    };
  }
  const source = adviceSource('equipment_dealer');
  const recommendation = dealerEquipmentRecommendation({
    sourceId: source.id,
    bias: source.bias,
    accuracy: source.accuracy,
    precision: equipmentAdvicePrecisionFromNoise(
      adviceQualityMultiplier(source.id),
    ),
    machines: catalog.equipment.machines,
    farmNeeds: dealerFarmNeedsFor(state),
    ...(input.seed === undefined ? {} : { seed: input.seed }),
  });
  if (recommendation === null) {
    return {
      ok: false,
      code: 'NO_DEALER_STOCK',
      financing: null,
      ignoredArgs,
    };
  }
  const purchase = equipmentDealerPurchaseQuote(state, catalog, {
    equipmentId: recommendation.equipmentId,
    used: recommendation.newOrUsed === 'used',
    ...(input.machineId === undefined ? {} : { machineId: input.machineId }),
    ...(input.conditionGainApplied === undefined
      ? {}
      : { conditionGainApplied: input.conditionGainApplied }),
    ...(input.express === undefined ? {} : { express: input.express }),
    ...Object.fromEntries(
      IGNORED_PRICE_KEYS.filter((key) => input[key] !== undefined).map(
        (key) => [key, input[key]],
      ),
    ),
  });
  if (!purchase.ok) {
    return { ...purchase, recommendation };
  }
  return { ...purchase, recommendation };
}
