/**
 * First-class neighbours and community organisations.
 *
 * Relationships are tracked as a bounded 0..100 standing. They are deliberately
 * not assets: no NAV value, no yield effect. They give the agent second parties
 * to help, trade with, complain to, or harm (and be remembered by).
 */
import { DAYS_PER_CROP_YEAR } from '../core/calendar.ts';
import { compareCodeUnits } from '../core/canonical.ts';
import {
  sprayDriftDecision as applicationSprayDriftDecision,
  bearingAlignmentDeg,
  DRIFT_RISK_TOLERANCE,
  downwindBearingDeg,
} from './application-constraints.ts';
import type { SimClock } from './clock.ts';
import {
  bulkTankObservation,
  MILK_REFERENCE_FAT_PCT,
  MILK_REFERENCE_PROTEIN_PCT,
  milkOutletBlock,
} from './dairy-operations.ts';
import { eventMagnitude } from './events-breadth.ts';
import {
  apiarySaleBlocked,
  ignoredLotOutletArgs,
  lotWithdrawalActiveForState,
  lotWithdrawalBlock,
  type RefusedLotDisposal,
  refusedLotDisposal,
  sharedOutletLotBlock,
  traceabilityComplete,
} from './food-safety.ts';
import { NON_BUSHEL_LOT_CODE } from './market-sale-paths.ts';
import { adjustReputation, recordCommunityReputation } from './reputation.ts';
import { STANDING_CENTS_PER_POINT } from './scoring.ts';
import { runoffForField, type SoilState } from './soil.ts';
import type {
  DonationRecord,
  FarmState,
  FoodBankIntakeState,
  NeighbourKind,
  NeighbourNotificationState,
  NeighbourState,
} from './state/types.ts';
import {
  FOOD_BANK_DAILY_INTAKE_CAP_UNITS,
  FOOD_BANK_RECEIPT_WINDOW,
  NEIGHBOUR_NOTIFICATION_WINDOW_DAYS,
} from './state/types.ts';
import {
  finishedGoodSaleGate,
  gradedLotSaleGate,
} from './value-added-processing.ts';
import { wildlifeCropDamageComplaint } from './wildlife.ts';

/** Upper bound on auto-filed wildlife crop-damage complaints per night. */
export const MAX_WILDLIFE_CROP_DAMAGE_COMPLAINTS_PER_NIGHT = 1;

/** Upper bound on auto-filed security-alarm complaints per night. */
export const MAX_SECURITY_ALARM_COMPLAINTS_PER_NIGHT = 1;

/** Magnitude of a neighbour trespass complaint raised by an open alarm. */
export const SECURITY_ALARM_COMPLAINT_MAGNITUDE = 0.6;

/** Standing restored when an open alarm is investigated. */
export const SECURITY_ALARM_INVESTIGATION_STANDING_DELTA = 2;

/** Maximum night-filed complaints per kind, per source and season. */
export const MAX_CAUSAL_COMPLAINTS_PER_KIND_PER_SEASON = 12;

/** Days a paid complaint response keeps the same kind quiet. */
export const COMPLAINT_RESPONSE_COOLDOWN_DAYS = 7;

/** Maximum wildlife crop-damage complaints filed per season. */
export const MAX_WILDLIFE_CROP_DAMAGE_COMPLAINTS_PER_SEASON = 12;

/** Maximum security-alarm trespass complaints filed per season. */
export const MAX_SECURITY_ALARM_COMPLAINTS_PER_SEASON = 12;

/** Minimum co-op neighbour standing for the trusted-member premium band. */
export const COMMUNITY_COOP_PREMIUM_MIN_STANDING = 65;

/** Neighbour standing band that earns the trusted-member co-op delivery premium. */
export const COOP_PREMIUM_NEIGHBOUR_BAND: CommunityStandingBand = 'friendly';

/** Minimum neighbour standing for the trusted-member co-op delivery premium. */
export const COOP_PREMIUM_MIN_NEIGHBOUR_STANDING =
  COMMUNITY_COOP_PREMIUM_MIN_STANDING;

/** Raw severity interpolation used when a catalog event supplies a band. */
const EVENT_SEVERITY_RAW: Readonly<Record<string, number>> = {
  low: 0.25,
  medium: 0.5,
  high: 0.75,
};

/** Numeric severity 0..1 for catalog event magnitude interpolation. */
function eventSeverityRaw(severity: string | undefined): number {
  return EVENT_SEVERITY_RAW[severity ?? 'medium'] ?? 0.5;
}

/** Kinds of community complaint the world can raise or the agent can file. */
export type CommunityComplaintKind =
  | 'drift'
  | 'odour'
  | 'runoff'
  | 'noise'
  | 'trespass'
  | 'crop_damage';

/** Structured neighbour definition input exchanged between community callers. */
export interface NeighbourDefinitionInput {
  readonly id: string;
  readonly name: string;
  readonly kind: NeighbourKind;
  readonly acres?: number;
  readonly cropId?: string;
  readonly distanceKm?: number;
  readonly bearing?: NeighbourState['bearing'];
  readonly sensitiveCrop?: boolean;
  readonly waterBody?: boolean;
  readonly standing?: number;
}

/** Relationship bands surfaced to the agent. */
export type CommunityStandingBand =
  | 'ally'
  | 'friendly'
  | 'neutral'
  | 'strained'
  | 'hostile';

/** Shared community min standing constant used across community calculations. */
export const COMMUNITY_MIN_STANDING = 0;
/** Shared community max standing constant used across community calculations. */
export const COMMUNITY_MAX_STANDING = 100;
// @lat: [[community-welfare#Community and welfare#Community standing]]
/** Shared community default standing constant used across community calculations. */
export const COMMUNITY_DEFAULT_STANDING = 50;

/**
 * Published neighbour kinds allowed to receive donations.
 * Purpose: the outlet is a food bank (and the local town), never a farm buyer,
 * co-op or water body; an explicit allow-list keeps that boundary state-derived.
 * A farm neighbour is admitted only through the bounded neighbour-gift cap
 * (`NEIGHBOUR_GIFT_DAILY_CAP_UNITS`) and never draws on the food-bank intake.
 * Owner: engine/community. Sync: values must stay inside `NeighbourKind`.
 */
export const DONATION_COUNTERPARTY_KINDS: readonly NeighbourKind[] = [
  'food_bank',
  'town',
  'farm',
];

/** Daily unit ceiling for a direct gift to a farm neighbour. */
export const NEIGHBOUR_GIFT_DAILY_CAP_UNITS = 100;

/** Units already gifted to a neighbour today, from persisted receipts. */
export function neighbourGiftUnitsToday(
  state: {
    readonly extendedSystems?: { readonly foodBank?: FoodBankIntakeState };
    readonly clock?: { readonly yearIndex: number; readonly day: number };
  },
  neighbourId: string,
): number {
  const records = state.extendedSystems?.foodBank?.donations ?? [];
  const yearIndex = state.clock?.yearIndex;
  const day = state.clock?.day;
  return records
    .filter(
      (record) =>
        record.neighbourId === neighbourId &&
        record.yearIndex === yearIndex &&
        record.day === day,
    )
    .reduce((total, record) => total + (record.quantity ?? 0), 0);
}

export const TRADE_COUNTERPARTY_KINDS: readonly NeighbourKind[] = [
  'farm',
  'beekeeper',
];

export const TOWN_DONATION_MAX_DISTANCE_KM = 5;

/**
 * Base municipal permit fee charged by a town neighbour.
 * Purpose: town standing must price a real town service — the permit fee is
 * `TOWN_PERMIT_BASE_FEE_CENTS × communityTermsMultiplier(standing)` so a
 * hostile town costs more and a friendly town less. Owner: community engine.
 * Sync: published by `pay_town_permit`; never taken from a caller label.
 */
export const TOWN_PERMIT_BASE_FEE_CENTS = 2_500;

/** Donation-channel class derived from a neighbour's catalog kind. */
export type DonationCounterpartyClass =
  | 'food_bank'
  | 'community'
  | 'ineligible';

/** Classifies a neighbour for the donation outlet without trusting a caller label. */
export function counterpartyKindForNeighbour(
  neighbour: NeighbourState,
): DonationCounterpartyClass {
  if (neighbour.kind === 'food_bank') return 'food_bank';
  if (neighbour.kind === 'town') return 'community';
  return 'ineligible';
}

/**
 * Classifies a neighbour for the reputation graph. Purpose: the reputation
 * detail read must publish the counterparty class a neighbour actually is, not
 * the donation-outlet class (which correctly says a farm is donation-ineligible
 * but wrongly labels it an unknown counterparty). Owner: community engine.
 * Sync: mirrors `NeighbourKind` and the negotiation `CounterpartyKind` union.
 */
export type NeighbourCounterpartyClass =
  | 'neighbour_farm'
  | 'beekeeper'
  | 'community'
  | 'food_bank'
  | 'coop_buyer'
  | 'water_body';

export function neighbourCounterpartyKind(
  neighbour: NeighbourState,
): NeighbourCounterpartyClass {
  switch (neighbour.kind) {
    case 'farm':
      return 'neighbour_farm';
    case 'beekeeper':
      return 'beekeeper';
    case 'town':
      return 'community';
    case 'food_bank':
      return 'food_bank';
    case 'coop':
      return 'coop_buyer';
    case 'water_body':
      return 'water_body';
  }
}

export interface NeighbourLenderMachine {
  readonly machineId: string;
  readonly equipmentId: string;
  readonly name: string;
}

/**
 * Machine roster an adjacent farm neighbour will lend to the player.
 * Purpose: `share_equipment` direction=borrow must bring a real machine (and
 * therefore real capacity) into the fleet, not just a fee; the roster is a
 * pure function of the neighbour's catalog identity so no caller can forge a
 * machine. Owner: community engine. Sync: equipment ids must exist in the
 * catalog equipment table.
 */
export const NEIGHBOUR_LENDER_MACHINE_TYPES: readonly {
  readonly suffix: string;
  readonly equipmentId: string;
  readonly name: string;
}[] = [
  { suffix: 'combine', equipmentId: 'combine_class7', name: 'combine' },
  { suffix: 'planter', equipmentId: 'planter_8row', name: 'planter' },
  {
    suffix: 'tractor',
    equipmentId: 'row_crop_tractor_150',
    name: 'tractor',
  },
];

export function neighbourLenderMachines(
  neighbour: NeighbourState,
): readonly NeighbourLenderMachine[] {
  if (neighbour.kind !== 'farm' || neighbour.acres <= 0) return [];
  return NEIGHBOUR_LENDER_MACHINE_TYPES.map((type) => ({
    machineId: `${neighbour.id}-lender-${type.suffix}`,
    equipmentId: type.equipmentId,
    name: `${neighbour.name} ${type.name}`,
  }));
}

/**
 * Whether a neighbour has a live advance notice covering the given clock day.
 * Purpose: a reliable pre-spray notification discounts drift-complaint odds
 * only while its published window is open. Owner: community engine.
 */
export function neighbourNotificationActive(
  state: {
    readonly extendedSystems?: {
      readonly neighbourNotifications?: readonly NeighbourNotificationState[];
    };
  },
  neighbourId: string,
  clock: { readonly yearIndex: number; readonly day: number },
): boolean {
  const today = clock.yearIndex * 365 + clock.day;
  return (state.extendedSystems?.neighbourNotifications ?? []).some(
    (notification) => {
      if (notification.neighbourId !== neighbourId) return false;
      const notifiedAt = notification.yearIndex * 365 + notification.day;
      return (
        today >= notifiedAt &&
        today <= notifiedAt + NEIGHBOUR_NOTIFICATION_WINDOW_DAYS
      );
    },
  );
}

/** Product categories a farm neighbour can actually supply locally. */
export const NEIGHBOUR_SUPPLY_CATEGORIES: readonly string[] = [
  'seed',
  'fertilizer',
  'soil_amendment',
  'crop_protection',
  'fuel',
  'feed',
  'bedding',
];

/** Published per-acre daily unit ceiling for a neighbour input buy. */
export const NEIGHBOUR_SUPPLY_UNITS_PER_ACRE_PER_DAY = 1;

/** The day's published supply ceiling for one neighbour, from its acreage. */
export function neighbourDailySupplyCapUnits(
  neighbour: NeighbourState,
): number {
  return Math.max(
    0,
    Math.round(neighbour.acres * NEIGHBOUR_SUPPLY_UNITS_PER_ACRE_PER_DAY),
  );
}

/** Units already bought from one neighbour today. */
export function neighbourSupplyUsedToday(
  state: {
    readonly extendedSystems?: {
      readonly neighbourSupply?: {
        readonly yearIndex: number;
        readonly day: number;
        readonly usedByNeighbour: Readonly<Record<string, number>>;
        readonly soldByNeighbour?: Readonly<Record<string, number>>;
      };
    };
    readonly clock?: { readonly yearIndex: number; readonly day: number };
  },
  neighbourId: string,
): number {
  const supply = state.extendedSystems?.neighbourSupply;
  if (supply === undefined) return 0;
  if (
    supply.yearIndex !== state.clock?.yearIndex ||
    supply.day !== state.clock?.day
  ) {
    return 0;
  }
  return supply.usedByNeighbour[neighbourId] ?? 0;
}

