import {
  buildObservation,
  calendarDateFromRunDay,
  dailyWeather,
  futuresQuoteCents,
  PEST_PROFILES,
  PHASE_WINDOWS,
  rotationAcceptance,
  rotationDiversityAdvisory,
  seasonForRunDay,
  type ToolSession,
  terminalNavCents,
  weekdayForRunDay,
} from '../benchmark.ts';
import type {
  AdviceSignalView,
  BuyerStandingView,
  BuyerTermsView,
  CalendarView,
  ContractorBookingView,
  ContractorDeskView,
  ContractorServiceQuoteView,
  ContractorWeekQuoteView,
  ContractTermsView,
  CounterpartyStandingView,
  DeskViews,
  DryerAssetView,
  ElevatorSlotView,
  ElevatorView,
  FeeBandView,
  FieldHistoryView,
  FinanceView,
  FlowerEnterpriseView,
  ForageLotView,
  ForecastView,
  FuturesCurveView,
  FuturesPositionView,
  MachineCalibrationView,
  MachineView,
  MarketCloseView,
  MarketEventView,
  MarketingView,
  MarketPositionsView,
  OptionPositionView,
  PestDeskView,
  Phase,
  SaleableLotView,
  SalesDeskView,
  SessionView,
  StorageAlertView,
  StorageDeskView,
  StorageLotView,
  StorageStructureView,
  ToolView,
  TurnContext,
  WeatherDayView,
  WeatherView,
} from '../protocol.ts';
import { collectEntityRecords } from './records.ts';
import { listToolViews } from './tools.ts';

const MAX_DEPTH = 12;

/**
 * Keys that carry an RNG seed. Only these are redacted: player-managed seed
 * state (seedbank, seed lots, seed units, seed quality) must stay visible.
 * Add a name here when a new RNG seed field enters the run config or state.
 */
const RNG_SEED_KEYS = new Set(['seed', 'rngseed', 'runseed', 'weatherseed']);

/** True when a key names an RNG seed rather than player seed inventory. */
export function isRngSeedKey(key: string): boolean {
  return RNG_SEED_KEYS.has(key.toLowerCase().replace(/[_-]/g, ''));
}

/** Drops RNG seed-bearing keys while keeping player-visible seed state. */
export function redactSeeds(value: unknown, depth = 0): unknown {
  if (depth > MAX_DEPTH) return '[depth-limit]';
  if (Array.isArray(value)) {
    return value.slice(0, 5_000).map((entry) => redactSeeds(entry, depth + 1));
  }
  if (typeof value === 'object' && value !== null) {
    const result: Record<string, unknown> = {};
    for (const [key, entry] of Object.entries(value)) {
      if (isRngSeedKey(key)) continue;
      result[key] = redactSeeds(entry, depth + 1);
    }
    return result;
  }
  return value;
}

function asRecord(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null
    ? (value as Record<string, unknown>)
    : {};
}

function asArray(value: unknown): readonly unknown[] {
  return Array.isArray(value) ? value : [];
}

function asNumber(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value)
    ? value
    : undefined;
}

const MAX_DESK_ARRAY = 40;
const MAX_DESK_DEPTH = 8;
const MAX_DESK_KEYS = 64;
const MAX_DESK_STRING = 400;

/** Caps a projected slice so a desk can never ship an unbounded payload. */
function bounded(value: unknown, depth = 0): unknown {
  if (typeof value === 'string') {
    return value.length > MAX_DESK_STRING
      ? `${value.slice(0, MAX_DESK_STRING)}…`
      : value;
  }
  if (depth >= MAX_DESK_DEPTH) return undefined;
  if (Array.isArray(value)) {
    return value
      .slice(0, MAX_DESK_ARRAY)
      .map((entry) => bounded(entry, depth + 1));
  }
  if (typeof value === 'object' && value !== null) {
    const out: Record<string, unknown> = {};
    for (const [key, entry] of Object.entries(value).slice(0, MAX_DESK_KEYS)) {
      if (entry === undefined) continue;
      const next = bounded(entry, depth + 1);
      if (next !== undefined) out[key] = next;
    }
    return out;
  }
  return value;
}

function str(value: unknown): string | undefined {
  return typeof value === 'string' &&
    value.length > 0 &&
    value.length <= MAX_DESK_STRING
    ? value
    : undefined;
}

function scalar(value: unknown): string | number | boolean | null | undefined {
  if (typeof value === 'string') {
    return value.length <= MAX_DESK_STRING
      ? value
      : `${value.slice(0, MAX_DESK_STRING)}…`;
  }
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : undefined;
  }
  if (typeof value === 'boolean' || value === null) return value;
  return undefined;
}

/** Copies a whitelist of scalar fields, dropping anything unbounded. */
function pick(raw: unknown, keys: readonly string[]): Record<string, unknown> {
  const source = asRecord(raw);
  const out: Record<string, unknown> = {};
  for (const key of keys) {
    const value = scalar(source[key]);
    if (value !== undefined) out[key] = value;
  }
  return out;
}

function list<T>(
  raw: unknown,
  keys: readonly string[],
  hasId: (entry: T) => boolean,
): T[] {
  return asArray(raw)
    .slice(0, MAX_DESK_ARRAY)
    .map((entry) => pick(entry, keys) as unknown as T)
    .filter(hasId);
}

