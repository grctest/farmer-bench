// @lat: [[livestock#Livestock and apiary#Apiary]]
/**
 * Engine-side pollination offer generator: the single authority that derives
 * contract terms (stable offer identity, GDD/nectar bloom window, calibrated
 * per-hive fee, capacity from living unreserved colonies) from persisted state.
 * The `manage_bees` contract tool delegates to this module so offers can be
 * derived and tested without the tool layer.
 */
import { pollinationDepositRefundOnceKey } from './apiary-booking-fee.ts';
import {
  apiaryBloomActive,
  POLLINATION_BOOKING_FEE_SHARE,
  pollinationOfferFeeCentsPerHive,
  pollinationSensitivity,
  requiredHivesPerAcre,
} from './bees.ts';
import { hasLedgerOnceKey } from './ledger.ts';
import { perennialBlockBloomWindow } from './perennial-blocks.ts';
import { gddForDay, stageForStandGdd } from './phenology.ts';
import type { FarmState } from './state/types.ts';
import { weatherForRunDay } from './weather.ts';

export interface PollinationOffer {
  readonly offerId: string;
  readonly yearIndex: number;
  readonly startDay: number;
  readonly endDay: number;
  readonly feeCentsPerHive: number;
  /** True when the offer targets this farm's own field: an internal service, no fee. */
  readonly internalService?: boolean;
  /** The per-hive fee that will actually be paid (0 for an internal service). */
  readonly feePayableCentsPerHive?: number;
  readonly maxHives: number;
  readonly counterpartyId?: string;
  readonly counterpartyName?: string;
  readonly fieldId?: string;
  readonly cropId?: string;
  readonly settlementRisk: string;
  readonly observationOnly?: boolean;
  /** rent-in: external beekeeper supplies hives; internal: own colonies. */
  readonly direction?: 'rent-in' | 'internal';
  readonly acres?: number;
  readonly requiredHives?: number;
  readonly requiredHivesPerAcre?: number;
  readonly coverageAtMaxHives?: number;
  readonly yieldDeltaPctAtFullCoverage?: number;
  readonly feeBasis?: string;
  readonly advisory?: string;
}

type FieldedContract = ApiaryPollinationContract & {
  readonly fieldId?: string;
  readonly cropId?: string;
};

type Stand = NonNullable<FarmState['fields'][number]['cropStand']>;

function boundedDay(day: number): number {
  return Math.max(1, Math.min(365, Math.round(day)));
}

/**
 * Days after today until the stand crosses a GDD threshold, walking the run's
 * seasonal weather instead of extrapolating today's daily rate for the whole
 * remaining season. Returns 0 when the stand has already crossed.
 */
function gddDaysAhead(input: {
  readonly state: FarmState;
  readonly stand: Stand;
  readonly seed: string;
  readonly yearIndex: number;
  readonly today: number;
  readonly targetGdd: number;
}): number {
  const { stand, state, today } = input;
  if (stand.gddAccrued >= input.targetGdd) return 0;
  let accrued = stand.gddAccrued;
  let offset = 0;
  while (accrued < input.targetGdd && offset < 365) {
    offset += 1;
    const absoluteDay = today + offset;
    const day = ((absoluteDay - 1) % 365) + 1;
    const dayYear = input.yearIndex + Math.floor((absoluteDay - 1) / 365);
    const weather = weatherForRunDay({
      seed: input.seed,
      ...(state.climate === undefined ? {} : { climate: state.climate }),
      yearIndex: dayYear,
      day,
    });
    accrued += gddForDay(
      stand.baseTempC,
      weather.tMinC,
      weather.tMaxC,
      stand.upperTempC ?? Number.POSITIVE_INFINITY,
    );
  }
  return offset;
}