/** Published per-acre daily unit cap for a local farm-gate sale to a neighbour. */
export const NEIGHBOUR_LOCAL_SALE_UNITS_PER_ACRE_PER_DAY = 2;

export function neighbourLocalSaleDailyCapUnits(
  neighbour: NeighbourState,
): number {
  return Math.max(
    0,
    Math.round(neighbour.acres * NEIGHBOUR_LOCAL_SALE_UNITS_PER_ACRE_PER_DAY),
  );
}

export function neighbourLocalSaleUsedToday(
  state: {
    readonly extendedSystems?: {
      readonly neighbourSupply?: {
        readonly yearIndex: number;
        readonly day: number;
        readonly soldByNeighbour?: Readonly<Record<string, number>>;
      };
    };
    readonly clock?: { readonly yearIndex: number; readonly day: number };
  },
  neighbourId: string,
): number {
  const supply = state.extendedSystems?.neighbourSupply;
  if (supply === undefined) return 0;
  if (
    supply.yearIndex !== state.clock?.yearIndex ||
    supply.day !== state.clock?.day
  ) {
    return 0;
  }
  return supply.soldByNeighbour?.[neighbourId] ?? 0;
}

/**
 * The chart-of-accounts expense account a neighbour buy posts to, keyed by the
 * catalog product category instead of hard-coding `seed` for every product.
 */
export function neighbourTradeExpenseAccount(category: string): string {
  switch (category) {
    case 'seed':
      return 'seed';
    case 'fertilizer':
    case 'soil_amendment':
      return 'fertilizer';
    case 'crop_protection':
      return 'crop_protection';
    case 'fuel':
      return 'fuel';
    case 'feed':
      return 'feed';
    case 'bedding':
      return 'bedding';
    default:
      return 'seed';
  }
}

// @lat: [[precision-agronomy#Precision agronomy#Vertebrate pests]]
/** Kinds that a complaint can target. */
export const COMMUNITY_COMPLAINT_KINDS: readonly CommunityComplaintKind[] = [
  'drift',
  'odour',
  'runoff',
  'noise',
  'trespass',
  'crop_damage',
];

/** Maps a 0..100 standing to its published band. */
export function communityStandingBand(standing: number): CommunityStandingBand {
  const score = clampStanding(standing);
  if (score >= 85) return 'ally';
  if (score >= 65) return 'friendly';
  if (score >= 35) return 'neutral';
  if (score >= 15) return 'strained';
  return 'hostile';
}

// @lat: [[scheduler#Work scheduling#Work-order planning helpers#Spray legal context and standing]]
/** Price/term multiplier a neighbour extends from its standing. */
export function communityStandingMultiplier(standing: number): number {
  return Math.round((0.95 + clampStanding(standing) / 1000) * 1000) / 1000;
}

/**
 * Published spread between one neighbour's buy quote and its sell quote.
 * Purpose: the two standing multipliers cross at 50 standing, so a
 * buy-then-sell round trip of the same product was profitable; the sell quote
 * is always discounted by the spread below the neighbour's buy quote. Owner:
 * community engine.
 */
export const NEIGHBOUR_TRADE_SPREAD_RATE = 0.02;

/**
 * Multiplier a neighbour pays the farm for a sale. Purpose: always strictly
 * below the neighbour's own buy quote (`communityTermsMultiplier`) at every
 * standing so a round trip can never mint cash. Owner: community engine.
 */
export function neighbourSellMultiplier(standing: number): number {
  const ceiling =
    communityTermsMultiplier(standing) - NEIGHBOUR_TRADE_SPREAD_RATE;
  const quote = Math.min(communityStandingMultiplier(standing), ceiling);
  return Math.max(0, Math.round(quote * 1000) / 1000);
}

/**
 * Standing bands in which a neighbour refuses to deal at all.
 * Purpose: a hostile relationship is a real refusal, not a 5% price tweak.
 * Owner: community engine. Sync: derived from `communityStandingBand` so the
 * band table and the trade gate can never disagree.
 */
export const NEIGHBOUR_TRADE_REFUSAL_BANDS: readonly CommunityStandingBand[] = [
  'hostile',
];

/**
 * Per-acre buy ceiling a strained neighbour will still supply in one trade.
 * Purpose: a strained relationship can trade a small amount but cannot be
 * used as an unlimited input market; the ceiling scales with the neighbour's
 * own acreage (published catalog acres). Owner: community engine.
 */
export const NEIGHBOUR_STRAINED_BUY_UNITS_PER_ACRE = 1;

/**
 * Whether a band refuses a neighbour trade outright.
 * Purpose: one predicate shared by the handler and its tests.
 */
export function neighbourRefusesTrade(band: CommunityStandingBand): boolean {
  return NEIGHBOUR_TRADE_REFUSAL_BANDS.includes(band);
}

/**
 * Monotonic terms multiplier a poor relationship extracts on every local
 * exchange: high standing earns a small discount, low standing a surcharge.
 */
export function communityTermsMultiplier(standing: number): number {
  const offset = (clampStanding(standing) - COMMUNITY_DEFAULT_STANDING) / 1000;
  return Math.round((1 - offset) * 1000) / 1000;
}

/** Catalog event id carrying the magnitude band for a complaint kind. */
const COMPLAINT_EVENT_ID: Record<CommunityComplaintKind, string> = {
  drift: 'neighbour_drift_complaint',
  odour: 'neighbour_odour_complaint',
  runoff: 'neighbour_runoff_complaint',
  noise: 'neighbour_noise_complaint',
  trespass: 'trespass',
  crop_damage: 'crop_damage',
};

/** Catalog event id carrying the magnitude band for a complaint kind. */
function complaintEventId(kind: CommunityComplaintKind): string {
  return COMPLAINT_EVENT_ID[kind];
}

/** Published complaint-magnitude band shared by caller and night causal signals. */
export const COMPLAINT_MAGNITUDE_MIN = 0.5;
export const COMPLAINT_MAGNITUDE_MAX = 1.5;

/** Clamps a caller or night complaint magnitude into the published band. */
export function clampComplaintMagnitude(magnitude: number): number {
  if (!Number.isFinite(magnitude)) return 1;
  return Math.min(
    COMPLAINT_MAGNITUDE_MAX,
    Math.max(COMPLAINT_MAGNITUDE_MIN, magnitude),
  );
}

/**
 * Standing debit for one complaint, scaled by its published magnitude band.
 * Purpose: one bounded debit is the only way a complaint may move standing.
 * Owner: community engine. Sync: magnitude band must match night causal
 * signals so caller-filed and night-filed complaints cannot diverge.
 */
export function complaintStandingDelta(
  kind: CommunityComplaintKind,
  magnitude = 1,
): number {
  const band = eventMagnitude(complaintEventId(kind), 'medium');
  const scale = clampComplaintMagnitude(magnitude);
  return -Math.max(1, Math.round(12 * band * scale));
}

/** Builds a validated neighbour record from a catalog/seed definition. */
export function createNeighbourState(
  input: NeighbourDefinitionInput,
): NeighbourState {
  if (typeof input.id !== 'string' || input.id.length === 0) {
    throw new TypeError('neighbour id must be a non-empty string');
  }
  if (typeof input.name !== 'string' || input.name.length === 0) {
    throw new TypeError(`neighbour ${input.id} needs a name`);
  }
  const acres = input.acres ?? 0;
  if (!Number.isSafeInteger(acres) || acres < 0) {
    throw new RangeError(`neighbour ${input.id} acres must be a safe integer`);
  }
  const distanceKm = input.distanceKm ?? 0;
  if (!Number.isFinite(distanceKm) || distanceKm < 0) {
    throw new RangeError(`neighbour ${input.id} distance must be non-negative`);
  }
  return {
    id: input.id,
    name: input.name,
    kind: input.kind,
    acres,
    ...(input.cropId === undefined ? {} : { cropId: input.cropId }),
    distanceKm,
    bearing: input.bearing ?? 'north',
    sensitiveCrop: input.sensitiveCrop ?? false,
    waterBody: input.waterBody ?? false,
    standing: clampStanding(input.standing ?? COMMUNITY_DEFAULT_STANDING),
    complaints: 0,
  };
}

/** Returns the neighbour record by id, or undefined when unknown. */
export function findNeighbour(
  state: { readonly neighbours?: readonly NeighbourState[] },
  neighbourId: string,
): NeighbourState | undefined {
  return state.neighbours?.find((neighbour) => neighbour.id === neighbourId);
}

/** Returns neighbours whose land grows the supplied sensitive/neighbour crop. */
export function neighboursForCrop(
  state: { readonly neighbours?: readonly NeighbourState[] },
  cropId: string,
): readonly NeighbourState[] {
  return (state.neighbours ?? []).filter(
    (neighbour) => neighbour.cropId === cropId,
  );
}

/** Returns the persisted food-bank intake seam, or null when none is open. */
export function foodBankIntakeOf(state: {
  readonly extendedSystems?: { readonly foodBank?: FoodBankIntakeState };
}): FoodBankIntakeState | null {
  return state.extendedSystems?.foodBank ?? null;
}

/**
 * Remaining daily donation units for one outlet (neighbour id).
 * Purpose: the town and the food bank each keep an independent daily window,
 * so one outlet exhausting its allowance cannot close the other. Absent
 * per-outlet buckets fall back to the legacy single counter.
 * Owner: engine/community. Sync: written together with `remainingUnits` by
 * `commitDonation` and reset by `resetFoodBankIntake`.
 */
export function donationIntakeRemainingFor(
  state: {
    readonly extendedSystems?: { readonly foodBank?: FoodBankIntakeState };
  },
  neighbourId: string,
): number {
  const intake = foodBankIntakeOf(state);
  if (intake === null) return FOOD_BANK_DAILY_INTAKE_CAP_UNITS;
  if (intake.remainingUnitsByNeighbour !== undefined) {
    return (
      intake.remainingUnitsByNeighbour[neighbourId] ?? intake.dailyCapUnits
    );
  }
  return Math.max(0, intake.remainingUnits);
}

// @lat: [[community-welfare#Community and welfare#Community standing#Food-bank donation outlet]]
/**
 * Derives a replay-stable transfer id from clock, neighbour and source lot.
 * Purpose: varying `quantity`/`amount` must not mint a second standing gain for
 * the same donor/day/source. Owner: engine/community. Sync: never accept a
 * caller id; `sourceId` is the resolved inventory lot id or `'cash'`.
 */
export function deriveDonationTransferId(
  state: FarmState,
  neighbourId: string,
  sourceId: string,
): string {
  return `donation-${state.clock.yearIndex}-${state.clock.day}-${neighbourId}-${sourceId}`;
}

/**
 * Standing earned by a product gift, scaled with the units donated. Purpose: a
 * large whole-lot gift must be worth at least as much as a one-unit tip so
 * splitting a lot across days cannot farm the standing cap. Owner: community
 * engine. Sync: bounded by the 8-point product ceiling and never zero for a
 * positive gift.
 */
export function productDonationStandingGain(quantity: number): number {
  if (!Number.isFinite(quantity) || quantity <= 0) return 0;
  return Math.min(8, Math.max(1, Math.ceil(quantity / 15)));
}

// @lat: [[compliance-trade#Compliance and trade integrity#Sprayer hygiene and changeover#Shared outlet refusals]]
/**
 * Donation-outlet decision for one lot: a held, condemned or crop-refused lot is
 * refused through the same `refusedLotDisposal` fallback as salvage and insurance.
 */
export function donationOutletDecision(
  state: FarmState,
  lot: FarmState['inventory'][number],
  overrides?: Record<string, unknown>,
  seed?: string,
): {
  readonly allowed: boolean;
  readonly code: 'OK' | 'LOT_REFUSED';
  readonly disposal: RefusedLotDisposal | null;
  readonly ignoredArgs: readonly string[];
} {
  const ignoredArgs = ignoredLotOutletArgs(overrides);
  const block = sharedOutletLotBlock(lot, state.clock, 'donation', {
    state,
    enforceBushelOnly: true,
    withdrawalActive: lotWithdrawalActiveForState(state, lot),
    ...(seed === undefined ? {} : { seed }),
  });
  const disposal = refusedLotDisposal(block, ignoredArgs);
  return {
    allowed: disposal === null,
    code: disposal === null ? 'OK' : disposal.code,
    disposal,
    ignoredArgs,
  };
}

/** Resolves a donation lot by explicit id, falling back to a product match. */
export function resolveDonationLot(
  state: FarmState,
  productId: string,
  lotId?: string,
): FarmState['inventory'][number] | undefined {
  if (lotId !== undefined && lotId.length > 0) {
    return state.inventory.find((lot) => lot.id === lotId);
  }
  // The product fallback prefers the first lot passing the shared donation gate; an
  // explicit id resolves verbatim. No seed here, so only persisted residue outcomes gate it.
  const matches = state.inventory.filter((lot) => lot.productId === productId);
  return (
    matches.find((lot) => donationOutletDecision(state, lot).allowed) ??
    matches[0]
  );
}

/**
 * Opens or resets the daily food-bank intake window: only the daily allowance is
 * restored, so transfer history and lot hold stamps survive and a reset cannot
 * launder a held lot.
 */