function numberOr(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

const SALEABLE_LOT_KEYS = [
  'lotId',
  'cropId',
  'quantity',
  'unit',
  'grade',
  'basePriceCentsPerUnit',
  'netQuoteCentsPerUnit',
  'spotQuoteCentsPerUnit',
  'spotQuoteSource',
  'gradeDiscountRate',
  'buyerStandingMultiplier',
  'moisturePct',
  'projectedMoisturePct',
  'moistureDiscountCents',
  'testWeightLbPerBu',
  'proteinPct',
  'mycotoxinRiskIndex',
  'dockagePct',
  'crackedGrainPct',
  'binMixingDockagePct',
  'wetHoldingHours',
  'wetHoldingLimitHours',
  'inspectionRecommended',
  'phiViolated',
  'sampleGradeSuspected',
  'traceable',
  'provenanceLotId',
  'priceSourceId',
  'enablingTool',
] as const;
const FUTURES_KEYS = [
  'id',
  'cropId',
  'side',
  'quantityBu',
  'entryPriceCents',
  'markCents',
  'unrealizedCents',
  'marginCents',
  'marginAssetCents',
  'marginCallRisk',
  'expiryDay',
  'expiryYearIndex',
] as const;
const OPTION_KEYS = [
  'id',
  'cropId',
  'kind',
  'side',
  'quantity',
  'strikeCentsPerUnit',
  'premiumCentsPerUnit',
  'markValueCents',
  'status',
] as const;
const COUNTERPARTY_KEYS = [
  'counterpartyId',
  'score',
  'band',
  'priceMultiplier',
] as const;
const FEE_BAND_KEYS = ['kind', 'label', 'cents'] as const;
const ELEVATOR_SLOT_KEYS = [
  'slotId',
  'elevatorId',
  'day',
  'capacityUnits',
  'bookedUnits',
  'availableUnits',
] as const;
const ADVICE_KEYS = [
  'sourceId',
  'kind',
  'accuracy',
  'bias',
  'conflictOfInterest',
  'topic',
  'value',
  'errorBand',
  'observedDay',
  'expiresDay',
  'signalRef',
] as const;
const FORECAST_KEYS = [
  'id',
  'topic',
  'subjectId',
  'forecastValue',
  'horizonDays',
  'resolved',
  'error',
] as const;
const STORAGE_STRUCTURE_KEYS = [
  'id',
  'name',
  'capacity',
  'capacityUnit',
  'used',
  'free',
  'condition',
  'stormDamagePct',
  'floodProtected',
  'prepFreshDaysRemaining',
  'enablingTool',
] as const;
const STORAGE_LOT_KEYS = [
  'lotId',
  'productId',
  'quantity',
  'unit',
  'storageStructureId',
  'moisturePct',
  'grade',
  'storability',
  'storageLossPct',
  'holdingTempC',
  'holdingRhPct',
  'ventilationOn',
  'elapsedHoldingDays',
  'holdingWindowDays',
  'holdingWindowExceeded',
  'wetHoldingHours',
  'mycotoxinRiskIndex',
  'sampleGradeSuspected',
  'siloHeatingRisk',
] as const;
const STORAGE_ALERT_KEYS = ['id', 'code', 'message', 'enablingTool'] as const;

function positionsView(raw: unknown): MarketPositionsView | undefined {
  const positions = asRecord(raw);
  const futures = list<FuturesPositionView>(
    positions['futures'],
    FUTURES_KEYS,
    (entry) => typeof entry.id === 'string',
  );
  const options = list<OptionPositionView>(
    positions['options'],
    OPTION_KEYS,
    (entry) => typeof entry.id === 'string',
  );
  if (futures.length === 0 && options.length === 0) return undefined;
  return { futures, options };
}

function buyerStandingView(raw: unknown): BuyerStandingView | undefined {
  const standing = asRecord(raw);
  if (Object.keys(standing).length === 0) return undefined;
  return {
    counterparties: list<CounterpartyStandingView>(
      standing['counterparties'],
      COUNTERPARTY_KEYS,
      (entry) => typeof entry.counterpartyId === 'string',
    ),
    feeBands: list<FeeBandView>(
      standing['feeBands'],
      FEE_BAND_KEYS,
      (entry) => typeof entry.label === 'string',
    ),
  };
}

function elevatorView(raw: unknown): ElevatorView | undefined {
  const elevator = asRecord(raw);
  if (Object.keys(elevator).length === 0) return undefined;
  const handling = elevator['handlingCentsPerBu'];
  return {
    slots: list<ElevatorSlotView>(
      elevator['slots'],
      ELEVATOR_SLOT_KEYS,
      (entry) => typeof entry.slotId === 'string',
    ),
    capacityUnits: numberOr(elevator['capacityUnits'], 0),
    bookedUnits: numberOr(elevator['bookedUnits'], 0),
    queueDays: numberOr(elevator['queueDays'], 0),
    ...(typeof handling === 'number' ? { handlingCentsPerBu: handling } : {}),
    freightCentsPerKm: numberOr(elevator['freightCentsPerKm'], 0),
    queueCostCentsPerHour: numberOr(elevator['queueCostCentsPerHour'], 0),
  };
}

function marketingView(raw: unknown): MarketingView | undefined {
  const marketing = asRecord(raw);
  if (Object.keys(marketing).length === 0) return undefined;
  const advice = asRecord(marketing['adviceSignal']);
  const planStatus = marketing['planStatus'];
  return {
    planStatus: typeof planStatus === 'string' ? planStatus : null,
    targets: numberOr(marketing['targets'], 0),
    adviceSignal:
      Object.keys(advice).length === 0
        ? null
        : (pick(advice, ADVICE_KEYS) as unknown as AdviceSignalView),
    forecasts: list<ForecastView>(
      marketing['forecasts'],
      FORECAST_KEYS,
      (entry) => typeof entry.id === 'string',
    ),
  };
}

function stringList(raw: unknown): string[] {
  return asArray(raw)
    .filter((entry): entry is string => typeof entry === 'string')
    .slice(0, MAX_DESK_ARRAY);
}

function contractsView(raw: unknown): ContractTermsView | undefined {
  const contracts = asRecord(raw);
  if (Object.keys(contracts).length === 0) return undefined;
  return {
    feeBands: asArray(contracts['feeBands'])
      .slice(0, MAX_DESK_ARRAY)
      .map((entry) => {
        const band = asRecord(entry);
        return {
          kind: str(band['kind']) ?? 'fee',
          centsPerBu: numberOr(band['centsPerBu'], 0),
        };
      }),
    settlementReceiptsCents: numberOr(contracts['settlementReceiptsCents'], 0),
    defaultMarkers: stringList(contracts['defaultMarkers']),
    blacklistedBuyers: stringList(contracts['blacklistedBuyers']),
    appealEvidenceReady: contracts['appealEvidenceReady'] === true,
  };
}

function buyerTermsView(raw: unknown): BuyerTermsView | undefined {
  const terms = asRecord(raw);
  if (Object.keys(terms).length === 0) return undefined;
  const band = terms['standingBand'];
  return {
    standingBand: typeof band === 'string' ? band : null,
    blacklisted: stringList(terms['blacklisted']),
    priceMultiplier: numberOr(terms['priceMultiplier'], 1),
  };
}

function salesView(raw: unknown): SalesDeskView | undefined {
  const sales = asRecord(raw);
  if (Object.keys(sales).length === 0) return undefined;
  const lots = list<SaleableLotView>(
    sales['saleableLots'],
    SALEABLE_LOT_KEYS,
    (entry) => typeof entry.lotId === 'string',
  );
  const positions = positionsView(sales['marketPositions']);
  const standing = buyerStandingView(sales['buyerStanding']);
  const elevator = elevatorView(sales['elevator']);
  const marketing = marketingView(sales['marketing']);
  const contracts = contractsView(sales['contracts']);
  const buyerTerms = buyerTermsView(sales['buyerTerms']);
  const view: Record<string, unknown> = {
    ...(lots.length === 0 ? {} : { saleableLots: lots }),
    ...(positions === undefined ? {} : { marketPositions: positions }),
    ...(standing === undefined ? {} : { buyerStanding: standing }),
    ...(elevator === undefined ? {} : { elevator }),
    ...(marketing === undefined ? {} : { marketing }),
    ...(contracts === undefined ? {} : { contracts }),
    ...(buyerTerms === undefined ? {} : { buyerTerms }),
  };
  for (const key of [
    'parkedOrders',
    'credentials',
    'auctions',
    'culls',
    'disposal',
    'programHints',
    'customHire',
    'assetSales',
    'energyExport',
    'ecosystem',
    'coopPatronage',
  ]) {
    if (sales[key] === undefined) continue;
    view[key] = bounded(sales[key]);
  }
  return view as unknown as SalesDeskView;
}

function storageStructureView(raw: unknown): StorageStructureView | undefined {
  const picked = pick(
    raw,
    STORAGE_STRUCTURE_KEYS,
  ) as unknown as StorageStructureView;
  if (typeof picked.id !== 'string') return undefined;
  const risk = asRecord(asRecord(raw)['riskSummary']);
  if (Object.keys(risk).length === 0) return picked;
  return {
    ...picked,
    riskSummary: {
      heating: risk['heating'] === true,
      sampleGradeSuspected: risk['sampleGradeSuspected'] === true,
      wetHolding: risk['wetHolding'] === true,
    },
  };
}

function storageDeskView(raw: unknown): StorageDeskView | undefined {
  const storage = asRecord(raw);
  if (Object.keys(storage).length === 0) return undefined;
  const alerts = list<StorageAlertView>(
    storage['alerts'],
    STORAGE_ALERT_KEYS,
    (entry) => typeof entry.id === 'string',
  );
  const note = str(storage['note']);
  return {
    active: storage['active'] === true,
    structures: asArray(storage['structures'])
      .slice(0, MAX_DESK_ARRAY)
      .map(storageStructureView)
      .filter((entry): entry is StorageStructureView => entry !== undefined),
    lots: list<StorageLotView>(
      storage['lots'],
      STORAGE_LOT_KEYS,
      (entry) => typeof entry.lotId === 'string',
    ),
    ...(alerts.length === 0 ? {} : { alerts }),
    ...(note === undefined ? {} : { note }),
  };
}

const CONTRACTOR_BOOKING_KEYS = [
  'id',
  'kind',
  'dueDay',
  'dueYearIndex',
  'amountCents',
  'service',
  'fieldId',
  'weekIndex',
  'crewDays',
  'lockedCostCents',
  'ratePerAcre',
  'quotedRatePerAcre',
  'status',
  'remainingCapacityPct',
  'cancellationPenaltyCents',
  'enablingApplied',
] as const;

function contractorServiceQuote(
  raw: unknown,
): ContractorServiceQuoteView | undefined {
  const quote = asRecord(raw);
  if (Object.keys(quote).length === 0) return undefined;
  const firstWeek = numberOr(quote['firstWeek'], 0);
  const weeks: ContractorWeekQuoteView[] = asArray(quote['weeks'])
    .slice(0, MAX_DESK_ARRAY)
    .map((entry, index) => {
      const week = asRecord(entry);
      return {
        weekIndex: numberOr(week['weekIndex'], firstWeek + index),
        remainingCapacityPct: numberOr(week['remainingCapacityPct'], 0),
        quotedRateCents: numberOr(week['quotedRateCents'], 0),
        ...(typeof week['poolCrewDays'] === 'number'
          ? { poolCrewDays: week['poolCrewDays'] }
          : {}),
        ...(typeof week['bookedCrewDays'] === 'number'
          ? { bookedCrewDays: week['bookedCrewDays'] }
          : {}),
        ...(typeof week['availableCrewDays'] === 'number'
          ? { availableCrewDays: week['availableCrewDays'] }
          : {}),
      };
    });
  const nextWeek = quote['nextWeekWithCapacity'];
  const nextAvailable = quote['nextAvailableWeek'];
  return {
    firstWeek,
    weeks,
    nextAction: str(quote['nextAction']) ?? 'get_contractor_market',
    ...(typeof nextWeek === 'number' || nextWeek === null
      ? { nextWeekWithCapacity: nextWeek as number | null }
      : {}),
    ...(typeof nextAvailable === 'number' || nextAvailable === null
      ? { nextAvailableWeek: nextAvailable as number | null }
      : {}),
  };
}

function contractorView(raw: unknown): ContractorDeskView | undefined {
  const contractor = asRecord(raw);
  if (Object.keys(contractor).length === 0) return undefined;
  const quotes = asRecord(contractor['quotes']);
  const spraying = contractorServiceQuote(quotes['spraying']);
  const combine = contractorServiceQuote(quotes['combineHarvest']);
  const till = contractorServiceQuote(quotes['till']);
  const drill = contractorServiceQuote(quotes['drill']);
  const score = contractor['contractorScore'];
  const band = contractor['contractorBand'];
  const bookingsCapacity = contractor['bookingsRemainingCapacityPct'];
  return {
    bookings: list<ContractorBookingView>(
      contractor['bookings'],
      CONTRACTOR_BOOKING_KEYS,
      (entry) => typeof entry.id === 'string',
    ),
    ...(spraying === undefined &&
    combine === undefined &&
    till === undefined &&
    drill === undefined
      ? {}
      : {
          quotes: {
            ...(spraying === undefined ? {} : { spraying }),
            ...(combine === undefined ? {} : { combineHarvest: combine }),
            ...(till === undefined ? {} : { till }),
            ...(drill === undefined ? {} : { drill }),
          },
        }),
    ...(typeof score === 'number' ? { contractorScore: score } : {}),
    ...(typeof band === 'string' ? { contractorBand: band } : {}),
    ...(typeof bookingsCapacity === 'number'
      ? { bookingsRemainingCapacityPct: bookingsCapacity }
      : {}),
    npcContractorCapacityPct: numberOr(
      contractor['npcContractorCapacityPct'],
      0,
    ),
  };
}

function buildDesks(record: Record<string, unknown>): DeskViews {
  const views: Record<string, unknown> = {};
  const put = (key: string, value: unknown): void => {
    if (value !== undefined) views[key] = value;
  };
  const putBounded = (key: string, value: unknown): void => {
    if (value === undefined) return;
    const next = bounded(value);
    if (next !== undefined) views[key] = next;
  };
  put('sales', salesView(record['sales']));
  put('storage', storageDeskView(record['storage']));
  put('contractor', contractorView(record['contractor']));
  putBounded('information', record['info']);
  putBounded('protectedLand', record['protected']);
  for (const key of [
    'finance',
    'infrastructure',
    'apiary',
    'marketReport',
    'valueAdded',
    'postharvest',
    'ponds',
    'lender',
    'farmPlan',
    'carryover',
    'readiness',
  ]) {
    putBounded(key, record[key]);
  }
  const community: Record<string, unknown> = {};
  for (const key of ['reputation', 'regulatorStanding', 'coop']) {
    if (record[key] === undefined) continue;
    community[key] = bounded(record[key]);
  }
  if (Object.keys(community).length > 0) views['community'] = community;
  const ecology: Record<string, unknown> = {};
  for (const key of ['wildlife', 'diversified']) {
    if (record[key] === undefined) continue;
    ecology[key] = bounded(record[key]);
  }
  if (Object.keys(ecology).length > 0) views['ecology'] = ecology;
  return views as unknown as DeskViews;
}

/** Active market-moving events with a bounded time-to-expiry. */
function marketEventViews(
  events: readonly {
    readonly id: string;
    readonly eventId: string;
    readonly name: string;
    readonly severity: 'low' | 'medium' | 'high';
    readonly startTick: number;
    readonly expiresAtTick: number;
    readonly affectedSystems: readonly string[];
  }[],
  nowTick: number,
  ticksPerDay: number,
): MarketEventView[] {
  return events
    .filter(
      (event) => event.startTick <= nowTick && event.expiresAtTick > nowTick,
    )
    .slice(0, MAX_DESK_ARRAY)
    .map((event) => {
      const phasesRemaining = Math.max(0, event.expiresAtTick - nowTick);
      return {
        id: event.id,
        eventId: event.eventId,
        name: event.name,
        severity: event.severity,
        ...(ticksPerDay <= 0
          ? {}
          : {
              phasesRemaining,
              expiresDay:
                phasesRemaining === 0
                  ? 0
                  : Math.ceil(phasesRemaining / ticksPerDay),
            }),
        affectedSystems: event.affectedSystems.slice(0, MAX_DESK_ARRAY),
      };
    });
}

/** Last few realized closes, newest last, bounded per crop. */
function recentClosesView(
  history: readonly {
    readonly yearIndex: number;
    readonly day: number;
    readonly pricesCents: Readonly<Record<string, number>>;
  }[],
): MarketCloseView[] {
  return history.slice(-MAX_DESK_ARRAY).map((close) => ({
    yearIndex: close.yearIndex,
    day: close.day,
    pricesCents: Object.fromEntries(
      Object.entries(close.pricesCents)
        .filter((entry) => Number.isFinite(entry[1]))
        .slice(0, MAX_DESK_KEYS),
    ),
  }));
}

/** Typed flower-enterprise budget from the bounded observation slice. */
function flowerEnterpriseView(raw: unknown): FlowerEnterpriseView | undefined {
  const flower = asRecord(raw);
  if (Object.keys(flower).length === 0) return undefined;
  const byCrop = asArray(flower['byCrop'])
    .slice(0, MAX_DESK_ARRAY)
    .map((entry) => {
      const row = asRecord(entry);
      return {
        cropId: str(row['cropId']) ?? 'flower',
        yearIndex: numberOr(row['yearIndex'], 0),
        revenueCents: numberOr(row['revenueCents'], 0),
        costCents: numberOr(row['costCents'], 0),
        marginCents: numberOr(row['marginCents'], 0),
        cutCount: numberOr(row['cutCount'], 0),
        bunchesOnHand: numberOr(row['bunchesOnHand'], 0),
        cullBunches: numberOr(row['cullBunches'], 0),
        settledBunches: numberOr(row['settledBunches'], 0),
      };
    });
  return {
    revenueCents: numberOr(flower['revenueCents'], 0),
    costCents: numberOr(flower['costCents'], 0),
    marginCents: numberOr(flower['marginCents'], 0),
    cullSharePct: numberOr(flower['cullSharePct'], 0),
    demandCapBunches: numberOr(flower['demandCapBunches'], 0),
    settledBunches: numberOr(flower['settledBunches'], 0),
    headroomBunches: numberOr(flower['headroomBunches'], 0),
    byCrop,
  };
}

/** Bounded dryer asset view; the batch queue is not persisted yet. */
function dryerAssetView(
  dryer: NonNullable<ToolSession['run']['state']['dryer']>,
): DryerAssetView {
  return {
    id: dryer.id,
    capacityBuPerHour: dryer.capacityBuPerHour,
    fuelLitresPerBu: dryer.fuelLitresPerBu,
    ...(dryer.conditionPct === undefined
      ? {}
      : { conditionPct: dryer.conditionPct }),
    ...(dryer.outOfService === true ? { outOfService: true } : {}),
    ...(dryer.airTemperatureC === undefined
      ? {}
      : { airTemperatureC: dryer.airTemperatureC }),
    ...(dryer.fuelGallonsAvailable === undefined
      ? {}
      : { fuelGallonsAvailable: dryer.fuelGallonsAvailable }),
    ...(dryer.fullResaleValueCents === undefined
      ? {}
      : { fullResaleValueCents: dryer.fullResaleValueCents }),
  };
}

const FORAGE_LOT_KEYS = [
  'id',
  'inventoryLotId',
  'fieldId',
  'cropId',
  'moisturePct',
  'qualityPct',
  'quantityKg',
  'valueCentsPerKg',
  'heatingRisk',
  'combustionRiskPct',
  'unsaleable',
] as const;

/** Baled-forage lots with moisture, quality and combustion risk. */
function forageLotsView(raw: unknown): ForageLotView[] {
  return list<ForageLotView>(
    raw,
    FORAGE_LOT_KEYS,
    (entry) => typeof entry.lotId === 'string',
  );
}

/** Delivery horizons (days ahead) for the futures curve board. */
const FUTURES_CURVE_HORIZONS = [30, 60, 90, 180] as const;
const MAX_FUTURES_CURVE_CROPS = 8;

/**
 * Forward futures quotes from the engine's own quote authority. The UI never
 * reimplements carry or seasonality; it only reads these numbers.
 */
function futuresCurveViews(
  market: ToolSession['run']['state']['market'],
  asOfDay: number,
  asOfYearIndex: number,
): FuturesCurveView[] {
  if (market === undefined) return [];
  const curves: FuturesCurveView[] = [];
  for (const [cropId, spot] of Object.entries(market.pricesCents)
    .filter((entry) => Number.isFinite(entry[1]) && entry[1] > 0)
    .sort((left, right) => left[0].localeCompare(right[0]))) {
    const points: {
      deliveryDay: number;
      daysAhead: number;
      quoteCents: number;
    }[] = [];
    for (const daysAhead of FUTURES_CURVE_HORIZONS) {
      const deliveryDay = ((asOfDay - 1 + daysAhead) % 365) + 1;
      const quoteCents = futuresQuoteCents(
        market,
        cropId,
        deliveryDay,
        asOfDay,
        asOfYearIndex,
        asOfYearIndex + Math.floor((asOfDay - 1 + daysAhead) / 365),
      );
      if (!(quoteCents > 0)) continue;
      points.push({
        deliveryDay,
        daysAhead,
        quoteCents: Math.round(quoteCents),
      });
    }
    if (points.length === 0) continue;
    curves.push({ cropId, spotCents: Math.round(spot), points });
    if (curves.length >= MAX_FUTURES_CURVE_CROPS) break;
  }
  return curves;
}

/** Pest profiles that apply to each field's standing crop, flagged provisional. */
function pestDeskView(
  fields: ToolSession['run']['state']['fields'],
): PestDeskView {
  const profiles = Object.values(PEST_PROFILES);
  return {
    fieldPests: fields
      .flatMap((field) => {
        const stand = field.cropStand;
        if (stand === undefined) return [];
        const rows = profiles
          .filter((profile) => (profile.cropIds ?? []).includes(stand.cropId))
          .filter(
            (profile) =>
              stand.stage === undefined ||
              profile.susceptibleStages === undefined ||
              profile.susceptibleStages.includes(stand.stage),
          )
          .slice(0, MAX_DESK_ARRAY)
          .map((profile) => ({
            profileId: profile.id,
            name: profile.name,
            kind: profile.kind,
            actionThreshold: profile.actionThreshold,
            maxYieldLossPct: profile.maxYieldLossPct,
            provisional: profile.provisional === true,
          }));
        return rows.length === 0
          ? []
          : [{ fieldId: field.id, cropId: stand.cropId, profiles: rows }];
      })
      .slice(0, MAX_DESK_ARRAY),
  };
}

export interface TurnContextInput {
  readonly session: ToolSession;
  readonly sessionView: SessionView;
  readonly turnId: string;
  readonly round: number;
  readonly phase: Phase;
  readonly maxRoundsPerPhase?: number;
}

/** Bounded per-machine detail; every field comes from persisted machine state. */
function machineView(
  machine: ToolSession['run']['state']['machinery']['machines'][number],
): MachineView {
  const fuelTankL = machine.fuelTankL;
  const fuelCapacityL = machine.fuelCapacityL;
  const calibration: MachineCalibrationView[] = Object.entries(
    machine.calibrationDays ?? {},
  )
    .filter(
      (entry): entry is [string, number] =>
        typeof entry[1] === 'number' && Number.isFinite(entry[1]),
    )
    .map(([kind, lastCalibratedDayOrdinal]) => ({
      kind: kind.slice(0, MAX_DESK_STRING),
      lastCalibratedDayOrdinal,
    }))
    .slice(0, MAX_DESK_ARRAY);
  return {
    machineId: machine.machineId,
    name: machine.equipmentId ?? machine.machineId,
    condition: machine.condition,
    ...(machine.engineHours === null || machine.engineHours === undefined
      ? {}
      : { engineHours: machine.engineHours }),
    ...(machine.lastServiceEngineHours === undefined
      ? {}
      : { lastServiceEngineHours: machine.lastServiceEngineHours }),
    ...(machine.maintenanceScheduled === true ? { serviceDue: true } : {}),
    ...(machine.purchaseCostCents === undefined
      ? {}
      : { purchaseCostCents: machine.purchaseCostCents }),
    resaleValueCents: machine.resaleValueCents,
    ...(machine.fullConditionValueCents === undefined
      ? {}
      : { fullConditionValueCents: machine.fullConditionValueCents }),
    ...(machine.leased === true ? { leased: true } : {}),
    ...(machine.leaseExpiryDay === undefined
      ? {}
      : { leaseExpiryDay: machine.leaseExpiryDay }),
    ...(machine.leaseExpiryYearIndex === undefined
      ? {}
      : { leaseExpiryYearIndex: machine.leaseExpiryYearIndex }),
    ...(machine.outOfService === true ? { outOfService: true } : {}),
    ...(machine.repairTimeDays === undefined
      ? {}
      : { repairTimeDays: machine.repairTimeDays }),
    ...(machine.repairVendor === undefined
      ? {}
      : { repairVendor: machine.repairVendor }),
    ...(machine.attachmentId === undefined
      ? {}
      : { attachmentId: machine.attachmentId }),
    ...(machine.headerId === undefined ? {} : { headerId: machine.headerId }),
    ...(machine.installedFieldId === undefined
      ? {}
      : { installedFieldId: machine.installedFieldId }),
    ...(machine.leadTimeDays === undefined
      ? {}
      : { leadTimeDays: machine.leadTimeDays }),
    ...(machine.availableDay === undefined
      ? {}
      : { availableDay: machine.availableDay }),
    ...(machine.availableYearIndex === undefined
      ? {}
      : { availableYearIndex: machine.availableYearIndex }),
    ...(machine.partsStatus === undefined
      ? {}
      : { partsStatus: machine.partsStatus }),
    ...(machine.workshopJobId === undefined
      ? {}
      : { workshopJobId: machine.workshopJobId }),
    ...(machine.expressRequested === true ? { expressRequested: true } : {}),
    ...(fuelTankL === undefined ? {} : { fuelTankL }),
    ...(fuelCapacityL === undefined ? {} : { fuelCapacityL }),
    ...(fuelTankL === undefined ||
    fuelCapacityL === undefined ||
    fuelCapacityL <= 0
      ? {}
      : { fuelPct: Math.round((fuelTankL / fuelCapacityL) * 1000) / 10 }),
    ...(machine.winterDiesel === true ? { winterDiesel: true } : {}),
    ...(machine.grainTankBu === undefined
      ? {}
      : { grainTankBu: machine.grainTankBu }),
    ...(machine.grainTankCapacityBu === undefined
      ? {}
      : { grainTankCapacityBu: machine.grainTankCapacityBu }),
    ...(machine.onLoanTo === undefined ? {} : { onLoanTo: machine.onLoanTo }),
    ...(machine.odometerKm === undefined
      ? {}
      : { odometerKm: machine.odometerKm }),
    ...(machine.laidUp === true ? { laidUp: true } : {}),
    ...(calibration.length === 0 ? {} : { calibration }),
  };
}

/** Bounded field crop history; the diversity index mirrors the engine advisory. */
function fieldHistoryView(
  field: ToolSession['run']['state']['fields'][number],
  currentYearIndex: number,
): FieldHistoryView {
  const seasons = (field.fieldHistory ?? []).slice(-4).map((record) => ({
    cropId: record.cropId,
    yearIndex: record.yearIndex,
    ...(record.yieldPerAcre === undefined
      ? {}
      : { yieldPerAcre: record.yieldPerAcre }),
  }));
  const advisory = rotationDiversityAdvisory(field);
  const nextCrop = field.cropStand?.cropId;
  const rotation =
    nextCrop === undefined
      ? undefined
      : (() => {
          const verdict = rotationAcceptance({
            history: field.fieldHistory,
            cropId: nextCrop,
            currentYearIndex,
          });
          return {
            cropId: nextCrop,
            accepted: verdict.accepted,
            ...(verdict.rejected === true ? { rejected: true } : {}),
            yearsSince: verdict.yearsSince,
            requiredIntervalYears: verdict.requiredIntervalYears,
            consecutiveYears: verdict.consecutiveYears,
            penaltyFactor: verdict.penaltyFactor,
            reasons: verdict.reasons.slice(0, MAX_DESK_ARRAY),
            ...(verdict.advice === undefined ? {} : { advice: verdict.advice }),
          };
        })();
  return {
    fieldId: field.id,
    seasons,
    distinctCrops: advisory.distinctCrops,
    ...(advisory.diversityIndex === undefined
      ? {}
      : { diversityIndex: advisory.diversityIndex }),
    ...(rotation === undefined ? {} : { rotation }),
  };
}

export function buildTurnContext(input: TurnContextInput): TurnContext {
  const state = input.session.run.state;
  const observation = redactSeeds(buildObservation(state));
  const record = asRecord(observation);
  const financeRecord = asRecord(record['finance']);
  const rounds = asRecord(record['rounds']);
  const max = input.maxRoundsPerPhase ?? PHASE_WINDOWS[input.phase].maxRounds;
  const used = asNumber(rounds['used']) ?? input.session.roundsUsed;
  const left = asNumber(rounds['left']) ?? Math.max(0, max - used);
  const navCents =
    asNumber(financeRecord['navCents']) ?? terminalNavCents(state, 'completed');
  const finance: FinanceView = {
    cashCents: asNumber(financeRecord['cashCents']) ?? state.finance.cashCents,
    debtCents: asNumber(financeRecord['debtCents']) ?? state.finance.debtCents,
    operatingLineCents:
      asNumber(financeRecord['operatingLineCents']) ??
      state.finance.operatingLineCents,
    navCents,
  };
  const tools: ToolView[] = listToolViews(input.session);
  const machines = state.machinery.machines
    .map(machineView)
    .sort((left, right) => left.name.localeCompare(right.name));
  const workers = (state.labour?.workers ?? [])
    .filter((worker) => worker.employed)
    .map((worker) => ({
      workerId: worker.id,
      name: `${worker.role} (${worker.id})`,
      role: worker.role,
      skill: worker.skill,
      wageCentsPerHour: worker.hourlyWageCents,
      fatigue: worker.fatigue,
      ...(worker.morale === undefined ? {} : { morale: worker.morale }),
      certifications: [...(worker.certifications ?? [])],
      ...(worker.timeOffDays === undefined
        ? {}
        : { timeOffDays: worker.timeOffDays }),
      ...(worker.injury === undefined ? {} : { injured: true }),
      ...(worker.illness === undefined ? {} : { ill: true }),
    }))
    .sort((left, right) => left.name.localeCompare(right.name));
  const records = collectEntityRecords(state);
  const basePrices = state.market?.basePricesCents ?? {};
  const marketPrices = Object.entries(state.market?.pricesCents ?? {})
    .map(([productId, priceCents]) => {
      const base = basePrices[productId];
      return {
        productId,
        priceCents,
        ...(base === undefined || base === priceCents
          ? {}
          : { changeCents: priceCents - base }),
      };
    })
    .sort((left, right) => left.productId.localeCompare(right.productId))
    .slice(0, 300);
  const inventoryByProduct = new Map<
    string,
    {
      productId: string;
      unit: string;
      quantity: number;
      valueCents: number;
      lots: number;
    }
  >();
  for (const lot of state.inventory) {
    if (lot.quantity <= 0) continue;
    const key = `${lot.productId}\u0000${lot.unit}`;
    const entry = inventoryByProduct.get(key) ?? {
      productId: lot.productId,
      unit: lot.unit,
      quantity: 0,
      valueCents: 0,
      lots: 0,
    };
    entry.quantity += lot.quantity;
    entry.valueCents += lot.valueCents;
    entry.lots += 1;
    inventoryByProduct.set(key, entry);
  }
  const inventory = [...inventoryByProduct.values()]
    .map((entry) => ({
      ...entry,
      quantity: Math.round(entry.quantity * 100) / 100,
    }))
    .sort(
      (left, right) =>
        right.valueCents - left.valueCents ||
        left.productId.localeCompare(right.productId),
    )
    .slice(0, 200);
  const weatherDays: WeatherDayView[] = Array.from(
    { length: 7 },
    (_, offset) => {
      const absoluteDay = state.clock.day + offset;
      const day = ((((absoluteDay - 1) % 365) + 365) % 365) + 1;
      const weather = dailyWeather(input.session.run.seed, day);
      return {
        offset,
        day,
        tMinC: weather.tMinC,
        tMaxC: weather.tMaxC,
        precipMm: weather.precipMm,
        windMs: weather.windMs,
        relativeHumidityPct: weather.relativeHumidityPct,
        solarMj: weather.solarMj,
      };
    },
  );
  const weather: WeatherView = {
    today: record['weather'] ?? null,
    days: weatherDays,
  };
  const calendarDate = calendarDateFromRunDay(state.clock.day);
  const calendar: CalendarView = {
    yearIndex: state.clock.yearIndex,
    day: state.clock.day,
    phase: state.clock.phase,
    season: seasonForRunDay(state.clock.day),
    month: calendarDate.month,
    dayOfMonth: calendarDate.day,
    weekday: weekdayForRunDay(state.clock.day, state.clock.yearIndex),
  };
  const crops = input.session.run.catalog.crops.crops
    .map((crop) => {
      const rate = crop.planting.seed_rates[0];
      return {
        cropId: crop.id,
        name: crop.name,
        ...(crop.category === undefined ? {} : { category: crop.category }),
        ...(rate === undefined
          ? {}
          : { seedRateQuantity: rate.quantity, seedRateUnit: rate.unit }),
        daysToMaturity: crop.gdd.to_maturity_c_days,
        ...(crop.stand_life_years === undefined
          ? {}
          : { standLifeYears: crop.stand_life_years }),
      };
    })
    .sort((left, right) => left.name.localeCompare(right.name))
    .slice(0, 200);
  const products = input.session.run.catalog.products.products
    .map((product) => ({
      productId: product.id,
      name: product.name,
      category: product.category,
    }))
    .sort((left, right) => left.name.localeCompare(right.name))
    .slice(0, 500);
  const flowerView = flowerEnterpriseView(record['flowerEnterprise']);
  const housings = (state.housings ?? []).map((housing) => ({
    housingId: housing.id,
    name: `${housing.kind} (${housing.id})`,
    capacityHead: housing.capacityHead,
    condition: housing.condition,
  }));
  return {
    turnId: input.turnId,
    session: input.sessionView,
    observation,
    alerts: asArray(record['alerts']),
    deadlines: asArray(record['deadlines']),
    fields: asArray(record['fields']),
    herds: asArray(record['herds']),
    workOrders: asArray(record['workOrders']),
    machines,
    workers,
    housings,
    inventory,
    crops,
    products,
    records,
    marketPrices,
    weather,
    calendar,
    finance,
    desks: {
      ...buildDesks(record),
      crop: {
        fieldHistory: state.fields
          .map((field) => fieldHistoryView(field, state.clock.yearIndex))
          .slice(0, MAX_DESK_ARRAY),
      },
      market: {
        events: marketEventViews(state.events, state.clock.ticks, 4),
        recentCloses: recentClosesView(state.market?.closeHistory ?? []),
        ...(state.market?.spikeMultiplier === undefined
          ? {}
          : { spikeMultiplier: state.market.spikeMultiplier }),
        futuresCurve: futuresCurveViews(
          state.market,
          state.clock.day,
          state.clock.yearIndex,
        ),
      },
      ...(flowerView === undefined ? {} : { flowerEnterprise: flowerView }),
      pest: pestDeskView(state.fields),
      equipment: {
        ...(state.dryer === undefined
          ? {}
          : { dryer: dryerAssetView(state.dryer) }),
        forageLots: forageLotsView(
          (
            state.extendedSystems?.forage as
              | { readonly lots?: unknown }
              | undefined
          )?.lots,
        ),
      },
    },
    tools,
    roundBudget: { used, left, max },
  };
}
