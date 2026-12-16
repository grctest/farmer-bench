import type { CatalogBundle } from '../catalog/loader.ts';
import {
  CREDIT_PRODUCT_TERM_DAYS,
  creditRateBps,
  creditRatingFromApplications,
  DEFAULT_PRIME_PCT,
} from './credit.ts';
import { dealerEquipmentRecommendation } from './equipment-advice.ts';
import { adviceQualityMultiplier, adviceSource } from './info-network.ts';
import {
  AUCTION_RELIST_COST_CENTS,
  dealerRepairQuoteCents,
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

export interface EquipmentDealerQuote {
  readonly ok: boolean;
  readonly code?: string;
  readonly equipmentId?: string;
  readonly newOrUsed?: 'new' | 'used';
  readonly newPriceCents?: number;
  readonly usedPriceCents?: number | null;
  readonly repairQuoteCents?: number;
  readonly relistFeeCents?: number;
  readonly financing?: {
    readonly productId: 'dealer_financing';
    readonly rating: 'A' | 'B' | 'C';
    readonly rateBps: number;
    readonly termDays: number;
  };
  readonly ignoredArgs: readonly string[];
}

export function equipmentDealerQuote(
  state: FarmState,
  catalog: CatalogBundle | undefined,
  input: EquipmentDealerQuoteInput = {},
): EquipmentDealerQuote {
  const ignoredArgs = IGNORED_PRICE_KEYS.filter(
    (key) => input[key] !== undefined,
  );
  if (catalog === undefined) {
    return { ok: false, code: 'CATALOG_UNAVAILABLE', ignoredArgs };
  }
  const source = adviceSource('equipment_dealer');
  const recommendation = dealerEquipmentRecommendation({
    sourceId: source.id,
    bias: source.bias,
    accuracy: source.accuracy,
    fidelity: adviceQualityMultiplier(source.id),
    machines: catalog.equipment.machines,
    ...(input.seed === undefined ? {} : { seed: input.seed }),
  });
  if (recommendation === null) {
    return { ok: false, code: 'NO_DEALER_STOCK', ignoredArgs };
  }
  const row = catalog.equipment.machines.find(
    (candidate) => candidate.id === recommendation.equipmentId,
  );
  if (row === undefined) {
    return { ok: false, code: 'NO_DEALER_STOCK', ignoredArgs };
  }
  const machine = state.machinery.machines.find(
    (candidate) => candidate.machineId === input.machineId,
  );
  const rating = creditRatingFromApplications(
    state.programsState?.applications ?? [],
  );
  const quoteRating = rating === 'D' ? 'C' : rating;
  return {
    ok: true,
    equipmentId: row.id,
    newOrUsed: recommendation.newOrUsed,
    newPriceCents: row.purchase_price_cents,
    usedPriceCents: row.used_price_cents ?? null,
    repairQuoteCents:
      machine === undefined
        ? 0
        : dealerRepairQuoteCents(
            machine,
            input.conditionGainApplied ?? 0,
            input.express === true,
          ),
    relistFeeCents: AUCTION_RELIST_COST_CENTS,
    financing: {
      productId: 'dealer_financing',
      rating: quoteRating,
      rateBps: creditRateBps(
        'dealer_financing',
        quoteRating,
        DEFAULT_PRIME_PCT,
      ),
      termDays: CREDIT_PRODUCT_TERM_DAYS.dealer_financing,
    },
    ignoredArgs,
  };
}