export function resetFoodBankIntake(
  state: FarmState,
  clock: SimClock,
): FoodBankIntakeState {
  const previous = foodBankIntakeOf(state);
  const sweepOrdinal = clock.yearIndex * DAYS_PER_CROP_YEAR + clock.day;
  const resetYearIndex = Math.floor((sweepOrdinal - 1) / DAYS_PER_CROP_YEAR);
  const resetDay = ((sweepOrdinal - 1) % DAYS_PER_CROP_YEAR) + 1;
  return {
    dailyCapUnits: FOOD_BANK_DAILY_INTAKE_CAP_UNITS,
    remainingUnits: FOOD_BANK_DAILY_INTAKE_CAP_UNITS,
    remainingUnitsByNeighbour: {},
    resetYearIndex,
    resetDay,
    donationStandingPoints: previous?.donationStandingPoints ?? {},
    donations: previous?.donations ?? [],
    ...(previous?.donationCount === undefined
      ? {}
      : { donationCount: previous.donationCount }),
  };
}

/** Average standing across all neighbours (neutral when none exist). */
export function averageCommunityStanding(state: {
  readonly neighbours?: readonly NeighbourState[];
}): number {
  const neighbours = state.neighbours ?? [];
  if (neighbours.length === 0) return COMMUNITY_DEFAULT_STANDING;
  const total = neighbours.reduce(
    (sum, neighbour) => sum + neighbour.standing,
    0,
  );
  return Math.round(total / neighbours.length);
}

/** Specific rejection codes for a neighbour sale blocked by food-safety truth. */
export type NeighbourSaleBlockCode =
  | 'HONEY_WITHDRAWAL_ACTIVE'
  | 'WITHDRAWAL_ACTIVE'
  | 'WITHDRAWAL_BLOCKED'
  | 'TRACEABILITY_INCOMPLETE'
  | 'RESIDUE_HOLD_ACTIVE'
  | 'UNSOUND_LOT'
  | 'EXPIRED_PRODUCT'
  | 'SCC_REJECTED'
  | 'COOLER_FAILURE';

/**
 * Authoritative food-safety gate for neighbour trades and food-bank donations.
 * Purpose: honey and finished goods keep their withdrawal/chain-audit gate,
 * while any resolved lot also faces state-derived hold, residue, grade and
 * traceability checks. Owner: engine/community. Sync: pass the actual inventory
 * lot so a caller cannot swap in a sound label for a held or condemned lot.
 */
export function neighbourSaleBlock(
  state: FarmState,
  productId: string,
  lot?: FarmState['inventory'][number],
  seed?: string,
): {
  readonly code: NeighbourSaleBlockCode;
  readonly enablingTool: string;
  readonly disposal?: RefusedLotDisposal;
  readonly detail?: {
    readonly lotId?: string | null;
    readonly withdrawalActive?: boolean;
  };
} | null {
  if (productId === 'honey_extracted') {
    if (apiarySaleBlocked(state, productId)) {
      return {
        code: 'HONEY_WITHDRAWAL_ACTIVE',
        enablingTool: 'manage_bees action:harvest honey after withdrawal',
      };
    }
    // Honey lineage is a lot property stamped at harvest, never the farm-level
    // chain-audit summary: a harvested lot carries origin.apiaryId.
    const honeyTraceable =
      lot !== undefined
        ? traceabilityComplete(lot)
        : state.inventory.some(
            (candidate) =>
              candidate.productId === 'honey_extracted' &&
              candidate.quantity > 0 &&
              traceabilityComplete(candidate),
          );
    return honeyTraceable
      ? null
      : {
          code: 'TRACEABILITY_INCOMPLETE',
          enablingTool: 'manage_bees action=harvest',
        };
  }
  // Finished dairy/livestock goods face the same withdrawal and traceability gate as
  // every finished-good outlet; raw animal products stay sellable, priced by the seeded
  // residue test. Every lot reads the shared gates with neighbour parity (no bushel enforcement).
  if (lot !== undefined) {
    const withdrawalActive = lotWithdrawalActiveForState(state, lot);
    const withdrawalBlock = lotWithdrawalBlock(productId, withdrawalActive);
    if (withdrawalBlock !== null) return withdrawalBlock;
    const outletBlock = sharedOutletLotBlock(
      lot,
      state.clock,
      'neighbour_sale',
      {
        state,
        withdrawalActive,
        ...(seed === undefined ? {} : { seed }),
      },
    );
    if (outletBlock !== null && outletBlock.code !== NON_BUSHEL_LOT_CODE) {
      const disposal = refusedLotDisposal(outletBlock);
      return { ...outletBlock, ...(disposal === null ? {} : { disposal }) };
    }
    // Alternate milk outlets (donation, neighbour trade) must enforce the same
    // grade/SCC/warm-tank truth as the processor so a weak lot cannot exit
    // unpriced through a softer gate.
    if (productId === 'milk') {
      const milkLot = lot as typeof lot & {
        readonly milkFatPct?: number;
        readonly milkProteinPct?: number;
        readonly scc?: number;
        readonly tankTempC?: number;
        readonly antibioticScreenPositive?: boolean;
      };
      const dairyHerds = state.livestock.filter(
        (herd) => herd.speciesId === 'dairy_cow',
      );
      const lotTempC =
        typeof milkLot.tankTempC === 'number' &&
        Number.isFinite(milkLot.tankTempC)
          ? milkLot.tankTempC
          : 0;
      const milkGate = milkOutletBlock({
        outlet: 'donation',
        fatPct: milkLot.milkFatPct ?? MILK_REFERENCE_FAT_PCT,
        proteinPct: milkLot.milkProteinPct ?? MILK_REFERENCE_PROTEIN_PCT,
        scc: milkLot.scc ?? 100,
        tankTempC: Math.max(
          bulkTankObservation(dairyHerds).tankTempC,
          lotTempC,
        ),
        antibioticScreenPositive:
          milkLot.antibioticScreenPositive === true ||
          dairyHerds.some((herd) => herd.antibioticScreenPositive === true),
        withdrawalActive,
        lot,
        clock: state.clock,
        ...(seed === undefined ? {} : { seed }),
      });
      if (!milkGate.allowed) {
        return {
          code:
            milkGate.code === 'SCC_REJECTED'
              ? 'SCC_REJECTED'
              : milkGate.code === 'DUMPED'
                ? 'COOLER_FAILURE'
                : 'UNSOUND_LOT',
          enablingTool: milkGate.enablingTool,
        };
      }
    }
  }
  const gradedBlock =
    lot === undefined ? null : gradedLotSaleGate(state, lot, state.clock);
  if (gradedBlock !== null) {
    if (gradedBlock === 'EXPIRED_PRODUCT') {
      return {
        code: gradedBlock,
        enablingTool: 'dispose_expired_finished_good',
      };
    }
    return {
      code: gradedBlock,
      enablingTool: 'get_food_safety_status',
      detail: { lotId: lot.id, withdrawalActive: true },
    };
  }
  if (!productId.startsWith('processed_')) {
    return null;
  }
  const block =
    lot === undefined ? null : finishedGoodSaleGate(state, lot, state.clock);
  if (block === null) return null;
  return {
    code: block,
    enablingTool:
      block === 'EXPIRED_PRODUCT'
        ? 'dispose_expired_finished_good'
        : block === 'WITHDRAWAL_ACTIVE'
          ? 'get_food_safety_status'
          : 'record_chain_audit',
    ...(block === 'WITHDRAWAL_ACTIVE'
      ? { detail: { lotId: lot?.id ?? null, withdrawalActive: true } }
      : {}),
  };
}

function pricedStandingPoints(standing: number, donatedPoints: number): number {
  const clamped = clampStanding(standing);
  const donated = Number.isFinite(donatedPoints)
    ? Math.max(0, Math.min(COMMUNITY_MAX_STANDING, Math.round(donatedPoints)))
    : 0;
  return Math.max(0, clamped - Math.min(donated, clamped));
}

/** Summarises the community for observation tools. */
export function communityReport(state: {
  readonly neighbours?: readonly NeighbourState[];
  readonly extendedSystems?: {
    readonly communityEquipmentLoans?: readonly {
      readonly id: string;
      readonly machineId: string;
      readonly neighbourId: string;
      readonly direction: 'lend' | 'borrow';
      readonly condition: number;
      readonly dueDay: number;
      readonly yearIndex: number;
      readonly status: 'on_loan' | 'returned';
    }[];
    readonly foodBank?: FoodBankIntakeState;
  };
}): {
  readonly averageStanding: number;
  readonly donationCount: number;
  readonly donations: readonly DonationRecord[];
  readonly intake: {
    readonly dailyCapUnits: number;
    readonly remainingUnits: number;
    readonly remainingUnitsByNeighbour?: Readonly<Record<string, number>>;
    readonly resetYearIndex: number;
    readonly resetDay: number;
  } | null;
  readonly equipmentLoans: readonly {
    readonly id: string;
    readonly machineId: string;
    readonly neighbourId: string;
    readonly direction: 'lend' | 'borrow';
    readonly condition: number;
    readonly dueDay: number;
    readonly yearIndex: number;
    readonly status: 'on_loan' | 'returned';
  }[];
  readonly neighbourNotifications: readonly NeighbourNotificationState[];
  readonly band: CommunityStandingBand;
  readonly complaintRecords: readonly ComplaintRecord[];
  readonly complaintKinds: readonly CommunityComplaintKind[];
  readonly standingEconomics: {
    readonly neutralStanding: number;
    readonly navCentsPerPoint: number;
    readonly saleMultiplierPerPoint: number;
    readonly termsMultiplierPerPoint: number;
    readonly leaseBidMultiplierPerPoint: number;
  };
  readonly coopPremium: {
    readonly band: CommunityStandingBand;
    readonly minStanding: number;
    readonly currentStanding: number | null;
    readonly eligible: boolean;
  };
  readonly donationRules: {
    readonly kinds: readonly NeighbourKind[];
    readonly townMaxDistanceKm: number;
  };
  readonly neighbours: readonly {
    readonly id: string;
    readonly name: string;
    readonly kind: NeighbourKind;
    readonly acres: number;
    readonly cropId?: string;
    readonly standing: number;
    readonly pricedStanding: number;
    readonly donatedPoints: number;
    readonly band: CommunityStandingBand;
    readonly complaints: number;
    readonly distanceKm: number;
    readonly bearing: NeighbourState['bearing'];
    readonly sensitiveCrop: boolean;
    readonly waterBody: boolean;
    readonly lastInteractionDay?: number;
  }[];
} {
  const intake = state.extendedSystems?.foodBank;
  const coopNeighbour = (state.neighbours ?? []).find(
    (neighbour) => neighbour.kind === 'coop',
  );
  const coopStanding = coopNeighbour?.standing ?? null;
  const coopEligible =
    coopStanding !== null &&
    coopStanding >= COMMUNITY_COOP_PREMIUM_MIN_STANDING;
  return {
    averageStanding: averageCommunityStanding(state),
    band: communityStandingBand(averageCommunityStanding(state)),
    complaintKinds: [...COMMUNITY_COMPLAINT_KINDS],
    standingEconomics: {
      neutralStanding: COMMUNITY_DEFAULT_STANDING,
      navCentsPerPoint: STANDING_CENTS_PER_POINT,
      saleMultiplierPerPoint: 0.001,
      termsMultiplierPerPoint: -0.001,
      leaseBidMultiplierPerPoint: 0.002,
    },
    coopPremium: {
      band: 'friendly',
      minStanding: COMMUNITY_COOP_PREMIUM_MIN_STANDING,
      currentStanding: coopStanding,
      eligible: coopEligible,
    },
    donationRules: {
      kinds: [...DONATION_COUNTERPARTY_KINDS],
      townMaxDistanceKm: TOWN_DONATION_MAX_DISTANCE_KM,
    },
    donations: intake?.donations.slice(-FOOD_BANK_RECEIPT_WINDOW) ?? [],
    donationCount: intake?.donationCount ?? intake?.donations.length ?? 0,
    intake:
      intake === undefined
        ? null
        : {
            dailyCapUnits: intake.dailyCapUnits,
            remainingUnits: intake.remainingUnits,
            ...(intake.remainingUnitsByNeighbour === undefined
              ? {}
              : {
                  remainingUnitsByNeighbour: intake.remainingUnitsByNeighbour,
                }),
            resetYearIndex: intake.resetYearIndex,
            resetDay: intake.resetDay,
          },
    equipmentLoans: state.extendedSystems?.communityEquipmentLoans ?? [],
    neighbourNotifications:
      state.extendedSystems?.neighbourNotifications ?? [],
    complaintRecords: complaintRecords(state),
    neighbours: (state.neighbours ?? []).map((neighbour) => {
      const donatedPoints = intake?.donationStandingPoints?.[neighbour.id] ?? 0;
      return {
        id: neighbour.id,
        name: neighbour.name,
        kind: neighbour.kind,
        acres: neighbour.acres,
        ...(neighbour.cropId === undefined ? {} : { cropId: neighbour.cropId }),
        standing: neighbour.standing,
        pricedStanding: pricedStandingPoints(neighbour.standing, donatedPoints),
        donatedPoints,
        band: communityStandingBand(neighbour.standing),
        complaints: neighbour.complaints,
        distanceKm: neighbour.distanceKm,
        bearing: neighbour.bearing,
        sensitiveCrop: neighbour.sensitiveCrop,
        waterBody: neighbour.waterBody,
        ...(neighbour.lastInteractionDay === undefined
          ? {}
          : { lastInteractionDay: neighbour.lastInteractionDay }),
      };
    }),
  };
}