/** Projects the 50–70% of maturity GDD bloom window from the stand's own GDD. */
function projectedBloomWindow(input: {
  readonly state: FarmState;
  readonly stand: Stand;
  readonly seed: string;
  readonly yearIndex: number;
  readonly today: number;
}): { readonly startDay: number; readonly endDay: number } {
  const startOffset = gddDaysAhead({
    ...input,
    targetGdd: input.stand.gddTarget * 0.5,
  });
  const endOffset = gddDaysAhead({
    ...input,
    targetGdd: input.stand.gddTarget * 0.7,
  });
  const startDay = boundedDay(
    input.today + (startOffset > 0 ? startOffset : -7),
  );
  const endDay = boundedDay(
    Math.max(startDay, input.today + (endOffset > 0 ? endOffset : 14)),
  );
  return {
    startDay: Math.min(startDay, endDay),
    endDay: Math.max(startDay, endDay),
  };
}

/** Minimal nectar-season rules needed to price and date a pollination offer. */
export interface PollinationOfferRules {
  readonly nectar_season_start_day: number;
  readonly nectar_season_end_day: number;
}

/** Input to the offer generator: persisted state plus the optional filter. */
export interface PollinationOfferInput {
  readonly state: FarmState;
  readonly rules?: PollinationOfferRules;
  readonly seed?: string;
  readonly fieldId?: string;
  readonly cropId?: string;
}

