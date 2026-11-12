/** Pure livestock reference helpers split from livestock.ts for file-size limits. */
import { milkSccDiscountFactor } from './dairy-operations.ts';

/** Body condition score 1–5. */
export function bodyConditionScore(kgLive: number, kgTarget: number): number {
  const ratio = kgLive / kgTarget;
  if (ratio >= 0.9) return 5;
  if (ratio >= 0.8) return 4;
  if (ratio >= 0.7) return 3;
  if (ratio >= 0.6) return 2;
  return 1;
}

/** Mineral deficiency check given diet composition. */
export function mineralDeficiency(
  dietCpKg: number,
  mineral: 'copper' | 'selenium' | 'zinc' | 'iodine',
): {
  deficient: boolean;
  severity: 'low' | 'medium' | 'high';
  recommendation: string;
} {
  const thresholds: readonly {
    readonly m: string;
    readonly lowKg: number;
    readonly mediumKg: number;
  }[] = [
    { m: 'copper', lowKg: 0.5, mediumKg: 1.0 },
    { m: 'selenium', lowKg: 0.1, mediumKg: 0.2 },
    { m: 'zinc', lowKg: 1.0, mediumKg: 2.0 },
    { m: 'iodine', lowKg: 0.2, mediumKg: 0.5 },
  ];
  for (const t of thresholds) {
    if (dietCpKg < t.lowKg)
      return {
        deficient: true,
        severity: 'high',
        recommendation: `Supplement ${mineral} to at least ${t.lowKg} kg CP equivalents`,
      };
    if (dietCpKg < t.mediumKg)
      return {
        deficient: true,
        severity: 'medium',
        recommendation: `Add ${mineral} supplement at 0.5–1.0 kg/tonne`,
      };
  }
  return {
    deficient: false,
    severity: 'low',
    recommendation: 'Mineral levels adequate',
  };
}

/** Feed hazard: identifies problematic ingredients or amounts. */
export function feedHazard(
  ingredient: string,
  amountKg: number,
): { hazardous: boolean; risk: 'low' | 'medium' | 'high'; note: string } {
  const hazards: readonly {
    readonly ing: string;
    readonly maxKg: number;
    readonly riskLvl: 'low' | 'medium' | 'high';
    readonly note: string;
  }[] = [
    {
      ing: 'nitrate-rich forage',
      maxKg: 50,
      riskLvl: 'high',
      note: 'Ensure nitrate test < 0.5%',
    },
    {
      ing: 'moldy grain',
      maxKg: 5,
      riskLvl: 'high',
      note: 'Discard if visible mold or musty smell',
    },
    {
      ing: 'whole cottonseed',
      maxKg: 0.5,
      riskLvl: 'medium',
      note: 'Limit to 0.5 kg/head/day',
    },
    {
      ing: 'urea',
      maxKg: 0.1,
      riskLvl: 'high',
      note: 'Never exceed 0.1 kg/head/day without vet supervision',
    },
  ];
  for (const h of hazards) {
    if (h.ing === ingredient) {
      if (amountKg > h.maxKg)
        return { hazardous: true, risk: h.riskLvl, note: h.note };
      return {
        hazardous: false,
        risk: 'low',
        note: 'Amount within safe limits',
      };
    }
  }
  return { hazardous: false, risk: 'low', note: 'Unknown ingredient' };
}

/** Heat stress index given temperature and relative humidity. */
export function heatStressIndex(tempC: number, rhPct: number): number {
  return Math.round(tempC + 0.33 * rhPct - 0.7);
}

/** Cold stress index given temperature and wind speed. */
export function coldStressIndex(tempC: number, windMps: number): number {
  return Math.round(tempC - windMps);
}

/** Returns true when heat/cold stress exceeds safe thresholds. */
export function stressIsDangerous(
  index: number,
  kind: 'heat' | 'cold',
): boolean {
  if (kind === 'heat') return index > 80;
  return index < 30;
}

/** Lactation curve: milk yield as % of peak given days in milk. */
export function lactationYieldPct(
  daysInMilk: number,
  peakYieldKg: number,
): number {
  const maxLactation = 305;
  if (daysInMilk <= 0) return 0;
  if (daysInMilk >= maxLactation) return 0.1;
  const rise = daysInMilk / maxLactation;
  const peak = 1 - Math.exp(-5 * rise);
  return Math.round(peak * peakYieldKg);
}

/** Milk pricing per kg at announced price. */
export function milkPriceCents(kg: number, priceCentsPerKg: number): number {
  if (!Number.isFinite(priceCentsPerKg) || priceCentsPerKg < 0) {
    throw new RangeError('price must be finite and non-negative');
  }
  if (!Number.isFinite(kg) || kg < 0) {
    throw new RangeError('kg must be finite and non-negative');
  }
  return Math.round(kg * priceCentsPerKg);
}

/** Withdrawal check: true when animal has completed treatment withdrawal. */
export function withdrawalComplete(
  lastTreatmentTick: number,
  withdrawalTicks: number,
  currentTick: number,
): boolean {
  return currentTick >= lastTreatmentTick + withdrawalTicks;
}

/** Somatic cell count discount factor (shared with component settlement). */
export function sccDiscountFactor(scc: number): number {
  return milkSccDiscountFactor(scc);
}

/** Auction price formation: expected price given bid distribution and reserve. */
export function auctionPriceCents(
  bidsCents: readonly number[],
  reserveCents: number,
  feeBps: number = 100,
): {
  winningBidCents: number;
  sellerCents: number;
  buyerCents: number;
  feeCents: number;
} {
  if (bidsCents.length === 0) {
    return {
      winningBidCents: reserveCents,
      sellerCents: reserveCents,
      buyerCents: reserveCents,
      feeCents: 0,
    };
  }
  const sorted = [...bidsCents].sort(
    (higherBid, lowerBid) => higherBid - lowerBid,
  );
  const winningBid = sorted[0] ?? reserveCents;
  const feeCents = Math.round((winningBid * feeBps) / 10000);
  const netWinning = winningBid - feeCents;
  const sellerCents = Math.max(reserveCents, netWinning);
  const buyerCents = winningBid;
  return { winningBidCents: winningBid, sellerCents, buyerCents, feeCents };
}

/** Contract quality grade from BCS and production metrics. */
export function contractQualityGrade(
  bodyConditionScore: number,
  milkKg: number,
  daysInLactation: number,
): 'prime' | 'choice' | 'standard' | 'utility' {
  const lactationFactor = Math.max(0, 1 - daysInLactation / 305);
  const bcsScore = bodyConditionScore / 5;
  const productionScore = Math.min(1, milkKg / 2500);
  const composite =
    bcsScore * 0.5 + lactationFactor * 0.3 + productionScore * 0.2;
  if (composite >= 0.8) return 'prime';
  if (composite >= 0.6) return 'choice';
  if (composite >= 0.4) return 'standard';
  return 'utility';
}

/** Processor delivery acceptance: true when cargo meets specifications. */
export function processorDeliveryAccepted(
  deliveredKg: number,
  minKg: number,
  maxKg: number,
  scc: number,
  sccLimit: number = 500,
): { accepted: boolean; sccPct: number; note: string } {
  const sccPct = Math.min(100, (scc / sccLimit) * 100);
  const withinRange = deliveredKg >= minKg && deliveredKg <= maxKg;
  const sccOk = scc <= sccLimit;
  const accepted = withinRange && sccOk;
  const note = accepted
    ? 'Delivery within specs'
    : sccOk
      ? 'Weight out of range'
      : 'SCC above limit';
  return { accepted, sccPct, note };
}