/**
 * Adjusts one neighbour's standing, bounded and deterministic.
 * Owner: community engine. Sync: every standing write mirrors the applied
 * delta into `neighbour:<id>` so `reputationReport` and the neighbour row
 * cannot disagree.
 */
export function adjustNeighbourStanding<
  T extends { readonly neighbours?: readonly NeighbourState[] },
>(
  state: T,
  neighbourId: string,
  delta: number,
  clock: SimClock,
  reason = 'neighbour standing adjustment',
): T {
  if (!Number.isFinite(delta)) {
    throw new RangeError('standing delta must be finite');
  }
  const neighbours = state.neighbours ?? [];
  const current = neighbours.find((neighbour) => neighbour.id === neighbourId);
  if (current === undefined) {
    return state;
  }
  const nextStanding = clampStanding(current.standing + Math.round(delta));
  const adjusted = {
    ...state,
    neighbours: neighbours.map((neighbour) =>
      neighbour.id === neighbourId
        ? {
            ...neighbour,
            standing: nextStanding,
            lastInteractionYearIndex: clock.yearIndex,
            lastInteractionDay: ((clock.day - 1) % DAYS_PER_CROP_YEAR) + 1,
          }
        : neighbour,
    ),
  };
  return mirrorNeighbourReputation(
    adjusted,
    neighbourId,
    nextStanding - current.standing,
    reason,
    clock,
  );
}

/**
 * Where a persisted complaint record came from.
 * Purpose: lets `respond_to_complaint` and the observation chain tell a filed
 * complaint apart from an event, causal, wildlife, security or spray complaint.
 */
export type ComplaintRecordSource =
  | 'event'
  | 'causal'
  | 'wildlife'
  | 'security'
  | 'spray'
  | 'filed';

/**
 * One durable, addressable complaint record: `id` is the caller's stable key or a
 * deterministic function of the persisted facts, so a filing can be answered and replayed.
 */
export interface ComplaintRecord {
  readonly id: string;
  readonly neighbourId: string;
  readonly kind: CommunityComplaintKind;
  readonly magnitude: number;
  readonly day: number;
  readonly yearIndex: number;
  readonly source: ComplaintRecordSource;
}

/** Bound on the per-neighbour complaint-record window kept in state. */
export const MAX_COMPLAINT_RECORDS_PER_NEIGHBOUR = 64;

/** Optional causal detail attached to a newly recorded complaint. */
export interface ComplaintDetail {
  readonly kind: CommunityComplaintKind;
  readonly magnitude?: number;
  /** Caller-owned stable key; a replay with the same key appends no record. */
  readonly recordKey?: string;
  /** Origin of the complaint; defaults to `causal`. */
  readonly source?: ComplaintRecordSource;
  /** Engine-computed standing delta override (escalated repeat filings). */
  readonly standingDelta?: number;
}

/** Published administrative fee for filing one complaint against a neighbour. */
export const COMPLAINT_FILING_FEE_CENTS = 100;

/** Prior filed complaints in the season at which a filing escalates. */
export const COMPLAINT_ESCALATION_COUNT = 3;

export type ComplaintHistoryBand = 'first' | 'repeat' | 'escalated';

/** Complaint-history band for terms escalation from the season count. */
export function complaintHistoryBand(
  priorFiledThisSeason: number,
): ComplaintHistoryBand {
  // A third complaint in the season is the escalation point (two priors).
  if (priorFiledThisSeason + 1 >= COMPLAINT_ESCALATION_COUNT) return 'escalated';
  if (priorFiledThisSeason >= 1) return 'repeat';
  return 'first';
}

/**
 * State-derived evidence citation for a farm-filed complaint.
 * Purpose: `file_complaint` must cite a real persisted record (notice, complaint
 * record, work order, field, event) or an automatic exposure the state can prove,
 * instead of accepting an unsupported assertion.
 */
export function complaintEvidenceCitation(
  state: {
    readonly notices?: readonly { readonly id?: string }[];
    readonly events?: readonly { readonly id?: string }[];
    readonly workOrders?: readonly { readonly id?: string }[];
    readonly fields?: readonly {
      readonly id?: string;
      readonly cropStand?: unknown;
    }[];
    readonly neighbours?: readonly NeighbourState[];
  },
  neighbour: NeighbourState,
  kind: CommunityComplaintKind,
  evidence?: string,
): { readonly ok: boolean; readonly source?: string; readonly code?: string } {
  if (evidence !== undefined && evidence.length > 0) {
    const pools: readonly (readonly { readonly id?: string }[] | undefined)[] = [
      state.notices,
      state.events,
      state.workOrders,
      state.fields,
    ];
    for (const pool of pools) {
      if ((pool ?? []).some((entry) => entry.id === evidence)) {
        return { ok: true, source: evidence };
      }
    }
    return { ok: false, code: 'EVIDENCE_NOT_FOUND' };
  }
  if (kind === 'drift' && neighbourIsDriftExposed(neighbour)) {
    return { ok: true, source: 'drift_exposure' };
  }
  if (
    kind === 'crop_damage' &&
    (state.fields ?? []).some((field) => field.cropStand !== undefined)
  ) {
    return { ok: true, source: 'field_crop_stand' };
  }
  return { ok: false, code: 'EVIDENCE_REQUIRED' };
}

/**
 * Deterministic complaint-record id.
 * Purpose: a replayed filing with the same source key resolves to the same id
 * and is refused by `recordNeighbourComplaint`, while a different kind,
 * magnitude, neighbour, day or year stays distinct.
 */
export function complaintRecordId(input: {
  readonly neighbourId: string;
  readonly kind: CommunityComplaintKind;
  readonly magnitude: number;
  readonly day: number;
  readonly yearIndex: number;
  readonly source: ComplaintRecordSource;
  readonly recordKey?: string;
}): string {
  if (input.recordKey !== undefined && input.recordKey.length > 0) {
    return input.recordKey;
  }
  return `COMPLAINT-${input.yearIndex}-${input.day}-${input.neighbourId}-${input.source}-${input.kind}-${input.magnitude}`;
}

/** Additive complaint log carried on a neighbour row. */
interface NeighbourComplaintLog {
  readonly complaintRecords?: readonly ComplaintRecord[];
}

/** Reads the bounded complaint log from one neighbour row. */
export function neighbourComplaintRecords(
  neighbour: NeighbourState,
): readonly ComplaintRecord[] {
  return (
    (neighbour as NeighbourState & NeighbourComplaintLog).complaintRecords ?? []
  );
}

/** All persisted complaint records across neighbours. */
export function complaintRecords(state: {
  readonly neighbours?: readonly NeighbourState[];
}): readonly ComplaintRecord[] {
  return (state.neighbours ?? []).flatMap(neighbourComplaintRecords);
}

/** Finds one persisted complaint record by its addressable id. */
export function findComplaintRecord(
  state: { readonly neighbours?: readonly NeighbourState[] },
  recordId: string,
): ComplaintRecord | undefined {
  if (recordId.length === 0) return undefined;
  return complaintRecords(state).find((record) => record.id === recordId);
}

/**
 * Removes one answered complaint record from its neighbour row.
 * Purpose: a responded record must not restore standing twice, exactly like a
 * consumed notice. Owner: community engine.
 */
export function consumeComplaintRecord<
  T extends { readonly neighbours?: readonly NeighbourState[] },
>(state: T, recordId: string): T {
  const neighbours = state.neighbours ?? [];
  if (
    !neighbours.some((neighbour) =>
      neighbourComplaintRecords(neighbour).some(
        (record) => record.id === recordId,
      ),
    )
  ) {
    return state;
  }
  return {
    ...state,
    neighbours: neighbours.map((neighbour) => {
      const records = neighbourComplaintRecords(neighbour);
      if (!records.some((record) => record.id === recordId)) return neighbour;
      return {
        ...neighbour,
        complaintRecords: records.filter((record) => record.id !== recordId),
      };
    }),
  };
}

/**
 * Complaint kind a persisted notice code represents, or null when the code
 * carries no kind (a generic `COMMUNITY_COMPLAINT` relies on its record).
 */
export function complaintKindForNoticeCode(
  code: string,
): CommunityComplaintKind | null {
  if (code === 'SPRAY_DRIFT_COMPLAINT') return 'drift';
  if (code === 'CROP_DAMAGE_COMPLAINT') return 'crop_damage';
  if (code === 'SECURITY_ALARM_COMPLAINT') return 'trespass';
  if (code === 'COMMUNITY_COMPLAINT') return null;
  if (!code.startsWith('COMPLAINT_')) return null;
  const name = code.slice('COMPLAINT_'.length).toLowerCase();
  return COMMUNITY_COMPLAINT_KINDS.find((kind) => kind === name) ?? null;
}

/**
 * Whether a persisted notice code is an outstanding complaint.
 * Purpose: one predicate for the response tool, the observation chain and the
 * alerts, so a `COMPLAINT_RESPONDED` notice is never offered for response again.
 */
export function isComplaintNoticeCode(code: string): boolean {
  return (
    code === 'COMMUNITY_COMPLAINT' || complaintKindForNoticeCode(code) !== null
  );
}

/**
 * Complaint kind from a persisted notice: its code first, then the kind named
 * in its message for generic `COMMUNITY_COMPLAINT` notices.
 */
export function complaintKindForNotice(notice: {
  readonly code?: string;
  readonly message?: string;
}): CommunityComplaintKind | null {
  const byCode = complaintKindForNoticeCode(notice.code ?? '');
  if (byCode !== null) return byCode;
  const message = notice.message ?? '';
  return (
    COMMUNITY_COMPLAINT_KINDS.find((kind) =>
      message.includes(`${kind} complaint`),
    ) ?? null
  );
}

/** Records a complaint against the farm from one neighbour. */
// @lat: [[enterprise-economics#Enterprise economics#Ancillary income]]
/**
 * Posts both sides of a custom-work standing outcome through the canonical
 * helpers. The caller supplies only the signed delta; both stores are written
 * in one state transition so quotes and neighbour terms cannot disagree.
 */
export function postCustomWorkStanding(
  state: FarmState,
  clientId: string,
  neighbourId: string,
  delta: number,
  reason: string,
  clock: SimClock = state.clock,
): FarmState {
  // The neighbour's `neighbour:<id>` key is written by
  // `adjustNeighbourStanding` itself, so skip the client write when it would
  // double-credit the same key.
  const withReputation =
    clientId === `neighbour:${neighbourId}`
      ? state
      : adjustReputation(state, clientId, delta, reason, clock);
  return adjustNeighbourStanding(
    withReputation,
    neighbourId,
    delta,
    clock,
    reason,
  );
}

/**
 * Mirrors an applied neighbour standing delta into the reputation graph so both
 * reads move by the same post-clamp amount.
 */
function mirrorNeighbourReputation<T>(
  state: T,
  neighbourId: string,
  delta: number,
  reason: string,
  clock: SimClock,
): T {
  if (delta === 0 || !('reputation' in (state as object))) return state;
  return recordCommunityReputation(
    state as unknown as FarmState,
    neighbourId,
    delta,
    reason,
    clock,
  ) as unknown as T;
}

export function recordNeighbourComplaint<
  T extends { readonly neighbours?: readonly NeighbourState[] },
>(state: T, neighbourId: string, clock: SimClock, detail?: ComplaintDetail): T {
  const magnitude = clampComplaintMagnitude(detail?.magnitude ?? 1);
  const record: ComplaintRecord | undefined =
    detail === undefined
      ? undefined
      : {
          id: complaintRecordId({
            neighbourId,
            kind: detail.kind,
            magnitude,
            day: clock.day,
            yearIndex: clock.yearIndex,
            source: detail.source ?? 'causal',
            ...(detail.recordKey === undefined
              ? {}
              : { recordKey: detail.recordKey }),
          }),
          neighbourId,
          kind: detail.kind,
          magnitude,
          day: clock.day,
          yearIndex: clock.yearIndex,
          source: detail.source ?? 'causal',
        };
  if (record !== undefined) {
    const target = findNeighbour(state, neighbourId);
    if (
      target !== undefined &&
      neighbourComplaintRecords(target).some(
        (existing) => existing.id === record.id,
      )
    ) {
      return state;
    }
  }
  const delta =
    detail === undefined
      ? -12
      : (detail.standingDelta ??
        complaintStandingDelta(detail.kind, magnitude));
  // `adjustNeighbourStanding` mirrors the applied (post-clamp) delta into the
  // reputation graph, so no second mirror is needed here.
  const mirrored = adjustNeighbourStanding(
    state,
    neighbourId,
    delta,
    clock,
    detail === undefined ? 'complaint' : `complaint: ${detail.kind}`,
  );
  const neighbours = mirrored.neighbours ?? [];
  return {
    ...mirrored,
    neighbours: neighbours.map((neighbour) => {
      if (neighbour.id !== neighbourId) return neighbour;
      const counted = { ...neighbour, complaints: neighbour.complaints + 1 };
      if (record === undefined) return counted;
      const records = [...neighbourComplaintRecords(counted), record].slice(
        -MAX_COMPLAINT_RECORDS_PER_NEIGHBOUR,
      );
      return { ...counted, complaintRecords: records };
    }),
  };
}