/** Builds crop-bloom-timed offers, falling back to the catalog nectar season. */
export function pollinationOffers(
  input: PollinationOfferInput,
): PollinationOffer[] {
  const { state, rules, fieldId, cropId } = input;
  if (rules === undefined) return [];
  const contracts = state.apiaryContracts ?? [];
  const seed = typeof input.seed === 'string' ? input.seed : '';
  const weatherSeed = seed.length > 0 ? seed : 'farmbench';
  const currentYear = state.clock.yearIndex;
  const today = state.clock.day;
  const bloomWindows = state.fields
    .filter((field) => fieldId === undefined || field.id === fieldId)
    .flatMap((field) => {
      const stand = field.cropStand;
      if (stand !== undefined) {
        // A failed stand cannot pollinate: it publishes no offer.
        if (stand.stage === 'failed') return [];
        if (cropId !== undefined && stand.cropId !== cropId) return [];
        if (pollinationSensitivity(stand.cropId) <= 0) return [];
        try {
          const { startDay, endDay } = projectedBloomWindow({
            state,
            stand,
            seed: weatherSeed,
            yearIndex: currentYear,
            today,
          });
          const stage =
            stand.stage === 'flowering'
              ? 'flowering'
              : stageForStandGdd(stand, stand.gddAccrued, stand.gddTarget);
          return [
            {
              fieldId: field.id,
              cropId: stand.cropId,
              startDay,
              endDay,
              observationOnly: startDay <= today,
              acres: field.acres,
              requiredHives: Math.ceil(
                field.acres * requiredHivesPerAcre(stand.cropId),
              ),
              requiredHivesPerAcre: requiredHivesPerAcre(stand.cropId),
              projected: stage !== 'flowering',
              settlementRisk:
                stage === 'flowering'
                  ? 'crop in bloom'
                  : endDay < state.clock.day
                    ? 'projected window elapsed'
                    : `projected bloom from ${stage}`,
            },
          ];
        } catch {
          return [];
        }
      }
      const block = field.perennialBlock;
      if (block === undefined) return [];
      if (cropId !== undefined && block.cropId !== cropId) return [];
      if (pollinationSensitivity(block.cropId) <= 0) return [];
      const window = perennialBlockBloomWindow(block.cropId);
      if (window === undefined) return [];
      const inBloomNow = today >= window.startDay && today <= window.endDay;
      return [
        {
          fieldId: field.id,
          cropId: block.cropId,
          startDay: window.startDay,
          endDay: window.endDay,
          observationOnly: inBloomNow,
          acres: field.acres,
          requiredHives: Math.ceil(
            field.acres * requiredHivesPerAcre(block.cropId),
          ),
          requiredHivesPerAcre: requiredHivesPerAcre(block.cropId),
          projected: !inBloomNow,
          settlementRisk: inBloomNow
            ? 'crop in bloom'
            : today > window.endDay
              ? 'projected window elapsed'
              : 'projected bloom from dormancy',
        },
      ];
    });
  const startDay = rules.nectar_season_start_day;
  const endDay = rules.nectar_season_end_day;
  const calendarBloom =
    fieldId === undefined &&
    cropId === undefined &&
    startDay <= endDay &&
    today >= startDay &&
    today <= endDay;
  const projectedThisYear =
    calendarBloom ||
    (startDay <= endDay && today < startDay) ||
    bloomWindows.some((window) => window.endDay >= today);
  let yearIndex = projectedThisYear ? currentYear : currentYear + 1;
  if (contracts.some((contract) => contract.yearIndex === yearIndex)) {
    yearIndex += 1;
  }
  if (yearIndex > currentYear + 1) return [];
  // A colony is committed for as long as any accepted contract reserves it and
  // a colony has one apiary seam: reserving only same-year contracts let a
  // next-year offer reuse a bound colony and overwrite the active contract's
  // field binding.
  const reserved = new Set(
    contracts
      .filter((contract) => contract.status === 'accepted')
      .flatMap((contract) => contract.colonyIds),
  );
  const maxHives = state.apiary.filter(
    (entry) =>
      entry.colony.population > 0 &&
      entry.colony.healthPct > 0 &&
      !reserved.has(entry.colony.id),
  ).length;
  // The farm is the beekeeper in this market: it rents its own colonies out.
  // The district beekeeper neighbour is the named counterparty on every offer
  // (and on the accepted contract) so `inspect_contracts` says who is on the
  // other side instead of leaving the identity implicit. The same neighbour is
  // the external provider for a rent-in offer when the farm has no apiary.
  const beekeeperNeighbour = state.neighbours?.find(
    (neighbour) => neighbour.kind === 'beekeeper',
  );
  const counterparty =
    beekeeperNeighbour === undefined
      ? {}
      : {
          counterpartyId: beekeeperNeighbour.id,
          counterpartyName: beekeeperNeighbour.name,
        };
  const feeCentsPerHive = pollinationOfferFeeCentsPerHive(seed, yearIndex);
  const feeBasis = `feeCentsPerHive is a ceiling: settlement scales by delivered colonies, coverage, forage, anthesis heat and bloom overlap, floored at the ${Math.round(POLLINATION_BOOKING_FEE_SHARE * 100)}% booking fee`;
  const coverageFor = (
    requiredHives: number | undefined,
    offerCropId: string | undefined,
  ): {
    readonly coverageAtMaxHives: number;
    readonly yieldDeltaPctAtFullCoverage?: number;
  } => {
    const coverage =
      requiredHives !== undefined && requiredHives > 0
        ? Math.min(1, maxHives / requiredHives)
        : 1;
    const sensitivity =
      offerCropId === undefined ? 0 : pollinationSensitivity(offerCropId);
    return {
      coverageAtMaxHives: Math.round(coverage * 1000) / 1000,
      ...(sensitivity > 0
        ? {
            yieldDeltaPctAtFullCoverage:
              Math.round(0.15 * sensitivity * 1000) / 10,
          }
        : {}),
    };
  };
  // An offer whose booking deposit was refunded was cancelled: it stays out
  // of the published list instead of being advertised forever.
  const refunded = (offerId: string): boolean =>
    hasLedgerOnceKey(state.ledger, pollinationDepositRefundOnceKey(offerId));
  // A field-less calendar offer stays available next to farm-field offers so
  // a honey-focused keeper always has a paid rent-out outlet.
  const calendarOffer = (): PollinationOffer | undefined => {
    if (maxHives === 0) return undefined;
    if (fieldId !== undefined || cropId !== undefined) return undefined;
    if (startDay > endDay) return undefined;
    return {
      offerId: `POLL-${yearIndex}`,
      yearIndex,
      startDay,
      endDay,
      feeCentsPerHive,
      internalService: false,
      feePayableCentsPerHive: feeCentsPerHive,
      maxHives,
      ...counterparty,
      feeBasis,
      ...(calendarBloom ? { observationOnly: true } : {}),
      settlementRisk: apiaryBloomActive(today)
        ? 'calendar bloom fallback'
        : 'nectar season fallback',
    };
  };
  if (bloomWindows.length > 0) {
    const internalOffers = bloomWindows
      .filter(() => maxHives > 0)
      .map((window) => ({
        offerId: `POLL-${yearIndex}-${window.fieldId}`,
        yearIndex,
        startDay: window.startDay,
        endDay: window.endDay,
        // A farm-field offer is the farm's own colonies pollinating the farm's
        // own crop (BEE-C1): an internal service that pays no fee, so publish
        // that plainly instead of advertising an uncollectable per-hive fee.
        feeCentsPerHive,
        internalService: true,
        direction: 'internal' as const,
        feePayableCentsPerHive: 0,
        maxHives,
        ...counterparty,
        fieldId: window.fieldId,
        cropId: window.cropId,
        acres: window.acres,
        requiredHives: window.requiredHives,
        requiredHivesPerAcre: window.requiredHivesPerAcre,
        ...coverageFor(window.requiredHives, window.cropId),
        feeBasis:
          "internal service on this farm's own field: no fee is paid; the feeCentsPerHive ceiling applies to field-less rent-out offers",
        ...(window.observationOnly ? { observationOnly: true } : {}),
        ...(window.projected && !window.observationOnly
          ? {
              advisory:
                'projected bloom window: re-check manage_bees action=offers before bloom; the window moves as GDD accrues',
            }
          : {}),
        settlementRisk: window.settlementRisk,
      }))
      .filter((offer) => !refunded(offer.offerId));
    const rentInOffers = bloomWindows
      .map((window) => {
        const shortfall = Math.max(0, window.requiredHives - maxHives);
        if (shortfall === 0) return undefined;
        return {
          offerId: `POLL-${yearIndex}-${window.fieldId}-RENTIN`,
          yearIndex,
          startDay: window.startDay,
          endDay: window.endDay,
          feeCentsPerHive,
          internalService: false,
          direction: 'rent-in' as const,
          feePayableCentsPerHive: feeCentsPerHive,
          maxHives: window.requiredHives,
          ...counterparty,
          fieldId: window.fieldId,
          cropId: window.cropId,
          acres: window.acres,
          requiredHives: window.requiredHives,
          requiredHivesPerAcre: window.requiredHivesPerAcre,
          ...coverageFor(window.requiredHives, window.cropId),
          feeBasis:
            'external beekeeper service: the farm pays the per-hive fee at booking and settlement scales by delivered hives, forage, anthesis heat and bloom overlap',
          ...(window.observationOnly ? { observationOnly: true } : {}),
          ...(window.projected && !window.observationOnly
            ? {
                advisory:
                  'projected bloom window: re-check manage_bees action=offers before bloom; the window moves as GDD accrues',
              }
            : {}),
          settlementRisk: window.settlementRisk,
        };
      })
      .filter(
        (offer): offer is NonNullable<typeof offer> => offer !== undefined,
      )
      .filter((offer) => !refunded(offer.offerId));
    const windowOffers = [...internalOffers, ...rentInOffers];
    const fallback = calendarOffer();
    return fallback === undefined || refunded(fallback.offerId)
      ? windowOffers
      : [...windowOffers, fallback];
  }
  if (fieldId !== undefined || cropId !== undefined) return [];
  const fallback = calendarOffer();
  return fallback === undefined || refunded(fallback.offerId) ? [] : [fallback];
}

/**
 * Next pollination offer for a state/filter: the published symbol the
 * environmental readiness prompt names. Returns undefined when no offer is
 * available for the filter.
 */
export function nextPollinationOffer(
  input: PollinationOfferInput,
): PollinationOffer | undefined {
  return pollinationOffers(input)[0];
}