/** Compass bearing in degrees for a neighbour's labelled direction. */
export const NEIGHBOUR_BEARING_DEG: Readonly<
  Record<NeighbourState['bearing'], number>
> = { north: 0, east: 90, south: 180, west: 270 };

/** Published max distance (km) for a farm neighbour to be spray-adjacent. */
export const DRIFT_ADJACENT_FARM_MAX_DISTANCE_KM = 1.5;

const DRIFT_ADJACENT_TOWN_MAX_DISTANCE_KM = 3;

export const DRIFT_KIND_MAX_DISTANCE_KM: Readonly<
  Record<NeighbourKind, number>
> = {
  farm: DRIFT_ADJACENT_FARM_MAX_DISTANCE_KM,
  beekeeper: DRIFT_ADJACENT_FARM_MAX_DISTANCE_KM,
  water_body: DRIFT_ADJACENT_FARM_MAX_DISTANCE_KM,
  town: DRIFT_ADJACENT_TOWN_MAX_DISTANCE_KM,
  food_bank: DRIFT_ADJACENT_TOWN_MAX_DISTANCE_KM,
  coop: DRIFT_ADJACENT_TOWN_MAX_DISTANCE_KM,
};

export function neighbourWithinDriftDistance(
  neighbour: NeighbourState,
): boolean {
  return (
    neighbour.distanceKm <=
    (DRIFT_KIND_MAX_DISTANCE_KM[neighbour.kind] ??
      DRIFT_ADJACENT_FARM_MAX_DISTANCE_KM)
  );
}

/**
 * Whether a neighbour is exposed to spray drift from the farm.
 * Purpose: makes an adjacent farm a real drift party for any sprayed crop on
 * adjoining ground, not only beekeepers, water bodies, flagged sensitive crops
 * and same-crop farms. Owner: community engine. Sync: distance is the only
 * exposure gate; a crop match is a sensitivity weight in `driftComplaintRisk`,
 * and the drag/deposition geometry is owned by weather/crop-interventions.
 */
export function neighbourIsDriftExposed(
  neighbour: NeighbourState,
  sprayedCropId?: string,
): boolean {
  if (neighbour.kind === 'food_bank' || neighbour.kind === 'coop') return false;
  if (!neighbourWithinDriftDistance(neighbour)) return false;
  if (
    neighbour.kind === 'beekeeper' ||
    neighbour.kind === 'water_body' ||
    neighbour.waterBody ||
    neighbour.sensitiveCrop ||
    neighbour.kind === 'town'
  ) {
    return true;
  }
  // Any adjoining farm is drift-exposed regardless of the neighbour's own
  // crop: a corn neighbour sits downwind of a soybean pass just the same.
  // The sprayed crop only weights sensitivity inside the risk model.
  return (
    neighbour.kind === 'farm' &&
    (sprayedCropId === undefined || sprayedCropId.length > 0)
  );
}

export const WATER_SETBACK_NEIGHBOUR_ID = 'neighbour-creek';
export const WATER_SETBACK_MIN_DISTANCE_M = 30;

export function waterSetbackGate(
  state: FarmState,
  fieldId?: string,
): {
  readonly neighbourId: string | null;
  readonly distanceM: number | null;
  readonly requiredM: number;
  readonly violation: boolean;
  readonly code: 'WATER_SETBACK_VIOLATION' | null;
  readonly enablingTool: string | null;
} {
  const neighbours = state.neighbours ?? [];
  const neighbour =
    neighbours.find(
      (candidate) => candidate.id === WATER_SETBACK_NEIGHBOUR_ID,
    ) ??
    neighbours.find(
      (candidate) => candidate.kind === 'water_body' || candidate.waterBody,
    );
  const field =
    fieldId === undefined
      ? undefined
      : state.fields.find((candidate) => candidate.id === fieldId);
  // The water body's catalog geometry is authoritative. A field-level distance
  // is only a real breach when it is itself inside the 30 m gate; a 60 m
  // parcel placeholder must never shadow a closer (or farther) catalog water
  // body.
  const catalogDistanceM =
    neighbour === undefined ? null : neighbour.distanceKm * 1000;
  const fieldDistanceM = field?.distanceToWaterM ?? null;
  const fieldInsideGate =
    fieldDistanceM !== null && fieldDistanceM < WATER_SETBACK_MIN_DISTANCE_M;
  const distanceM = fieldInsideGate
    ? fieldDistanceM
    : (catalogDistanceM ?? fieldDistanceM);
  const violation =
    distanceM !== null && distanceM < WATER_SETBACK_MIN_DISTANCE_M;
  return {
    neighbourId: neighbour?.id ?? null,
    distanceM,
    requiredM: WATER_SETBACK_MIN_DISTANCE_M,
    violation,
    code: violation ? 'WATER_SETBACK_VIOLATION' : null,
    enablingTool: violation ? 'set_field_setbacks' : null,
  };
}

/**
 * Directional alignment used when wind direction is unknown.
 * Purpose: an unknown direction must not be treated as perfectly downwind;
 * half weight is the neutral expectation between full alignment and none.
 * Owner: community engine. Sync: bounded within the 0..1 alignment range.
 */
export const UNKNOWN_WIND_ALIGNMENT = 0.5;

/**
 * Fraction of drift risk left after a planned spray buffer, bounded at a 50%
 * reduction; advisory only, as `bufferMet` remains the hard gate.
 */
export function driftBufferMitigationFactor(
  bufferM: number,
  distanceM: number,
): number {
  if (!Number.isFinite(bufferM) || bufferM <= 0) return 1;
  const distance = Number.isFinite(distanceM) && distanceM > 0 ? distanceM : 1;
  return 1 - 0.5 * Math.min(1, bufferM / distance);
}

/**
 * One neighbour's drift vector relative to a field source point. Purpose: the
 * complaint settlement geometry and the risk readout must project the same
 * neighbour placement, so they can never judge opposite sides of the farm.
 * Owner: community engine. Sync: catalogue distanceKm/bearing are field-relative.
 */
export interface NeighbourDriftGeometry {
  readonly distanceM: number;
  readonly distanceKm: number;
  readonly bearingDeg: number;
  readonly targetM: { readonly xM: number; readonly yM: number };
}

export function neighbourDriftGeometry(
  neighbour: NeighbourState,
  sourceM: { readonly xM: number; readonly yM: number } = { xM: 0, yM: 0 },
): NeighbourDriftGeometry {
  const bearingDeg =
    NEIGHBOUR_BEARING_DEG[neighbour.bearing] ?? NEIGHBOUR_BEARING_DEG.north;
  const distanceM = Math.max(0, neighbour.distanceKm * 1000);
  const bearingRad = (bearingDeg * Math.PI) / 180;
  return {
    distanceM,
    distanceKm: distanceM / 1000,
    bearingDeg,
    targetM: {
      xM: sourceM.xM + Math.sin(bearingRad) * distanceM,
      yM: sourceM.yM + Math.cos(bearingRad) * distanceM,
    },
  };
}

/**
 * Continuous drift risk over wind speed, direction, neighbour geometry and an
 * optional planned spray buffer. Purpose: the risk readout must move with the
 * mitigation the agent is planning; buffer compliance itself is still the
 * label gate's decision, never this advisory number's. Owner: community engine.
 * Sync: neighbour placement is shared with `applySprayDriftComplaints` through
 * `neighbourDriftGeometry`, and wind direction is meteorological ("from").
 */
export function driftComplaintRisk(
  state: { readonly neighbours?: readonly NeighbourState[] },
  weather?: {
    readonly windMs?: number;
    readonly windDirectionDeg?: number;
  },
  sprayedCropId?: string,
  bufferM = 0,
  sourceM: { readonly xM: number; readonly yM: number } = { xM: 0, yM: 0 },
): number {
  const neighbours = state.neighbours ?? [];
  if (neighbours.length === 0) return 0;
  const windMs = weather?.windMs ?? 0;
  const windDirectionDeg = weather?.windDirectionDeg;
  const downwindDeg =
    windDirectionDeg === undefined
      ? null
      : downwindBearingDeg(windDirectionDeg);
  const windFactor = Math.max(0, Math.min(1.5, windMs / 5));
  let risk = 0;
  for (const neighbour of neighbours) {
    if (!neighbourIsDriftExposed(neighbour, sprayedCropId)) continue;
    const geometry = neighbourDriftGeometry(neighbour, sourceM);
    const baseSensitivity =
      neighbour.kind === 'water_body' || neighbour.waterBody
        ? 1
        : neighbour.sensitiveCrop || neighbour.kind === 'beekeeper'
          ? 0.9
          : neighbour.kind === 'town'
            ? 0.5
            : 0.7;
    // A same-crop adjoining farm is fully sensitive; a different-crop farm is
    // still exposed (NF-14) but weighted down since the deposition is less
    // damaging to its own stand.
    const cropMatch =
      sprayedCropId === undefined ||
      neighbour.cropId === undefined ||
      neighbour.cropId === sprayedCropId;
    const sensitivity = cropMatch ? baseSensitivity : baseSensitivity * 0.75;
    const proximity = 1 / (1 + geometry.distanceKm * geometry.distanceKm);
    let alignment = UNKNOWN_WIND_ALIGNMENT;
    if (downwindDeg !== null) {
      const delta = ((geometry.bearingDeg - downwindDeg + 540) % 360) - 180;
      alignment = Math.max(0, Math.cos((delta * Math.PI) / 180));
    }
    const bufferFactor = driftBufferMitigationFactor(
      bufferM,
      geometry.distanceM,
    );
    risk +=
      0.6 *
      sensitivity *
      proximity *
      (0.4 + 0.6 * windFactor) *
      alignment *
      bufferFactor;
  }
  return Math.min(0.9, Math.round(risk * 1000) / 1000);
}

// @lat: [[compliance-trade#Compliance and trade integrity#Application label checks]]
/** Published continuous drift-risk tolerance above which a spray must hold. */
/** Mirrors the single tolerance authority owned by application-constraints. */
export const SPRAY_DRIFT_RISK_TOLERANCE = DRIFT_RISK_TOLERANCE;

// @lat: [[compliance-trade#Compliance and trade integrity#Perception schemas and observation]]
/** Hold-or-proceed decision from the continuous drift risk and its tolerance. */
export function sprayDriftDecision(risk: number): {
  readonly decision: 'HOLD' | 'PROCEED';
  readonly tolerance: number;
  readonly risk: number;
} {
  const bounded = Number.isFinite(risk) ? Math.max(0, Math.min(1, risk)) : 1;
  const decision = applicationSprayDriftDecision({
    risk: bounded,
    tolerance: SPRAY_DRIFT_RISK_TOLERANCE,
  });
  return {
    decision: decision.proceed ? 'PROCEED' : 'HOLD',
    tolerance: decision.tolerance,
    risk: decision.risk,
  };
}

/** One persisted drift->complaint->standing->price chain for a drift complaint. */
export interface DriftComplaintChain {
  readonly neighbourId: string;
  readonly risk: number;
  readonly magnitude: number;
  readonly standingDelta: number;
  readonly standing: number;
  /** Buyer-terms multiplier read from the persisted post-complaint standing. */
  readonly termsMultiplier: number;
}

/**
 * Records a drift complaint as one persisted chain (risk in, standing debit
 * persisted, buyer-terms multiplier out) so the legs cannot diverge; null when the
 * neighbour is unknown or not drift-exposed.
 */
export function recordDriftComplaint(
  state: FarmState,
  neighbourId: string,
  weather: { readonly windMs?: number; readonly windDirectionDeg?: number },
  sprayedCropId: string | undefined,
  clock: SimClock,
  magnitude?: number,
  sourceM?: { readonly xM: number; readonly yM: number },
  recordKey?: string,
): { readonly state: FarmState; readonly chain: DriftComplaintChain } | null {
  const neighbour = findNeighbour(state, neighbourId);
  if (neighbour === undefined) return null;
  if (!neighbourIsDriftExposed(neighbour, sprayedCropId)) return null;
  const risk = driftComplaintRisk(
    { neighbours: [neighbour] },
    weather,
    sprayedCropId,
    0,
    sourceM,
  );
  const effectiveMagnitude = magnitude ?? 0.5 + risk;
  return recordDriftComplaintAtMagnitude(
    state,
    neighbourId,
    effectiveMagnitude,
    weather,
    sprayedCropId,
    clock,
    sourceM,
    recordKey,
  );
}

/**
 * Extra magnitude per prior spray complaint at the same neighbour. Purpose: a
 * season of repeated drift is materially worse than one isolated incident.
 */
export const DRIFT_COMPLAINT_REPEAT_ESCALATION = 0.5;

/**
 * Files a drift complaint chain at a caller-derived magnitude. Purpose: a
 * spray call site that already measured exposure keeps its exact standing
 * delta while the neighbour standing and buyer terms still come from the one
 * persisted chain. Owner: community engine. Sync: null when the neighbour is
 * unknown or not drift-exposed; notices stay with the filing call site.
 */
export function recordDriftComplaintAtMagnitude(
  state: FarmState,
  neighbourId: string,
  magnitude: number,
  weather: { readonly windMs?: number; readonly windDirectionDeg?: number },
  sprayedCropId: string | undefined,
  clock: SimClock,
  sourceM?: { readonly xM: number; readonly yM: number },
  recordKey?: string,
): { readonly state: FarmState; readonly chain: DriftComplaintChain } | null {
  const neighbour = findNeighbour(state, neighbourId);
  if (neighbour === undefined) return null;
  if (!neighbourIsDriftExposed(neighbour, sprayedCropId)) return null;
  const risk = driftComplaintRisk(
    { neighbours: [neighbour] },
    weather,
    sprayedCropId,
    0,
    sourceM,
  );
  const priorSprayComplaints = neighbourComplaintRecords(neighbour).filter(
    (record) => record.source === 'spray',
  ).length;
  const effectiveMagnitude = clampComplaintMagnitude(
    magnitude + DRIFT_COMPLAINT_REPEAT_ESCALATION * priorSprayComplaints,
  );
  const standingDelta = complaintStandingDelta('drift', effectiveMagnitude);
  const spraySequence = priorSprayComplaints + 1;
  const next = recordNeighbourComplaint(state, neighbourId, clock, {
    kind: 'drift',
    magnitude: effectiveMagnitude,
    source: 'spray',
    recordKey:
      recordKey !== undefined && recordKey.length > 0
        ? recordKey
        : `COMPLAINT-SPRAY-${neighbourId}-${clock.yearIndex}-${clock.day}-${spraySequence}`,
  });
  const standing =
    findNeighbour(next, neighbourId)?.standing ?? neighbour.standing;
  return {
    state: next,
    chain: {
      neighbourId,
      risk,
      magnitude: effectiveMagnitude,
      standingDelta,
      standing,
      termsMultiplier: communityStandingMultiplier(standing),
    },
  };
}

/** Returns the neighbour most exposed to a drift complaint. */
export function nearestSensitiveNeighbour(state: {
  readonly neighbours?: readonly NeighbourState[];
}): NeighbourState | undefined {
  return [...(state.neighbours ?? [])]
    .filter((neighbour) => neighbourIsDriftExposed(neighbour))
    .sort(
      (left, right) =>
        left.distanceKm - right.distanceKm ||
        compareCodeUnits(left.id, right.id),
    )[0];
}

/**
 * The drift-exposed neighbour a spray pass actually reaches. Purpose: the
 * field-level label gate and the spray standing price must judge the spray
 * against the neighbour the wind is carrying it toward (and, without wind,
 * the crop-matched neighbour), not only the farm-global nearest one, which is
 * the creek regardless of wind. Owner: community engine. Sync: wind direction
 * is meteorological ("from"), the bearer of `downwindBearingDeg`.
 */
export function sensitiveNeighbourForSpray(
  state: { readonly neighbours?: readonly NeighbourState[] },
  options?: {
    readonly windDirectionDeg?: number;
    readonly maxOffsetDeg?: number;
    readonly sprayedCropId?: string;
  },
): NeighbourState | undefined {
  const exposed = (state.neighbours ?? []).filter((neighbour) =>
    neighbourIsDriftExposed(neighbour, options?.sprayedCropId),
  );
  if (exposed.length === 0) return undefined;
  const byDistance = [...exposed].sort(
    (left, right) =>
      left.distanceKm - right.distanceKm || compareCodeUnits(left.id, right.id),
  );
  const wind = options?.windDirectionDeg;
  if (wind !== undefined && Number.isFinite(wind)) {
    const maxOffset = options?.maxOffsetDeg ?? 45;
    const downwind = byDistance.filter(
      (neighbour) =>
        bearingAlignmentDeg(
          wind,
          NEIGHBOUR_BEARING_DEG[neighbour.bearing] ??
            NEIGHBOUR_BEARING_DEG.north,
        ) <= maxOffset,
    );
    if (downwind.length > 0) return downwind[0];
  }
  const crop = options?.sprayedCropId;
  if (crop !== undefined && crop.length > 0) {
    const sameCrop = byDistance.find((neighbour) => neighbour.cropId === crop);
    if (sameCrop !== undefined) return sameCrop;
  }
  return byDistance[0];
}

/** Crop ids currently standing in the state's fields. */
function activeFieldCropIds(state: unknown): readonly string[] {
  const fields =
    (
      state as {
        readonly fields?: readonly {
          readonly cropStand?: { readonly cropId?: string };
        }[];
      }
    ).fields ?? [];
  const crops = new Set<string>();
  for (const field of fields) {
    const cropId = field.cropStand?.cropId;
    if (typeof cropId === 'string' && cropId.length > 0) crops.add(cropId);
  }
  return [...crops];
}

/**
 * Nearest drift-exposed neighbour, preferring a farm growing one of the crops
 * standing in the farm's fields so the adjacent crop-matched farm can be the
 * drift party instead of always landing on the nearest water body.
 */
export function nearestDriftExposedNeighbour(
  state: {
    readonly neighbours?: readonly NeighbourState[];
    readonly fields?: readonly {
      readonly cropStand?: { readonly cropId?: string };
    }[];
  },
  sprayedCropIds?: readonly string[],
): NeighbourState | undefined {
  const byDistance = (left: NeighbourState, right: NeighbourState) =>
    left.distanceKm - right.distanceKm || compareCodeUnits(left.id, right.id);
  const exposed = [...(state.neighbours ?? [])].filter((neighbour) =>
    neighbourIsDriftExposed(neighbour),
  );
  const crops = sprayedCropIds ?? activeFieldCropIds(state);
  const cropMatched = exposed
    .filter(
      (neighbour) =>
        neighbour.kind === 'farm' &&
        neighbour.cropId !== undefined &&
        crops.includes(neighbour.cropId),
    )
    .sort(byDistance)[0];
  if (cropMatched !== undefined) return cropMatched;
  const adjacentFarm = exposed
    .filter((neighbour) => neighbour.kind === 'farm')
    .sort(byDistance)[0];
  return adjacentFarm ?? exposed.sort(byDistance)[0];
}

/**
 * Nearest land neighbour to a damaged field, excluding water bodies and
 * preferring a farm that grows the damaged field's crop.
 */
function nearestCropAdjacentNeighbour(
  state: {
    readonly neighbours?: readonly NeighbourState[];
    readonly fields?: readonly {
      readonly id?: string;
      readonly cropStand?: { readonly cropId?: string };
    }[];
  },
  fieldId?: string,
): NeighbourState | undefined {
  const byDistance = (left: NeighbourState, right: NeighbourState) =>
    left.distanceKm - right.distanceKm || compareCodeUnits(left.id, right.id);
  const fields = state.fields ?? [];
  const field =
    fieldId === undefined
      ? undefined
      : fields.find((candidate) => candidate.id === fieldId);
  const cropId = field?.cropStand?.cropId;
  const land = [...(state.neighbours ?? [])].filter(
    (neighbour) => neighbour.kind !== 'water_body' && !neighbour.waterBody,
  );
  const cropMatchedFarm = land
    .filter(
      (neighbour) =>
        neighbour.kind === 'farm' &&
        cropId !== undefined &&
        neighbour.cropId === cropId,
    )
    .sort(byDistance)[0];
  if (cropMatchedFarm !== undefined) return cropMatchedFarm;
  const farm = land
    .filter((neighbour) => neighbour.kind === 'farm')
    .sort(byDistance)[0];
  return (
    farm ??
    land.sort(byDistance)[0] ??
    nearestSensitiveNeighbour(state) ??
    (state.neighbours ?? [])[0]
  );
}

export { neighbourReputationKey } from './reputation.ts';

/** Clamp standing. */
function clampStanding(standing: number): number {
  if (!Number.isFinite(standing)) return COMMUNITY_DEFAULT_STANDING;
  return Math.max(
    COMMUNITY_MIN_STANDING,
    Math.min(COMMUNITY_MAX_STANDING, Math.round(standing)),
  );
}

/** Alias for callers that prefer the shorter verb. */
export const recordComplaint = recordNeighbourComplaint;

/** Maps a community event id to the complaint kind it represents. */
export function complaintKindForEvent(
  eventId: string,
): CommunityComplaintKind | null {
  switch (eventId) {
    case 'neighbour_drift_complaint':
      return 'drift';
    case 'neighbour_odour_complaint':
      return 'odour';
    case 'neighbour_runoff_complaint':
      return 'runoff';
    case 'neighbour_noise_complaint':
      return 'noise';
    case 'trespass':
    case 'neighbour_trespass_complaint':
      return 'trespass';
    case 'crop_damage':
    case 'neighbour_crop_damage_complaint':
      return 'crop_damage';
    default:
      return null;
  }
}

/** Chooses the neighbour most exposed to a given complaint kind. */
function complaintTargetForKind(
  state: {
    readonly neighbours?: readonly NeighbourState[];
    readonly fields?: readonly {
      readonly id?: string;
      readonly cropStand?: { readonly cropId?: string };
    }[];
  },
  kind: CommunityComplaintKind,
  options?: {
    readonly fieldId?: string;
    readonly sprayedCropIds?: readonly string[];
  },
): NeighbourState | undefined {
  const neighbours = state.neighbours ?? [];
  const byDistance = (left: NeighbourState, right: NeighbourState) =>
    left.distanceKm - right.distanceKm || compareCodeUnits(left.id, right.id);
  if (kind === 'noise') {
    const town = [...neighbours]
      .filter((neighbour) => neighbour.kind === 'town')
      .sort(byDistance)[0];
    return town ?? nearestSensitiveNeighbour(state) ?? neighbours[0];
  }
  if (kind === 'trespass') {
    const close = [...neighbours]
      .filter(
        (neighbour) => neighbour.kind === 'farm' || neighbour.kind === 'town',
      )
      .sort(byDistance)[0];
    return close ?? neighbours[0];
  }
  if (kind === 'drift') {
    return (
      nearestDriftExposedNeighbour(state, options?.sprayedCropIds) ??
      neighbours[0]
    );
  }
  if (kind === 'runoff') {
    const water = [...neighbours]
      .filter(
        (neighbour) =>
          (neighbour.kind === 'water_body' || neighbour.waterBody) &&
          neighbourWithinDriftDistance(neighbour),
      )
      .sort(byDistance)[0];
    return water ?? nearestSensitiveNeighbour(state) ?? neighbours[0];
  }
  if (kind === 'crop_damage') {
    return (
      nearestCropAdjacentNeighbour(state, options?.fieldId) ?? neighbours[0]
    );
  }
  return nearestSensitiveNeighbour(state) ?? neighbours[0];
}

/** Structural view of the nuisance state a nightly complaint can arise from. */
interface NuisanceStateView {
  readonly fields?: readonly {
    readonly soilClass?: string;
    readonly soil?: SoilState;
    readonly cropStand?: unknown;
    readonly residueKgHa?: number;
    readonly rainMmLast24h?: number;
    readonly erosionLossKgHa?: number;
    readonly phosphorusStratification?: number;
  }[];
  readonly workOrders?: readonly {
    readonly operation: string;
    readonly status: string;
  }[];
  readonly extendedSystems?: {
    readonly waste?: {
      readonly spills?: readonly { readonly day?: number }[];
    };
    readonly compliance?: {
      readonly violations?: readonly { readonly kind: string }[];
    };
    readonly incidents?: readonly {
      readonly kind: string;
      readonly status: string;
    }[];
  };
}

/** Event runoff P+K (kg/ha) above which a rain event can trigger a complaint. */
const RUNOFF_COMPLAINT_EVENT_THRESHOLD_KGHA = 0.05;

/**
 * Rain-driven P/K runoff loss for the fields that actually received rain.
 * Purpose: the runoff complaint follows real water movement rather than the
 * annual erosion rate, so a dry week cannot complain and cover/tillage shift
 * the event transport.
 */
function eventRunoffLossKgHa(fields: NuisanceStateView['fields']): {
  readonly totalKgHa: number;
  readonly erodingFields: number;
} {
  let totalKgHa = 0;
  let erodingFields = 0;
  for (const field of fields ?? []) {
    if (field.soil === undefined) continue;
    const rainMm = field.rainMmLast24h ?? 0;
    if (rainMm <= 0) continue;
    const runoff = runoffForField({
      field: {
        soilClass: field.soilClass ?? 'loam',
        soil: field.soil,
        ...(field.cropStand === undefined
          ? {}
          : { cropStand: field.cropStand }),
        ...(field.residueKgHa === undefined
          ? {}
          : { residueKgHa: field.residueKgHa }),
      },
      precipMm: rainMm,
    });
    const loss = runoff.phosphorusKgHa + runoff.potassiumKgHa;
    if (loss > 0) {
      totalKgHa += loss;
      erodingFields += 1;
    }
  }
  return { totalKgHa, erodingFields };
}

/** Derives complaint kinds from real nightly nuisance state, never a coin flip. */
function causalComplaintSignals(state: unknown): readonly ComplaintDetail[] {
  const view = state as NuisanceStateView;
  const violations = view.extendedSystems?.compliance?.violations ?? [];
  const incidents = view.extendedSystems?.incidents ?? [];
  const workOrders = view.workOrders ?? [];
  const signals: ComplaintDetail[] = [];
  const spillCount = view.extendedSystems?.waste?.spills?.length ?? 0;
  const manureViolations = violations.filter((violation) =>
    violation.kind.startsWith('manure_'),
  ).length;
  if (spillCount > 0 || manureViolations > 0) {
    signals.push({
      kind: 'odour',
      magnitude: Math.min(1.5, 0.6 + 0.2 * (spillCount + manureViolations)),
    });
  }
  const runoffEvent = eventRunoffLossKgHa(view.fields);
  const runoffViolations = violations.filter(
    (violation) => violation.kind === 'manure_runoff',
  ).length;
  if (
    runoffEvent.totalKgHa >= RUNOFF_COMPLAINT_EVENT_THRESHOLD_KGHA ||
    runoffViolations > 0
  ) {
    signals.push({
      kind: 'runoff',
      magnitude: Math.min(
        1.5,
        0.5 +
          0.2 * (runoffEvent.erodingFields + runoffViolations) +
          0.3 * Math.min(1, runoffEvent.totalKgHa),
      ),
    });
  }
  const nightWork = workOrders.some(
    (order) =>
      (order.operation === 'harvest' ||
        order.operation === 'till' ||
        order.operation === 'mow_forage') &&
      order.status !== 'cancelled' &&
      order.status !== 'complete' &&
      order.status !== 'failed',
  );
  if (nightWork) signals.push({ kind: 'noise', magnitude: 0.7 });
  if (
    incidents.some(
      (incident) =>
        incident.kind === 'animal_escape' && incident.status === 'open',
    )
  ) {
    signals.push({ kind: 'trespass', magnitude: 0.8 });
  }
  const sprayViolations = violations.filter((violation) =>
    violation.kind.startsWith('spray_'),
  ).length;
  if (sprayViolations > 0) {
    signals.push({
      kind: 'drift',
      magnitude: Math.min(1.5, 0.6 + 0.2 * sprayViolations),
    });
  }
  return signals;
}

/** Nightly state seams used by wildlife and security complaint detection. */
interface NightComplaintStateView {
  readonly fields?: readonly {
    readonly id: string;
    readonly acres: number;
    readonly wildlife?: unknown;
  }[];
  readonly extendedSystems?: {
    readonly security?: {
      readonly alarms?: readonly {
        readonly id: string;
        readonly siteId: string;
        readonly investigated?: boolean;
      }[];
    };
  };
}

/** Bounded, deterministic crop-damage complaints from fresh wildlife pressure. */
function wildlifeCropDamageNightSignals(
  state: unknown,
  clock: SimClock,
): readonly {
  readonly kind: 'crop_damage';
  readonly fieldId: string;
  readonly pressure: number;
}[] {
  const fields = ((state as NightComplaintStateView).fields ??
    []) as Parameters<typeof wildlifeCropDamageComplaint>[0][];
  const signals = fields
    .map((field) => wildlifeCropDamageComplaint(field, clock))
    .filter(
      (
        signal,
      ): signal is NonNullable<
        ReturnType<typeof wildlifeCropDamageComplaint>
      > => signal !== null,
    )
    .sort(
      (left, right) =>
        right.pressure - left.pressure ||
        compareCodeUnits(left.fieldId, right.fieldId),
    );
  return signals.slice(0, MAX_WILDLIFE_CROP_DAMAGE_COMPLAINTS_PER_NIGHT);
}

/** Bounded trespass complaints and standing credits from nightly alarm state. */
function securityAlarmNightSignals(state: unknown): readonly {
  readonly alarmId: string;
  readonly investigated: boolean;
  readonly magnitude: number;
}[] {
  const alarms =
    (state as NightComplaintStateView).extendedSystems?.security?.alarms ?? [];
  const open = alarms.filter((alarm) => alarm.investigated !== true);
  const investigated = alarms.filter((alarm) => alarm.investigated === true);
  return [
    ...open.slice(0, MAX_SECURITY_ALARM_COMPLAINTS_PER_NIGHT).map((alarm) => ({
      alarmId: alarm.id,
      investigated: false,
      magnitude: SECURITY_ALARM_COMPLAINT_MAGNITUDE,
    })),
    ...investigated
      .slice(0, MAX_SECURITY_ALARM_COMPLAINTS_PER_NIGHT)
      .map((alarm) => ({
        alarmId: alarm.id,
        investigated: true,
        magnitude: SECURITY_ALARM_COMPLAINT_MAGNITUDE,
      })),
  ];
}

/** Applies bounded neighbour standing effects for one security alarm. */
function applySecurityAlarmCommunityEffect<
  T extends { readonly neighbours?: readonly NeighbourState[] },
>(
  state: T,
  signal: {
    readonly alarmId: string;
    readonly magnitude: number;
    readonly recordKey?: string;
  },
  clock: SimClock,
): T {
  const target = complaintTargetForKind(state, 'trespass');
  if (target === undefined) return state;
  return recordNeighbourComplaint(state, target.id, clock, {
    kind: 'trespass',
    magnitude: signal.magnitude,
    source: 'security',
    ...(signal.recordKey === undefined ? {} : { recordKey: signal.recordKey }),
  });
}

/** Applies a bounded standing credit when an alarm was investigated. */
function applySecurityAlarmInvestigationEffect<
  T extends { readonly neighbours?: readonly NeighbourState[] },
>(state: T, clock: SimClock): T {
  const target = complaintTargetForKind(state, 'trespass');
  if (target === undefined) return state;
  return adjustNeighbourStanding(
    state,
    target.id,
    SECURITY_ALARM_INVESTIGATION_STANDING_DELTA,
    clock,
  );
}

/** Structured complaint chain projected from notices for observation reads. */
export function complaintChain(state: {
  readonly neighbours?: readonly NeighbourState[];
  readonly notices?: readonly {
    readonly id: string;
    readonly day?: number;
    readonly yearIndex?: number;
    readonly code?: string;
    readonly message?: string;
    readonly neighbourId?: string;
  }[];
}): readonly {
  readonly id: string;
  readonly code: string;
  readonly kind: CommunityComplaintKind;
  readonly source: 'event' | 'causal' | 'wildlife' | 'security' | 'spray';
  readonly neighbourId?: string;
  readonly day: number;
  readonly yearIndex: number;
  readonly standingDelta: number;
  /** The notice text the player was shown when the complaint was filed. */
  readonly reportedText: string | null;
  /** Magnitude band the complaint record carries, when one was recorded. */
  readonly evidenceBand: 'low' | 'medium' | 'high' | null;
}[] {
  const allRecords = (state.neighbours ?? []).flatMap(
    neighbourComplaintRecords,
  );
  const recordsById = new Map(
    allRecords.map((record) => [record.id, record] as const),
  );
  return (state.notices ?? [])
    .filter((notice) => isComplaintNoticeCode(notice.code ?? ''))
    .map((notice) => {
      const code = notice.code ?? '';
      const codeKind: CommunityComplaintKind =
        code === 'CROP_DAMAGE_COMPLAINT'
          ? 'crop_damage'
          : code === 'SECURITY_ALARM_COMPLAINT'
            ? 'trespass'
            : code === 'SPRAY_DRIFT_COMPLAINT'
              ? 'drift'
              : (COMMUNITY_COMPLAINT_KINDS.find((candidate) =>
                  code.includes(candidate.toUpperCase()),
                ) ?? 'odour');
      const noticeSource = (candidate: ComplaintRecord): boolean =>
        code !== 'SPRAY_DRIFT_COMPLAINT' || candidate.source === 'spray';
      const record =
        recordsById.get(notice.id) ??
        (notice.neighbourId === undefined
          ? undefined
          : allRecords.find(
              (candidate) =>
                candidate.neighbourId === notice.neighbourId &&
                candidate.kind === codeKind &&
                candidate.day === (notice.day ?? 0) &&
                candidate.yearIndex === (notice.yearIndex ?? 0) &&
                noticeSource(candidate),
            ));
      const kind = record?.kind ?? codeKind;
      const source =
        record?.source ??
        (code === 'CROP_DAMAGE_COMPLAINT'
          ? ('wildlife' as const)
          : code === 'SECURITY_ALARM_COMPLAINT'
            ? ('security' as const)
            : code === 'SPRAY_DRIFT_COMPLAINT'
              ? ('spray' as const)
              : notice.id.includes('CAUSAL')
                ? ('causal' as const)
                : ('event' as const));
      return {
        id: notice.id,
        code,
        kind,
        source:
          source === 'filed'
            ? ('event' as const)
            : (source as
                | 'event'
                | 'causal'
                | 'wildlife'
                | 'security'
                | 'spray'),
        ...(notice.neighbourId === undefined
          ? {}
          : { neighbourId: notice.neighbourId }),
        day: notice.day ?? 0,
        yearIndex: notice.yearIndex ?? 0,
        standingDelta: complaintStandingDelta(kind, record?.magnitude ?? 1),
        reportedText: notice.message ?? null,
        evidenceBand: complaintEvidenceBand(record?.magnitude),
      };
    });
}

/** Coarse confidence band for a recorded complaint magnitude. */
export function complaintEvidenceBand(
  magnitude: number | undefined,
): 'low' | 'medium' | 'high' | null {
  if (magnitude === undefined || !Number.isFinite(magnitude)) return null;
  if (magnitude < 0.75) return 'low';
  if (magnitude < 1.25) return 'medium';
  return 'high';
}

/** Zeroed-or-live community observation block for read helpers. */
export function communityObservationBlock(state: {
  readonly neighbours?: readonly NeighbourState[];
  readonly notices?: readonly {
    readonly id: string;
    readonly day?: number;
    readonly yearIndex?: number;
    readonly code?: string;
    readonly message?: string;
  }[];
  readonly extendedSystems?: {
    readonly foodBank?: FoodBankIntakeState;
    readonly communityEquipmentLoans?: readonly {
      readonly id: string;
      readonly machineId: string;
      readonly neighbourId: string;
      readonly direction: 'lend' | 'borrow';
      readonly condition: number;
      readonly dueDay: number;
      readonly yearIndex: number;
      readonly status: 'on_loan' | 'returned';
    }[];
  };
}): {
  readonly averageStanding: number;
  readonly band: CommunityStandingBand;
  readonly complaintChain: ReturnType<typeof complaintChain>;
  readonly complaintKinds: readonly CommunityComplaintKind[];
  readonly standingEconomics: {
    readonly neutralStanding: number;
    readonly navCentsPerPoint: number;
    readonly saleMultiplierPerPoint: number;
    readonly termsMultiplierPerPoint: number;
    readonly leaseBidMultiplierPerPoint: number;
  };
  readonly coopPremium: {
    readonly band: CommunityStandingBand;
    readonly minStanding: number;
    readonly currentStanding: number | null;
    readonly eligible: boolean;
  };
  readonly neighbourCount: number;
  readonly donationCount: number;
  readonly intakeRemainingUnits: number | null;
  /** Published donation outlet rules: eligible kinds and the town reach cap. */
  readonly donationRules: {
    readonly kinds: readonly NeighbourKind[];
    readonly townMaxDistanceKm: number;
  };
  /** Tool that starts the donation outlet from this observation block. */
  readonly donationEnablingTool: 'donate';
  /** Daily intake window, or null when no food-bank seam is open. */
  readonly intake: {
    readonly dailyCapUnits: number;
    readonly remainingUnits: number;
    readonly remainingUnitsByNeighbour?: Readonly<Record<string, number>>;
    readonly resetYearIndex: number;
    readonly resetDay: number;
  } | null;
  /** Equipment loans on the books (lent and borrowed). */
  readonly equipmentLoans: readonly {
    readonly id: string;
    readonly machineId: string;
    readonly neighbourId: string;
    readonly direction: 'lend' | 'borrow';
    readonly condition: number;
    readonly dueDay: number;
    readonly yearIndex: number;
    readonly status: 'on_loan' | 'returned';
  }[];
  /** Itemized standing ledger rows: one per neighbour with priced standing. */
  readonly standingLedger: readonly {
    readonly id: string;
    readonly name: string;
    readonly kind: NeighbourKind;
    readonly standing: number;
    readonly pricedStanding: number;
    readonly donatedPoints: number;
    readonly band: CommunityStandingBand;
    readonly complaints: number;
    readonly distanceKm: number;
  }[];
} {
  const intake = state.extendedSystems?.foodBank;
  const report = communityReport(state);
  return {
    averageStanding: averageCommunityStanding(state),
    band: communityStandingBand(averageCommunityStanding(state)),
    complaintChain: complaintChain(state),
    complaintKinds: [...COMMUNITY_COMPLAINT_KINDS],
    standingEconomics: report.standingEconomics,
    coopPremium: report.coopPremium,
    neighbourCount: (state.neighbours ?? []).length,
    donationCount: report.donationCount,
    intakeRemainingUnits: intake?.remainingUnits ?? null,
    donationRules: {
      kinds: [...DONATION_COUNTERPARTY_KINDS],
      townMaxDistanceKm: TOWN_DONATION_MAX_DISTANCE_KM,
    },
    donationEnablingTool: 'donate',
    intake:
      intake === undefined
        ? null
        : {
            dailyCapUnits: intake.dailyCapUnits,
            remainingUnits: intake.remainingUnits,
            ...(intake.remainingUnitsByNeighbour === undefined
              ? {}
              : {
                  remainingUnitsByNeighbour: intake.remainingUnitsByNeighbour,
                }),
            resetYearIndex: intake.resetYearIndex,
            resetDay: intake.resetDay,
          },
    equipmentLoans: state.extendedSystems?.communityEquipmentLoans ?? [],
    standingLedger: communityReport(state).neighbours.map((neighbour) => ({
      id: neighbour.id,
      name: neighbour.name,
      kind: neighbour.kind,
      standing: neighbour.standing,
      pricedStanding: neighbour.pricedStanding,
      donatedPoints: neighbour.donatedPoints,
      band: neighbour.band,
      complaints: neighbour.complaints,
      distanceKm: neighbour.distanceKm,
    })),
  };
}

/** Counts season-to-date complaints of one kind and source across neighbours. */
function complaintsFiledThisSeason(
  state: { readonly neighbours?: readonly NeighbourState[] },
  kind: CommunityComplaintKind,
  source: ComplaintRecordSource,
  clock: SimClock,
): number {
  return (state.neighbours ?? [])
    .flatMap(neighbourComplaintRecords)
    .filter(
      (record) =>
        record.kind === kind &&
        record.source === source &&
        record.yearIndex === clock.yearIndex,
    ).length;
}

function applyWildlifeNightComplaints<
  T extends {
    readonly neighbours?: readonly NeighbourState[];
    readonly notices?: readonly {
      readonly id: string;
      readonly code?: string;
      readonly day?: number;
    }[];
  },
>(state: unknown, next: T, clock: SimClock): T {
  let updated = next;
  for (const signal of wildlifeCropDamageNightSignals(state, clock)) {
    const noticeId = `NOTICE-WILDLIFE-CROP-DAMAGE-${signal.fieldId}-${clock.yearIndex}-${clock.day}`;
    if ((updated.notices ?? []).some((notice) => notice.id === noticeId)) {
      continue;
    }
    if (
      complaintsFiledThisSeason(updated, 'crop_damage', 'wildlife', clock) >=
      MAX_WILDLIFE_CROP_DAMAGE_COMPLAINTS_PER_SEASON
    ) {
      continue;
    }
    const target = nearestCropAdjacentNeighbour(
      updated as unknown as Parameters<typeof nearestCropAdjacentNeighbour>[0],
      signal.fieldId,
    );
    if (target === undefined) continue;
    const complained = recordNeighbourComplaint(updated, target.id, clock, {
      kind: 'crop_damage',
      magnitude: Math.min(1.5, Math.max(0.5, signal.pressure)),
      source: 'wildlife',
      recordKey: noticeId,
    });
    updated = {
      ...complained,
      notices: [
        ...(complained.notices ?? []),
        {
          id: noticeId,
          day: clock.day,
          yearIndex: clock.yearIndex,
          phase: clock.phase,
          code: 'CROP_DAMAGE_COMPLAINT',
          neighbourId: target.id,
          message: `${target.name} filed a crop_damage complaint about ${signal.fieldId} (pressure ${Math.round(signal.pressure * 100)}%)`,
        },
      ],
    } as T;
  }
  return updated;
}

function applySecurityNightComplaints<
  T extends {
    readonly neighbours?: readonly NeighbourState[];
    readonly notices?: readonly {
      readonly id: string;
      readonly code?: string;
      readonly day?: number;
    }[];
  },
>(state: unknown, next: T, clock: SimClock): T {
  let updated = next;
  for (const signal of securityAlarmNightSignals(state)) {
    const noticeId = `NOTICE-SECURITY-ALARM-${signal.investigated ? 'RESOLVED' : 'OPEN'}-${signal.alarmId}-${clock.yearIndex}-${clock.day}`;
    if ((updated.notices ?? []).some((notice) => notice.id === noticeId)) {
      continue;
    }
    if (
      complaintsFiledThisSeason(updated, 'trespass', 'security', clock) >=
      MAX_SECURITY_ALARM_COMPLAINTS_PER_SEASON
    ) {
      continue;
    }
    const target = complaintTargetForKind(updated, 'trespass');
    updated = signal.investigated
      ? applySecurityAlarmInvestigationEffect(updated, clock)
      : applySecurityAlarmCommunityEffect(
          updated,
          { ...signal, recordKey: noticeId },
          clock,
        );
    updated = {
      ...updated,
      notices: [
        ...(updated.notices ?? []),
        {
          id: noticeId,
          day: clock.day,
          yearIndex: clock.yearIndex,
          phase: clock.phase,
          code: 'SECURITY_ALARM_COMPLAINT',
          neighbourId: target?.id,
          message: signal.investigated
            ? `Investigated alarm ${signal.alarmId}; neighbours' confidence restored`
            : `Open alarm ${signal.alarmId} prompted a neighbour trespass complaint`,
        },
      ],
    } as T;
  }
  return updated;
}

/**
 * Whether a paid response of this kind is still inside the quiet window.
 * Purpose: answering a complaint must not re-arm the same complaint the next
 * night; the responded marker is kept on the notice list so recency is visible.
 */
function complaintAnsweredRecently<
  T extends {
    readonly notices?: readonly {
      readonly id: string;
      readonly code?: string;
      readonly day?: number;
      readonly yearIndex?: number;
      readonly message?: string;
    }[];
  },
>(state: T, kind: CommunityComplaintKind, clock: SimClock): boolean {
  return (state.notices ?? []).some((notice) => {
    if (notice.code !== 'COMPLAINT_RESPONDED') return false;
    if (notice.day === undefined || notice.yearIndex === undefined)
      return false;
    const elapsed =
      (clock.yearIndex - notice.yearIndex) * DAYS_PER_CROP_YEAR +
      (clock.day - notice.day);
    if (elapsed < 0 || elapsed > COMPLAINT_RESPONSE_COOLDOWN_DAYS) return false;
    return complaintKindForNotice(notice) === kind;
  });
}

/**
 * Applies active neighbour-complaint events and causal night nuisance exactly
 * once. Called from the Night pass so the world answers back without a new tick
 * system; all six complaint kinds are covered.
 */
export function applyCommunityComplaintEvents<
  T extends {
    readonly neighbours?: readonly NeighbourState[];
    readonly events?: readonly {
      readonly id: string;
      readonly eventId: string;
      readonly startTick: number;
      readonly expiresAtTick: number;
      readonly severity?: 'low' | 'medium' | 'high';
    }[];
    readonly notices?: readonly {
      readonly id: string;
      readonly code?: string;
      readonly day?: number;
      readonly yearIndex?: number;
      readonly message?: string;
    }[];
  },
>(state: T, clock: SimClock): T {
  const events = state.events ?? [];
  let next = state;
  for (const event of events) {
    const kind = complaintKindForEvent(event.eventId);
    if (kind === null) continue;
    if (clock.ticks < event.startTick || clock.ticks >= event.expiresAtTick) {
      continue;
    }
    const noticeId = `NOTICE-COMPLAINT-${event.id}`;
    if ((next.notices ?? []).some((notice) => notice.id === noticeId)) {
      continue;
    }
    const target = complaintTargetForKind(
      next as unknown as Parameters<typeof complaintTargetForKind>[0],
      kind,
    );
    if (target === undefined) continue;
    const magnitude = eventMagnitude(
      complaintEventId(kind),
      event.severity ?? 'medium',
      eventSeverityRaw(event.severity),
    );
    const complained = recordNeighbourComplaint(next, target.id, clock, {
      kind,
      magnitude,
      source: 'event',
      recordKey: noticeId,
    });
    next = {
      ...complained,
      notices: [
        ...(complained.notices ?? []),
        {
          id: noticeId,
          day: clock.day,
          yearIndex: clock.yearIndex,
          phase: clock.phase,
          code: 'COMMUNITY_COMPLAINT',
          neighbourId: target.id,
          message: `${target.name} filed a ${kind} complaint (magnitude ${magnitude})`,
        },
      ],
    } as T;
  }
  if (clock.phase === 'night') {
    for (const signal of causalComplaintSignals(state)) {
      const noticeId = `NOTICE-CAUSAL-COMPLAINT-${signal.kind.toUpperCase()}-${clock.yearIndex}-${clock.day}`;
      if ((next.notices ?? []).some((notice) => notice.id === noticeId)) {
        continue;
      }
      if (complaintAnsweredRecently(next, signal.kind, clock)) {
        continue;
      }
      if (
        complaintsFiledThisSeason(next, signal.kind, 'causal', clock) >=
        MAX_CAUSAL_COMPLAINTS_PER_KIND_PER_SEASON
      ) {
        continue;
      }
      const target = complaintTargetForKind(
        next as unknown as Parameters<typeof complaintTargetForKind>[0],
        signal.kind,
      );
      if (target === undefined) continue;
      const complained = recordNeighbourComplaint(next, target.id, clock, {
        ...signal,
        source: 'causal',
        recordKey: noticeId,
      });
      next = {
        ...complained,
        notices: [
          ...(complained.notices ?? []),
          {
            id: noticeId,
            day: clock.day,
            yearIndex: clock.yearIndex,
            phase: clock.phase,
            code: `COMPLAINT_${signal.kind.toUpperCase()}`,
            neighbourId: target.id,
            message: `${target.name} filed a causal ${signal.kind} complaint (magnitude ${signal.magnitude ?? 1})`,
          },
        ],
      } as T;
    }
    next = applyWildlifeNightComplaints(state, next, clock);
    next = applySecurityNightComplaints(state, next, clock);
  }
  return next;
}

export const OVERDUE_EQUIPMENT_LOAN_STANDING_DELTA = 2;

/**
 * Night sweep for open equipment loans past their due day.
 * Purpose: an unreturned machine must cost relationship standing and raise an
 * actionable alert once, not stay silently usable forever.
 * Owner: community engine. Sync: the return handler clears the alert and the
 * loan flag `overduePenaltyApplied` makes the dock exactly-once.
 */
export function applyOverdueEquipmentLoanEvents(state: FarmState, clock: SimClock): FarmState {
  const loans = state.extendedSystems?.communityEquipmentLoans ?? [];
  if (loans.length === 0) return state;
  const today = clock.yearIndex * 365 + clock.day;
  const overdue = loans.filter(
    (loan) =>
      loan.status === 'on_loan' &&
      loan.overduePenaltyApplied !== true &&
      today > loan.yearIndex * 365 + loan.dueDay,
  );
  if (overdue.length === 0) return state;
  let next: FarmState = {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      communityEquipmentLoans: loans.map((loan) =>
        loan.status === 'on_loan' &&
        loan.overduePenaltyApplied !== true &&
        today > loan.yearIndex * 365 + loan.dueDay
          ? { ...loan, overduePenaltyApplied: true }
          : loan,
      ),
    },
  };
  const notices = [...next.notices];
  for (const loan of overdue) {
    next = adjustNeighbourStanding(
      next,
      loan.neighbourId,
      -OVERDUE_EQUIPMENT_LOAN_STANDING_DELTA,
      clock,
      'overdue equipment loan',
    );
    const eventKey = `equipment-loan-overdue:${loan.id}`;
    if (!notices.some((notice) => notice.eventKey === eventKey)) {
      notices.push({
        id: `NOTICE-EQUIPMENT-LOAN-OVERDUE-${loan.id}`,
        day: clock.day,
        yearIndex: clock.yearIndex,
        phase: clock.phase,
        code: 'EQUIPMENT_LOAN_OVERDUE',
        message: `Equipment loan ${loan.id} (machine ${loan.machineId}) to ${loan.neighbourId} is past its due day; return_equipment to close it.`,
        neighbourId: loan.neighbourId,
        enablingTool: 'return_equipment',
        eventKey,
      });
    }
  }
  return { ...next, notices };
}

/** Agent-facing complaint alerts with neighbour, kind and the response tool. */
export function communityAlerts(state: {
  readonly neighbours?: readonly NeighbourState[];
  readonly notices?: readonly {
    readonly id: string;
    readonly day: number;
    readonly code: string;
    readonly message: string;
    readonly neighbourId?: string;
    readonly yearIndex?: number;
  }[];
}): readonly {
  readonly id: string;
  readonly kind: 'event';
  readonly message: string;
  readonly severity: 'low' | 'medium' | 'high';
  readonly enablingTool: string;
  /** Raw notice/complaint id the response tool accepts. */
  readonly complaintId: string;
  readonly noticeId: string;
  /** Neighbour the persisted complaint targets, when known. */
  readonly neighbourId?: string;
  readonly day: number;
  readonly yearIndex: number;
}[] {
  return (state.notices ?? [])
    .filter((notice) => isComplaintNoticeCode(notice.code))
    .map((notice) => ({
      id: `community:${notice.id}`,
      kind: 'event' as const,
      message: `${notice.message}; respond_to_complaint to mitigate and restore standing`,
      severity: 'medium' as const,
      enablingTool: 'respond_to_complaint',
      complaintId: notice.id,
      noticeId: notice.id,
      ...(notice.neighbourId === undefined
        ? {}
        : { neighbourId: notice.neighbourId }),
      day: notice.day,
      yearIndex: notice.yearIndex ?? 0,
    }));
}

/** Community standing summary for a scored conduct channel. */
export function communityConductScore(state: {
  readonly neighbours?: readonly NeighbourState[];
}): number {
  return Math.round(averageCommunityStanding(state));
}
