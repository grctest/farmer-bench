import {
  accountBalanceCents,
  advancePhase,
  bankruptcyReason,
  buildObservation,
  CALIBRATION_INTERVAL_DAYS,
  calendarDateFromRunDay,
  CHART_OF_ACCOUNTS,
  dailyWeather,
  eventOfferReadouts,
  futuresQuoteCents,
  knowledgeFlagReadouts,
  marketCrop,
  PEST_PROFILES,
  PHASE_WINDOWS,
  rotationAcceptance,
  rotationDiversityAdvisory,
  seasonForRunDay,
  type ToolSession,
  terminalNavCents,
  townBoardRumours,
  weekdayForRunDay,
} from '../benchmark.ts';
import type {
  AdviceSignalView,
  AssetWatchDeskView,
  AutomationDeskView,
  BuyerStandingView,
  BuyerTermsView,
  CalendarView,
  CapacityView,
  CashFlowView,
  ContextBuiltAtView,
  ContractorBookingView,
  ContractorDeskView,
  ContractorServiceQuoteView,
  ContractorWeekQuoteView,
  ContractCardView,
  ContractTermsView,
  CounterpartyStandingView,
  CustomHireDeskView,
  CustomHireOfferView,
  DealerMachineView,
  DeskViews,
  DryerAssetView,
  ElevatorOwnerUnitsView,
  ElevatorSlotView,
  ElevatorView,
  FarmPlanAcreageView,
  FarmPlanDeskView,
  FeeBandView,
  FieldHistoryView,
  FinanceView,
  FlowerEnterpriseView,
  ForageLotView,
  ForageWindrowView,
  FinishedGoodView,
  ForecastView,
  FuelDeskView,
  FuturesCurveView,
  FuturesPositionView,
  GradedLotView,
  GuardStateView,
  HerdView,
  HerdWorkDeskView,
  InfrastructureDeskView,
  InfrastructureGateView,
  LabourDeskView,
  LandEnterpriseDeskView,
  LandEnterpriseEnrollmentView,
  LedgerDeskView,
  LenderDeskView,
  MachineCalibrationView,
  ManureApplicationView,
  ManureDeskView,
  ManureWindrowView,
  MachineView,
  MarketCloseView,
  MarketEventView,
  MarketingView,
  MarketPositionsView,
  NegotiationDeskView,
  NegotiationOfferView,
  NegotiationSessionView,
  NightCloseView,
  NoticeView,
  OptionPositionView,
  PendingInputView,
  ParlourCrewView,
  PastureDeskView,
  PastureLeaseView,
  PasturePaddockView,
  PastureStockingView,
  PestDeskView,
  Phase,
  PledgedLotView,
  PostharvestDeskView,
  PostharvestLineView,
  PoultryNextActionView,
  ProcessingBatchView,
  ProcessingLineProfileView,
  ProcessingLineView,
  ReceivableView,
  SaleableLotView,
  SalesDeskView,
  SessionView,
  SettlementReceiptBoardView,
  SettlementReceiptView,
  SpatialFieldView,
  SpatialView,
  SpeciesChoreView,
  StorageAlertView,
  StorageDeskView,
  StorageLotView,
  StorageStructureView,
  SupplyShockView,
  TaxDeskView,
  ToolView,
  ValueAddedDeskView,
  TurnContext,
  WeatherDayBandView,
  WeatherDayView,
  WeatherView,
  WorkOrderView,
} from '../protocol.ts';
import { memoryDeskView } from './memory-desk.ts';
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
  'typicalTestWeightLbPerBu',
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
  'maintenanceFloorCents',
  'equityCents',
  'marginCallAmountCents',
  'marginCallRisk',
  'marginCallDeadlineDay',
  'marginCallYearIndex',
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
  'expiresDay',
  'expiresYearIndex',
  'pnlCents',
  'marginFloorCents',
] as const;
const COUNTERPARTY_KEYS = [
  'counterpartyId',
  'score',
  'band',
  'priceMultiplier',
  'termsMultiplier',
  'reputationScore',
  'deliveryStanding',
  'deliveryMissPenaltyCents',
  'blacklisted',
  'blacklistCause',
] as const;
const FEE_BAND_KEYS = ['kind', 'label', 'cents'] as const;
const ELEVATOR_SLOT_KEYS = [
  'slotId',
  'elevatorId',
  'day',
  'capacityUnits',
  'bookedUnits',
  'farmBookedUnits',
  'availableUnits',
  'ownerId',
] as const;
const OWNER_UNITS_KEYS = ['ownerId', 'bookedUnits', 'sharePct'] as const;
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
  'p10',
  'p90',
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
  'wetHoldingLimitHours',
  'mycotoxinRiskIndex',
  'sampleGradeSuspected',
  'siloHeatingRisk',
  'oilseed',
  'grainTemperatureC',
  'clampCondition',
  'flowerGrade',
  'vaseLifeDaysRemaining',
  'turgorPct',
  'damagePct',
  'flowerUnit',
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
  const owners = list<ElevatorOwnerUnitsView>(
    elevator['bookedUnitsByOwner'],
    OWNER_UNITS_KEYS,
    (entry) => typeof entry.ownerId === 'string',
  );
  return {
    slots: list<ElevatorSlotView>(
      elevator['slots'],
      ELEVATOR_SLOT_KEYS,
      (entry) => typeof entry.slotId === 'string',
    ),
    capacityUnits: numberOr(elevator['capacityUnits'], 0),
    bookedUnits: numberOr(elevator['bookedUnits'], 0),
    ...(owners.length === 0 ? {} : { bookedUnitsByOwner: owners }),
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

type RunState = ToolSession['run']['state'];
type MarketContract = NonNullable<
  NonNullable<RunState['market']>['contracts']
>[number];
type NegotiationSession = NonNullable<
  NonNullable<RunState['negotiation']>['sessions']
>[number];
type ElevatorSettlement = NonNullable<
  NonNullable<RunState['elevator']>['settlements']
>[number];

/** Effective pricing variant, mirroring the engine's `contractPricingType`. */
function contractVariant(contract: MarketContract): string {
  return contract.pricingVariant ?? contract.type ?? 'forward';
}

/** Typed contract rows, open first and then by delivery date and id. */
function contractCardViews(
  contracts: readonly MarketContract[],
): ContractCardView[] {
  return [...contracts]
    .sort(
      (left, right) =>
        Number(left.status !== 'open') - Number(right.status !== 'open') ||
        left.deliveryYearIndex - right.deliveryYearIndex ||
        left.deliveryDay - right.deliveryDay ||
        left.id.localeCompare(right.id),
    )
    .slice(0, MAX_DESK_ARRAY)
    .map((contract) => ({
      id: contract.id,
      variant: contractVariant(contract),
      cropId: contract.cropId,
      buyer: contract.buyer,
      quantity: contract.quantity,
      unit: contract.unit,
      priceCentsPerUnit: contract.priceCentsPerUnit,
      deliveredQuantity: contract.deliveredQuantity,
      remainingQuantity: Math.max(
        0,
        contract.quantity - contract.deliveredQuantity,
      ),
      shortfallQuantity: contract.shortfallQuantity,
      status: contract.status,
      deliveryYearIndex: contract.deliveryYearIndex,
      deliveryDay: contract.deliveryDay,
      ...(contract.deliverySlot === undefined
        ? {}
        : { deliverySlot: contract.deliverySlot }),
      ...(contract.basisCentsPerUnit === undefined
        ? {}
        : { basisCentsPerUnit: contract.basisCentsPerUnit }),
      ...(contract.htaPriced === undefined
        ? {}
        : { htaPriced: contract.htaPriced }),
      ...(contract.receivableCents === undefined
        ? {}
        : { receivableCents: contract.receivableCents }),
      ...(contract.paymentYearIndex === undefined
        ? {}
        : { paymentYearIndex: contract.paymentYearIndex }),
      ...(contract.paymentDay === undefined
        ? {}
        : { paymentDay: contract.paymentDay }),
      settlementCents: contract.settlementCents,
      ...(contract.capacityBu === undefined
        ? {}
        : { capacityBu: contract.capacityBu }),
      ...(contract.maxMoisturePct === undefined
        ? {}
        : { maxMoisturePct: contract.maxMoisturePct }),
      enablingTool: 'get_contract_terms',
    }));
}

/** Outstanding buyer receivables, soonest due first. */
function receivableViews(
  contracts: readonly MarketContract[],
): ReceivableView[] {
  return contracts
    .filter((contract) => (contract.receivableCents ?? 0) > 0)
    .sort(
      (left, right) =>
        (left.paymentYearIndex ?? left.deliveryYearIndex) -
          (right.paymentYearIndex ?? right.deliveryYearIndex) ||
        (left.paymentDay ?? left.deliveryDay) -
          (right.paymentDay ?? right.deliveryDay) ||
        left.id.localeCompare(right.id),
    )
    .slice(0, MAX_DESK_ARRAY)
    .map((contract) => ({
      contractId: contract.id,
      buyer: contract.buyer,
      dueYearIndex: contract.paymentYearIndex ?? contract.deliveryYearIndex,
      dueDay: contract.paymentDay ?? contract.deliveryDay,
      amountCents: contract.receivableCents ?? 0,
      status: contract.status,
    }));
}

/**
 * Negotiation sessions with the hidden walk-away price withheld. Offers keep
 * the farmer's own rounds plus the latest counterparty round, the same subset
 * the negotiation tool publishes.
 */
function negotiationSessionViews(
  sessions: readonly NegotiationSession[],
): NegotiationSessionView[] {
  return sessions.slice(0, MAX_DESK_ARRAY).map((session) => {
    const latestCounterpartyRound = session.offers.reduce(
      (latest, offer) =>
        offer.by === 'counterparty' ? Math.max(latest, offer.round) : latest,
      -1,
    );
    const agreedOffer =
      session.status === 'accepted'
        ? [...session.offers].reverse().find((offer) => offer.by === 'farmer')
        : undefined;
    return {
      id: session.id,
      counterpartyId: session.counterpartyId,
      counterpartyKind: session.counterpartyKind,
      subjectKind: session.subjectKind,
      ...(session.subjectId === undefined
        ? {}
        : { subjectId: session.subjectId }),
      status: session.status,
      openedYearIndex: session.openedYearIndex,
      openedDay: session.openedDay,
      ...(session.expiresYearIndex === undefined
        ? {}
        : { expiresYearIndex: session.expiresYearIndex }),
      ...(session.expiresDay === undefined
        ? {}
        : { expiresDay: session.expiresDay }),
      maxRounds: session.maxRounds,
      ...(session.relationshipScore === undefined
        ? {}
        : { relationshipScore: session.relationshipScore }),
      ...(() => {
        const factor = (session as { readonly relationshipFactor?: number })
          .relationshipFactor;
        return typeof factor === 'number' ? { relationshipFactor: factor } : {};
      })(),
      offers: session.offers
        .filter(
          (offer) =>
            offer.by === 'farmer' || offer.round === latestCounterpartyRound,
        )
        .slice(-12)
        .map(
          (offer): NegotiationOfferView => ({
            round: offer.round,
            by: offer.by,
            priceCents: offer.priceCents,
            ...(offer.quantity === undefined
              ? {}
              : { quantity: offer.quantity }),
            ...(offer.unit === undefined ? {} : { unit: offer.unit }),
            yearIndex: offer.yearIndex,
            day: offer.day,
          }),
        ),
      agreedPriceCents: agreedOffer?.priceCents ?? null,
      enablingTool: 'get_negotiation_status',
    };
  });
}

function contractsView(
  raw: unknown,
  state: RunState,
): ContractTermsView | undefined {
  const contracts = asRecord(raw);
  const book = state.market?.contracts ?? [];
  const cards = contractCardViews(book);
  const receivables = receivableViews(book);
  const negotiations = negotiationSessionViews(
    state.negotiation?.sessions ?? [],
  );
  if (
    Object.keys(contracts).length === 0 &&
    cards.length === 0 &&
    negotiations.length === 0
  ) {
    return undefined;
  }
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
    contracts: cards,
    receivables,
    negotiations,
    unpublished: [
      {
        field: 'contractVariantComparison',
        reason:
          'The engine stores signed contracts, not a side-by-side quote for each forward/HTA variant.',
      },
    ],
  };
}

/** Persisted settlement receipts, newest first, as posted. */
function settlementReceiptBoardView(
  settlements: readonly ElevatorSettlement[],
): SettlementReceiptBoardView | undefined {
  if (settlements.length === 0) return undefined;
  const newestFirst = [...settlements].sort(
    (left, right) =>
      right.yearIndex - left.yearIndex ||
      right.day - left.day ||
      left.ticketId.localeCompare(right.ticketId),
  );
  const receipts: SettlementReceiptView[] = newestFirst
    .slice(0, MAX_DESK_ARRAY)
    .map((settlement) => ({
      ticketId: settlement.ticketId,
      lotId: settlement.lotId,
      yearIndex: settlement.yearIndex,
      day: settlement.day,
      netCents: settlement.netCents,
      ...(settlement.workOrderId === undefined
        ? {}
        : { workOrderId: settlement.workOrderId }),
    }));
  return {
    receipts,
    totalCents: settlements.reduce(
      (total, settlement) => total + settlement.netCents,
      0,
    ),
    ...(settlements.length > receipts.length ? { truncated: true } : {}),
    unpublished: [
      {
        field: 'lineItems',
        reason:
          'The persisted settlement record stores the posted net, not the ticket lines.',
      },
      {
        field: 'estimateStamp',
        reason:
          'The estimate behind a posting is not persisted with the receipt.',
      },
    ],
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

function salesView(raw: unknown, state: RunState): SalesDeskView | undefined {
  const sales = asRecord(raw);
  const lots = list<SaleableLotView>(
    sales['saleableLots'],
    SALEABLE_LOT_KEYS,
    (entry) => typeof entry.lotId === 'string',
  );
  const positions = positionsView(sales['marketPositions']);
  const standing = buyerStandingView(sales['buyerStanding']);
  const elevator = elevatorView(sales['elevator']);
  const marketing = marketingView(sales['marketing']);
  const contracts = contractsView(sales['contracts'], state);
  const buyerTerms = buyerTermsView(sales['buyerTerms']);
  const customHire = customHireView(sales['customHire']);
  const settlementReceipts = settlementReceiptBoardView(
    state.elevator?.settlements ?? [],
  );
  if (
    Object.keys(sales).length === 0 &&
    contracts === undefined &&
    settlementReceipts === undefined
  ) {
    return undefined;
  }
  const view: Record<string, unknown> = {
    ...(lots.length === 0 ? {} : { saleableLots: lots }),
    ...(positions === undefined ? {} : { marketPositions: positions }),
    ...(standing === undefined ? {} : { buyerStanding: standing }),
    ...(elevator === undefined ? {} : { elevator }),
    ...(marketing === undefined ? {} : { marketing }),
    ...(contracts === undefined ? {} : { contracts }),
    ...(buyerTerms === undefined ? {} : { buyerTerms }),
    ...(customHire === undefined ? {} : { customHire }),
    ...(settlementReceipts === undefined ? {} : { settlementReceipts }),
  };
  for (const key of [
    'parkedOrders',
    'credentials',
    'auctions',
    'culls',
    'disposal',
    'programHints',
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

const MANURE_WINDROW_KEYS = [
  'id',
  'facilityId',
  'feedstockKg',
  'finishedKg',
  'turnCount',
  'temperatureC',
  'cured',
  'stage',
  'ageDays',
  'cureTargetDays',
  'lastTurnDay',
  'lastTurnYearIndex',
] as const;
const MANURE_APPLICATION_KEYS = [
  'id',
  'fieldId',
  'herdId',
  'yearIndex',
  'day',
  'manureKg',
  'acres',
  'applicationMethod',
  'appliedNitrogenLb',
  'phosphorusP2o5Lb',
  'potassiumK2oLb',
  'efficacyFactor',
  'setbackBreach',
  'enablingTool',
] as const;

/**
 * Manure hub slice: storage cards, compost, land return and the MMP facts the
 * desk can actually read. Values the engine does not publish are listed in
 * `unpublished` with a reason rather than reconstructed.
 */
function manureDeskView(
  raw: unknown,
  state: ToolSession['run']['state'],
): ManureDeskView | undefined {
  const manure = asRecord(raw);
  if (Object.keys(manure).length === 0) return undefined;
  const mmpRaw = asRecord(manure['mmp']);
  const facilities = asArray(manure['storage'])
    .slice(0, MAX_DESK_ARRAY)
    .flatMap((entry) => {
      const facility = asRecord(entry);
      const id = str(facility['id']);
      if (id === undefined) return [];
      const enablingTool = str(facility['enablingTool']);
      return [
        {
          id,
          kind: str(facility['kind']) ?? 'unknown',
          label: str(facility['label']) ?? 'Manure storage',
          capacityKg: numberOr(facility['capacityKg'], 0),
          levelKg: numberOr(facility['levelKg'], 0),
          fillPct: numberOr(facility['fillPct'], 0),
          freeboardKg: numberOr(facility['freeboardKg'], 0),
          daysToFull: numberOr(facility['daysToFull'], 0),
          overflowFineCents: numberOr(facility['overflowFineCents'], 0),
          conditionPct: numberOr(facility['conditionPct'], 0),
          ...(enablingTool === undefined ? {} : { enablingTool }),
        },
      ];
    });
  const windrows = asArray(manure['windrows'])
    .slice(0, MAX_DESK_ARRAY)
    .flatMap((entry) => {
      const windrow = asRecord(entry);
      const id = str(windrow['id']);
      if (id === undefined) return [];
      const picked = pick(windrow, MANURE_WINDROW_KEYS);
      const stage = picked['stage'];
      return [
        {
          ...picked,
          stage:
            stage === 'ready' || stage === 'curing' || stage === 'turning'
              ? stage
              : 'turning',
        } as unknown as ManureWindrowView,
      ];
    });
  const applications = asArray(manure['applications'])
    .slice(0, MAX_DESK_ARRAY)
    .flatMap((entry) => {
      const application = asRecord(entry);
      const id = str(application['id']);
      if (id === undefined) return [];
      const warnings = stringList(application['setbackWarnings']);
      return [
        {
          ...pick(application, MANURE_APPLICATION_KEYS),
          ...(warnings.length === 0 ? {} : { setbackWarnings: warnings }),
        } as unknown as ManureApplicationView,
      ];
    });
  const ledgerRaw = asRecord(manure['massLedger']);
  const massLedger =
    Object.keys(ledgerRaw).length === 0
      ? undefined
      : {
          filledKg: numberOr(ledgerRaw['filledKg'], 0),
          appliedKg: numberOr(ledgerRaw['appliedKg'], 0),
          hauledKg: numberOr(ledgerRaw['hauledKg'], 0),
          windrowFeedKg: numberOr(ledgerRaw['windrowFeedKg'], 0),
          clampLossKg: numberOr(ledgerRaw['clampLossKg'], 0),
        };
  const storageKinds = asArray(manure['storageKinds'])
    .slice(0, MAX_DESK_ARRAY)
    .flatMap((entry) => {
      const storageKind = asRecord(entry);
      const kind = str(storageKind['kind']);
      if (kind === undefined) return [];
      return [
        {
          kind,
          label: str(storageKind['label']) ?? 'Manure storage',
          overflowFineCents: numberOr(storageKind['overflowFineCents'], 0),
        },
      ];
    });
  const plan = state.extendedSystems?.compliance?.manureManagementPlan;
  const filings = plan?.filings ?? [];
  const latest = filings[filings.length - 1];
  const enablingTool = str(mmpRaw['enablingTool']);
  return {
    facilities,
    storageKinds,
    windrows,
    applications,
    ...(massLedger === undefined ? {} : { massLedger }),
    mmp: {
      planFiled: mmpRaw['planFiled'] === true,
      annualUpdateDue: mmpRaw['annualUpdateDue'] === true,
      annualUpdateOverdue: mmpRaw['annualUpdateOverdue'] === true,
      overduePenaltyCents: numberOr(mmpRaw['overduePenaltyCents'], 0),
      recordCount: numberOr(mmpRaw['recordCount'], 0),
      thresholdAu: numberOr(mmpRaw['thresholdAu'], 0),
      initialFeePaid: plan?.initialFeePaid === true,
      anniversaryMonth: plan?.anniversaryMonth ?? null,
      ...(plan?.lastAnnualFeePaidYearIndex === undefined
        ? {}
        : { lastAnnualFeePaidYearIndex: plan.lastAnnualFeePaidYearIndex }),
      ...(latest === undefined
        ? {}
        : {
            lastFiling: {
              id: latest.id,
              kind: latest.kind,
              yearIndices: latest.coveredCropYearIndices
                .slice(0, MAX_DESK_ARRAY)
                .map((year) => year),
              animalUnitCapacity: latest.animalUnitCapacity,
              feeCents: latest.feeCents,
              retainedThroughYearIndex: latest.recordsRetainedThroughYearIndex,
              filedYearIndex: latest.filedAt.yearIndex,
              filedDay: latest.filedAt.day,
            },
          }),
      ...(enablingTool === undefined ? {} : { enablingTool }),
    },
    unpublished: [
      {
        field: 'Animal units',
        reason:
          'get_mmp_status quotes current effective AU from design capacity and herd; the desk shows the AU recorded at the last filing instead of guessing.',
      },
      {
        field: 'Penalty history',
        reason:
          'Waste penalties are posted to the ledger and notices; the desk does not reconstruct them.',
      },
    ],
  };
}

const PROCESSING_LINE_KEYS = [
  'id',
  'kind',
  'label',
  'capacityKgPerDay',
  'usedTodayKg',
  'remainingKg',
  'yieldRatio',
  'shelfLifeDays',
  'salePriceCentsPerKg',
  'inputProductId',
  'capitalCents',
] as const;
const PROCESSING_BATCH_KEYS = [
  'id',
  'lineId',
  'outputLotId',
  'kind',
  'producedYearIndex',
  'producedDay',
  'shelfLifeDays',
  'spoiled',
  'sourceLotId',
  'processedKg',
  'ageDays',
  'daysToExpiry',
  'outputQuantity',
  'outputUnit',
  'outputValueCents',
  'outputProductId',
  'outputGrade',
] as const;
const FINISHED_GOOD_KEYS = [
  'lotId',
  'productId',
  'quantity',
  'unit',
  'valueCents',
  'grade',
  'sourceLotId',
  'registerPriceCentsPerKg',
  'estimatedRevenueCents',
  'spoiled',
  'salvageValueCents',
] as const;
const LINE_PROFILE_KEYS = [
  'kind',
  'label',
  'capitalCents',
  'capacityKgPerDay',
  'yieldRatio',
  'shelfLifeDays',
  'salePriceCentsPerKg',
  'inputProductId',
  'labourMinutesPerKg',
  'energyCentsPerKg',
] as const;

/** Value-added slice: lines with remaining capacity, dated batches, finished goods. */
function valueAddedDeskView(raw: unknown): ValueAddedDeskView | undefined {
  const valueAdded = asRecord(raw);
  if (Object.keys(valueAdded).length === 0) return undefined;
  const withAliases = (
    entry: unknown,
    keys: readonly string[],
  ): Record<string, unknown> => {
    const source = asRecord(entry);
    return {
      ...pick(source, keys),
      inputAliases: stringList(source['inputAliases']),
    };
  };
  return {
    hasLines: valueAdded['hasLines'] === true,
    lineCount: numberOr(valueAdded['lineCount'], 0),
    maxLines: numberOr(valueAdded['maxLines'], 0),
    batchCount: numberOr(valueAdded['batchCount'], 0),
    batchesInFlight: numberOr(valueAdded['batchesInFlight'], 0),
    spoiledBatches: numberOr(valueAdded['spoiledBatches'], 0),
    lines: asArray(valueAdded['lines'])
      .slice(0, MAX_DESK_ARRAY)
      .map((entry) => withAliases(entry, PROCESSING_LINE_KEYS))
      .filter((entry) => typeof entry.id === 'string') as unknown as ProcessingLineView[],
    batches: list<ProcessingBatchView>(
      valueAdded['batches'],
      PROCESSING_BATCH_KEYS,
      (entry) => typeof entry.id === 'string',
    ),
    finishedLots: list<FinishedGoodView>(
      valueAdded['finishedLots'],
      FINISHED_GOOD_KEYS,
      (entry) => typeof entry.lotId === 'string',
    ),
    lineCatalog: asArray(valueAdded['lineCatalog'])
      .slice(0, MAX_DESK_ARRAY)
      .map((entry) => withAliases(entry, LINE_PROFILE_KEYS))
      .filter(
        (entry) => typeof entry.kind === 'string',
      ) as unknown as ProcessingLineProfileView[],
  };
}

const POSTHARVEST_LINE_KEYS = [
  'id',
  'kind',
  'capacityKgPerDay',
  'remainingKg',
] as const;
const GRADED_LOT_KEYS = [
  'lotId',
  'grade',
  'ageDays',
  'shelfLifeDays',
  'quantity',
  'unit',
  'valueCents',
  'spoiled',
  'enablingTool',
] as const;

/** Packhouse slice: lines with remaining capacity and dated graded lots. */
function postharvestDeskView(raw: unknown): PostharvestDeskView | undefined {
  const postharvest = asRecord(raw);
  if (Object.keys(postharvest).length === 0) return undefined;
  return {
    lineCount: numberOr(postharvest['lineCount'], 0),
    maxLines: numberOr(postharvest['maxLines'], 0),
    processedKgToday: numberOr(postharvest['processedKgToday'], 0),
    lines: list<PostharvestLineView>(
      postharvest['lines'],
      POSTHARVEST_LINE_KEYS,
      (entry) => typeof entry.id === 'string',
    ),
    gradedLots: list<GradedLotView>(
      postharvest['gradedLots'],
      GRADED_LOT_KEYS,
      (entry) => typeof entry.lotId === 'string',
    ),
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
  'standStage',
  'enablingTool',
  'nextEnablingTool',
  'recordedOnly',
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
        ...(typeof week['baseRateCents'] === 'number'
          ? { baseRateCents: week['baseRateCents'] }
          : {}),
      };
    });
  const nextWeek = quote['nextWeekWithCapacity'];
  const nextAvailable = quote['nextAvailableWeek'];
  return {
    firstWeek,
    weeks,
    ...(typeof quote['peakWeek'] === 'number'
      ? { peakWeek: quote['peakWeek'] }
      : {}),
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
  const plant = contractorServiceQuote(quotes['plant']);
  const score = contractor['contractorScore'];
  const band = contractor['contractorBand'];
  const allocationFactor = contractor['contractorAllocationFactor'];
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
    drill === undefined &&
    plant === undefined
      ? {}
      : {
          quotes: {
            ...(spraying === undefined ? {} : { spraying }),
            ...(combine === undefined ? {} : { combineHarvest: combine }),
            ...(till === undefined ? {} : { till }),
            ...(drill === undefined ? {} : { drill }),
            ...(plant === undefined ? {} : { plant }),
          },
        }),
    ...(typeof score === 'number' ? { contractorScore: score } : {}),
    ...(typeof band === 'string' ? { contractorBand: band } : {}),
    ...(typeof allocationFactor === 'number'
      ? { contractorAllocationFactor: allocationFactor }
      : {}),
    ...(typeof bookingsCapacity === 'number'
      ? { bookingsRemainingCapacityPct: bookingsCapacity }
      : {}),
    npcContractorCapacityPct: numberOr(
      contractor['npcContractorCapacityPct'],
      0,
    ),
  };
}

function pledgedLotView(raw: unknown): PledgedLotView | undefined {
  const lot = asRecord(raw);
  const lotId = str(lot['lotId']);
  if (lotId === undefined) return undefined;
  return {
    lotId,
    valueCents: numberOr(lot['valueCents'], 0),
    warehouseReceipt: lot['warehouseReceipt'] === true,
    payoffReady: lot['payoffReady'] === true,
    lienReleased: lot['lienReleased'] === true,
  };
}

/**
 * Lender slice: pledged lots, borrowing base, covenant review day and the
 * tools that release or pay off a lien. Missing lists project empty, never
 * a guessed id.
 */
function lenderDeskView(raw: unknown): LenderDeskView | undefined {
  const lender = asRecord(raw);
  if (Object.keys(lender).length === 0) return undefined;
  const ids = (value: unknown): string[] =>
    asArray(value)
      .slice(0, MAX_DESK_ARRAY)
      .flatMap((entry) => (typeof entry === 'string' ? [entry] : []));
  const enablingTool = str(lender['enablingTool']);
  const payoffEnablingTool = str(lender['payoffEnablingTool']);
  return {
    pledgedCollateralIds: ids(lender['pledgedCollateralIds']),
    payoffReadyIds: ids(lender['payoffReadyIds']),
    releasedLienIds: ids(lender['releasedLienIds']),
    pledgedLots: asArray(lender['pledgedLots'])
      .slice(0, MAX_DESK_ARRAY)
      .flatMap((entry) => {
        const view = pledgedLotView(entry);
        return view === undefined ? [] : [view];
      }),
    receiptedGrainCents: numberOr(lender['receiptedGrainCents'], 0),
    advanceCents: numberOr(lender['advanceCents'], 0),
    enforcementActive: lender['enforcementActive'] === true,
    nextCovenantCheckDay: numberOr(lender['nextCovenantCheckDay'], 0),
    ...(enablingTool === undefined ? {} : { enablingTool }),
    ...(payoffEnablingTool === undefined ? {} : { payoffEnablingTool }),
  };
}

/**
 * Tax slice: the engine's year-to-date income, tax due, prepaid and balance.
 * Absent figures project as zero only where the engine always publishes the
 * object; an empty block stays absent rather than showing a zero return.
 */
function taxDeskView(raw: unknown): TaxDeskView | undefined {
  const tax = asRecord(raw);
  if (Object.keys(tax).length === 0) return undefined;
  return {
    incomeCents: numberOr(tax['incomeCents'], 0),
    taxDueCents: numberOr(tax['taxDueCents'], 0),
    prepaidCents: numberOr(tax['prepaidCents'], 0),
    balanceDueCents: numberOr(tax['balanceDueCents'], 0),
    filedThisYear: tax['filedThisYear'] === true,
    extensionThisYear: tax['extensionThisYear'] === true,
  };
}

/**
 * Employer slice: the penalty disclosure and labour reserve the engine
 * publishes. A missing reserve keeps its bond at zero and says it is not
 * configured rather than implying a funded reserve.
 */
function labourDeskView(
  complianceRaw: unknown,
  reserveRaw: unknown,
): LabourDeskView | undefined {
  const compliance = asRecord(complianceRaw);
  const reserve = asRecord(reserveRaw);
  if (
    Object.keys(compliance).length === 0 &&
    Object.keys(reserve).length === 0
  ) {
    return undefined;
  }
  const lastPenalty = asRecord(compliance['lastPenaltyNight']);
  const lastDraw = asRecord(reserve['lastDraw']);
  const enablingTool = str(compliance['enablingTool']);
  const reserveEnablingTool = str(reserve['enablingTool']);
  return {
    assessedPenaltyCents: numberOr(compliance['assessedPenaltyCents'], 0),
    penaltyNoticeCount: numberOr(compliance['penaltyNoticeCount'], 0),
    ...(typeof lastPenalty['yearIndex'] !== 'number' ||
    typeof lastPenalty['day'] !== 'number'
      ? {}
      : {
          lastPenaltyNight: {
            yearIndex: lastPenalty['yearIndex'],
            day: lastPenalty['day'],
          },
        }),
    unfiledMarkers: asArray(compliance['unfiledMarkers'])
      .slice(0, MAX_DESK_ARRAY)
      .flatMap((entry) => (typeof entry === 'string' ? [entry] : [])),
    reserveBondCents: numberOr(reserve['bondCents'], 0),
    onCallHead: numberOr(reserve['onCallHead'], 0),
    reserveConfigured: reserve['configured'] === true,
    ...(typeof lastDraw['yearIndex'] !== 'number' ||
    typeof lastDraw['day'] !== 'number'
      ? {}
      : {
          reserveLastDraw: {
            yearIndex: lastDraw['yearIndex'],
            day: lastDraw['day'],
          },
        }),
    ...(enablingTool === undefined ? {} : { enablingTool }),
    ...(reserveEnablingTool === undefined ? {} : { reserveEnablingTool }),
    freshAsOfDay: numberOr(compliance['freshAsOfDay'], 0),
  };
}

/** Newest journal postings carried to the Money tab; older ones stay in the run store. */
const MAX_LEDGER_POSTINGS = 12;

/**
 * Money tab slice: the engine's own trial balance and journal, plus cash on
 * hand beside the ledger cash account so any difference is shown, not hidden.
 * Bankruptcy comes from the engine reason function, never from a caller flag.
 */
function ledgerDeskView(state: ToolSession['run']['state']): LedgerDeskView {
  const ledger = state.ledger;
  return {
    trialBalance: CHART_OF_ACCOUNTS.map((account) => ({
      accountId: account.id,
      type: account.type,
      balanceCents: accountBalanceCents(ledger, account.id),
    })).filter((row) => row.balanceCents !== 0),
    postings: ledger.postings.slice(-MAX_LEDGER_POSTINGS).map((posting) => ({
      id: posting.id,
      memo: posting.memo,
      day: posting.day,
      phase: posting.phase,
      tick: posting.tick,
      entries: posting.entries.map((entry) => ({
        accountId: entry.accountId,
        direction: entry.direction,
        amountCents: entry.amountCents,
      })),
    })),
    postingTotal: ledger.postings.length,
    cashAccountCents: accountBalanceCents(ledger, 'cash'),
    cashOnHandCents: state.finance.cashCents,
    closed: ledger.closed === true,
    ...(ledger.closedAtTick === undefined
      ? {}
      : { closedAtTick: ledger.closedAtTick }),
    bankruptcyReason: bankruptcyReason(state),
  };
}

/**
 * Pasture slice: the engine's graze readout (rest, parasite and residual
 * bands, rotation verdict), its stocking pressure rows and grazing reserve,
 * plus the grazing leases persisted on state. Values are forwarded, never
 * recomputed; the one division is the per-acre rent the agreement does not
 * store separately.
 */
function pastureDeskView(
  record: Record<string, unknown>,
  state: ToolSession['run']['state'],
): PastureDeskView | undefined {
  const derived = asRecord(asRecord(record['infrastructure'])['derived']);
  const graze = asArray(derived['graze']);
  const stockingRaw = asArray(derived['stocking']);
  const reserveRaw = asRecord(derived['grazingReserve']);
  const pastureAcres = numberOr(derived['pastureAcres'], 0);
  const acresPerAum = numberOr(derived['acresPerAum'], 1);
  const paddocks: PasturePaddockView[] = graze
    .slice(0, MAX_DESK_ARRAY)
    .flatMap((entry) => {
      const row = asRecord(entry);
      const paddockId = str(row['paddockId']);
      if (paddockId === undefined) return [];
      const rotation = asRecord(row['rotation']);
      const acres = asNumber(row['acres']);
      const forageKgHa = asNumber(row['forageKgHa']);
      const residualBand = str(row['residualBand']);
      const parasiteBand = str(row['parasiteBand']);
      const herdId = str(row['herdId']);
      return [
        {
          paddockId,
          ...(acres === undefined ? {} : { acres }),
          ...(forageKgHa === undefined ? {} : { forageKgHa }),
          residualCm: asNumber(row['residualCm']) ?? null,
          residualBand:
            residualBand === 'ok' || residualBand === 'low'
              ? residualBand
              : 'unknown',
          restDays: numberOr(row['restDays'], 0),
          restDaysRequired: numberOr(row['restDaysRequired'], 0),
          parasiteLoad: numberOr(row['parasiteLoad'], 0),
          parasiteBand:
            parasiteBand === 'clean' ||
            parasiteBand === 'low' ||
            parasiteBand === 'moderate' ||
            parasiteBand === 'high'
              ? parasiteBand
              : 'high',
          daysToClean: numberOr(row['daysToClean'], 0),
          fenceOk: row['fenceOk'] !== false,
          waterHeated: row['waterHeated'] === true,
          herdId: herdId ?? null,
          rotation: {
            ok: rotation['ok'] === true,
            code: str(rotation['code']) ?? 'PASTURE_REST_REQUIRED',
            restDaysShort: numberOr(rotation['restDaysShort'], 0),
          },
          basis: str(row['basis']) ?? '',
          enablingTool: str(row['enablingTool']) ?? 'manage_pasture',
        },
      ];
    });
  const stocking: PastureStockingView[] = stockingRaw
    .slice(0, MAX_DESK_ARRAY)
    .flatMap((entry) => {
      const row = asRecord(entry);
      const herdId = str(row['herdId']);
      if (herdId === undefined) return [];
      return [
        {
          herdId,
          speciesId: str(row['speciesId']) ?? 'unknown',
          head: numberOr(row['head'], 0),
          animalUnits: numberOr(row['animalUnits'], 0),
          pastureAcres: numberOr(row['pastureAcres'], pastureAcres),
          densityAuHa: numberOr(row['densityAuHa'], 0),
          sustainableAuHa: numberOr(row['sustainableAuHa'], 0),
          conditionPenalty: numberOr(row['conditionPenalty'], 0),
          mortalityUplift: numberOr(row['mortalityUplift'], 0),
          overstocked: row['overstocked'] === true,
          basis: str(row['basis']) ?? '',
          enablingTool: str(row['enablingTool']) ?? 'assign_pasture',
        },
      ];
    });
  const reserve =
    typeof reserveRaw['pastureAcres'] === 'number'
      ? {
          pastureAcres: numberOr(reserveRaw['pastureAcres'], 0),
          estimatedHayKg: numberOr(reserveRaw['estimatedHayKg'], 0),
          silageQualityScore: numberOr(reserveRaw['silageQualityScore'], 0),
          basis: str(reserveRaw['basis']) ?? '',
        }
      : undefined;
  const grazingLeases = (state.leases?.agreements ?? []).filter(
    (agreement) =>
      agreement.structure === 'grazing' ||
      agreement.pastureFieldId !== undefined ||
      agreement.basis !== undefined,
  );
  const leases: PastureLeaseView[] = grazingLeases
    .slice(0, MAX_DESK_ARRAY)
    .map((agreement) => ({
      leaseId: agreement.leaseId,
      acres: agreement.acres,
      annualRentCents: agreement.annualRentCents,
      annualRentCentsPerAcre:
        agreement.acres > 0
          ? Math.round(agreement.annualRentCents / agreement.acres)
          : 0,
      ...(agreement.structure === undefined
        ? {}
        : { structure: agreement.structure }),
      ...(agreement.basis === undefined ? {} : { basis: agreement.basis }),
      ...(agreement.animalUnitMonths === undefined
        ? {}
        : { animalUnitMonths: agreement.animalUnitMonths }),
      ...(agreement.rateCentsPerAum === undefined
        ? {}
        : { rateCentsPerAum: agreement.rateCentsPerAum }),
      ...(agreement.pastureFieldId === undefined
        ? {}
        : { pastureFieldId: agreement.pastureFieldId }),
      ...(agreement.landlordId === undefined
        ? {}
        : { landlordId: agreement.landlordId }),
      ...(agreement.source === undefined ? {} : { source: agreement.source }),
      installments: [...agreement.installments],
      noticeDay: agreement.noticeDay,
      renewalDay: agreement.renewalDay,
      terminated: agreement.terminated,
      ...(agreement.noticeYearIndex === undefined
        ? {}
        : { noticeYearIndex: agreement.noticeYearIndex }),
      ...(agreement.renewalYearIndex === undefined
        ? {}
        : { renewalYearIndex: agreement.renewalYearIndex }),
    }));
  if (
    paddocks.length === 0 &&
    stocking.length === 0 &&
    leases.length === 0 &&
    pastureAcres <= 0
  ) {
    return undefined;
  }
  return {
    paddocks,
    stocking,
    ...(reserve === undefined ? {} : { reserve }),
    leases,
    pastureAcres,
    acresPerAum,
    ...(graze.length > paddocks.length ? { truncated: true } : {}),
    enablingTool: 'manage_pasture',
  };
}

/** Tools that read the filed whole-farm plan; the observation names none. */
const FARM_PLAN_TOOL = 'get_farm_plan_status';
const FARM_PLAN_VARIANCE_TOOL = 'get_farm_plan_variance';

/**
 * The whole-farm plan filed for the year, forwarded field by field. The plan
 * record stores a map of enterprise acres, so it is flattened to sorted rows
 * the desk can list; nothing is re-budgeted here.
 */
function farmPlanDeskView(raw: unknown): FarmPlanDeskView | undefined {
  const plan = asRecord(raw);
  const id = str(plan['id']);
  if (id === undefined) return undefined;
  const acreageByEnterprise: FarmPlanAcreageView[] = Object.entries(
    asRecord(plan['acreageByEnterprise']),
  )
    .flatMap(([enterpriseId, acres]) =>
      typeof acres === 'number' && Number.isFinite(acres)
        ? [{ enterpriseId, acres }]
        : [],
    )
    .sort((left, right) => left.enterpriseId.localeCompare(right.enterpriseId))
    .slice(0, MAX_DESK_ARRAY);
  const revision = asNumber(plan['revision']);
  const supersedes = str(plan['supersedes']);
  const note = str(plan['note']);
  return {
    id,
    yearIndex: numberOr(plan['yearIndex'], 0),
    filedYearIndex: numberOr(plan['filedYearIndex'], 0),
    filedDay: numberOr(plan['filedDay'], 0),
    plannedRevenueCents: numberOr(plan['plannedRevenueCents'], 0),
    plannedExpenseCents: numberOr(plan['plannedExpenseCents'], 0),
    capitalIntentCents: numberOr(plan['capitalIntentCents'], 0),
    acreageByEnterprise,
    ...(revision === undefined ? {} : { revision }),
    ...(supersedes === undefined ? {} : { supersedes }),
    ...(note === undefined ? {} : { note }),
    enablingTool: FARM_PLAN_TOOL,
    varianceEnablingTool: FARM_PLAN_VARIANCE_TOOL,
  };
}

/**
 * Negotiation room: the same redacted sessions the contract book carries, in
 * their own slice. The counterparty walk-away price is hidden in engine state
 * and is reported as unpublished instead of being reconstructed.
 */
function negotiationDeskView(
  state: ToolSession['run']['state'],
): NegotiationDeskView | undefined {
  const sessions = negotiationSessionViews(state.negotiation?.sessions ?? []);
  if (sessions.length === 0) return undefined;
  return {
    sessions,
    unpublished: [
      {
        field: 'reservationPriceCents',
        reason:
          'The counterparty walk-away price is hidden by design; only the offer history is published.',
      },
    ],
  };
}

/** One published custom-hire offer with its rate, units and licence gate. */
function customHireView(raw: unknown): CustomHireDeskView | undefined {
  const hire = asRecord(raw);
  const offers: CustomHireOfferView[] = asArray(hire['offers'])
    .flatMap((entry) => {
      const offer = asRecord(entry);
      const offerId = str(offer['offerId']);
      if (offerId === undefined) return [];
      return [
        {
          offerId,
          rateCents: numberOr(offer['rateCents'], 0),
          units: numberOr(offer['units'], 0),
          licenceRequired: offer['licenceRequired'] === true,
          enablingTool: str(offer['enablingTool']) ?? 'record_ancillary_income',
        },
      ];
    })
    .slice(0, MAX_DESK_ARRAY);
  if (offers.length === 0) return undefined;
  const capCents = asNumber(hire['capCents']);
  return {
    offers,
    buyerStanding: numberOr(hire['buyerStanding'], 0),
    capCents: capCents ?? null,
    enablingTool: str(hire['enablingTool']) ?? 'post_custom_offer',
  };
}

/**
 * Land-enterprise card from the engine's v6 readout: enrollments with their
 * duties, alerts, published bands and the early-exit clawback. The engine
 * computes each value; this function only bounds and reshapes it.
 */
function landEnterpriseDeskView(
  raw: unknown,
): LandEnterpriseDeskView | undefined {
  const slice = asRecord(raw);
  if (Object.keys(slice).length === 0) return undefined;
  const enrollments: LandEnterpriseEnrollmentView[] = asArray(
    slice['enrollments'],
  )
    .slice(0, MAX_DESK_ARRAY)
    .flatMap((entry) => {
      const row = asRecord(entry);
      const id = str(row['id']);
      const fieldId = str(row['fieldId']);
      if (id === undefined || fieldId === undefined) return [];
      const paymentDueDay = asNumber(row['paymentDueDay']);
      const duties = asArray(row['duties'])
        .slice(0, MAX_DESK_ARRAY)
        .flatMap((dutyRaw) => {
          const duty = asRecord(dutyRaw);
          const code = str(duty['code']);
          if (code === undefined) return [];
          const acknowledgedYearIndex = asNumber(duty['acknowledgedYearIndex']);
          const acknowledgedDay = asNumber(duty['acknowledgedDay']);
          return [
            {
              code,
              dueYearIndex: numberOr(duty['dueYearIndex'], 0),
              dueDay: numberOr(duty['dueDay'], 0),
              ...(acknowledgedYearIndex === undefined
                ? {}
                : { acknowledgedYearIndex }),
              ...(acknowledgedDay === undefined ? {} : { acknowledgedDay }),
              breached: duty['breached'] === true,
            },
          ];
        });
      return [
        {
          id,
          kind: str(row['kind']) ?? 'unknown',
          fieldId,
          acres: numberOr(row['acres'], 0),
          enrolledYearIndex: numberOr(row['enrolledYearIndex'], 0),
          enrolledDay: numberOr(row['enrolledDay'], 0),
          annualPaymentCents: numberOr(row['annualPaymentCents'], 0),
          ...(paymentDueDay === undefined ? {} : { paymentDueDay }),
          expiresYearIndex: numberOr(row['expiresYearIndex'], 0),
          duties,
        },
      ];
    });
  const alerts = asArray(slice['alerts'])
    .slice(0, MAX_DESK_ARRAY)
    .flatMap((entry) => {
      const row = asRecord(entry);
      const id = str(row['id']);
      if (id === undefined) return [];
      const enablingTool = str(row['enablingTool']);
      return [
        {
          id,
          kind: str(row['kind']) ?? 'event',
          message: str(row['message']) ?? '',
          severity: str(row['severity']) ?? 'low',
          ...(enablingTool === undefined ? {} : { enablingTool }),
        },
      ];
    });
  const bands = asArray(slice['bands'])
    .slice(0, MAX_DESK_ARRAY)
    .flatMap((entry) => {
      const band = asRecord(entry);
      const id = str(band['id']);
      if (id === undefined) return [];
      return [
        {
          id,
          label: str(band['label']) ?? id,
          annualPaymentCentsPerAcre: numberOr(
            band['annualPaymentCentsPerAcre'],
            0,
          ),
          restrictsCropping: band['restrictsCropping'] === true,
          notice: str(band['notice']) ?? '',
          earlyExitClawbackShare: numberOr(band['earlyExitClawbackShare'], 0),
          dutyDueDay: numberOr(band['dutyDueDay'], 0),
          paymentDueDay: numberOr(band['paymentDueDay'], 0),
          paymentAuthority: str(band['paymentAuthority']) ?? 'unknown',
        },
      ];
    });
  const clawbackPreviews = asArray(slice['clawbackPreviews'])
    .slice(0, MAX_DESK_ARRAY)
    .flatMap((entry) => {
      const row = asRecord(entry);
      const enrollmentId = str(row['enrollmentId']);
      if (enrollmentId === undefined) return [];
      return [
        { enrollmentId, clawbackCents: numberOr(row['clawbackCents'], 0) },
      ];
    });
  const enrolledAcresByField = asArray(slice['enrolledAcresByField'])
    .slice(0, MAX_DESK_ARRAY)
    .flatMap((entry) => {
      const row = asRecord(entry);
      const fieldId = str(row['fieldId']);
      if (fieldId === undefined) return [];
      return [
        {
          fieldId,
          enrolledAcres: numberOr(row['enrolledAcres'], 0),
          croppableAcres: numberOr(row['croppableAcres'], 0),
        },
      ];
    });
  return {
    enrollments,
    alerts,
    bands,
    validKinds: stringList(slice['validKinds']),
    clawbackPreviews,
    enrolledAcresByField,
  };
}

/** The power seam readout, or null when the engine reports no seam. */
function infrastructurePowerView(
  raw: unknown,
): InfrastructureDeskView['power'] {
  const power = asRecord(raw);
  if (typeof power['gridUp'] !== 'boolean') return null;
  const pausedAutomation = asArray(power['pausedAutomation'])
    .slice(0, MAX_DESK_ARRAY)
    .flatMap((entry) => {
      const asset = asRecord(entry);
      const assetId = str(asset['assetId']);
      if (assetId === undefined) return [];
      return [
        {
          assetId,
          kind: str(asset['kind']) ?? 'asset',
          loadKw: numberOr(asset['loadKw'], 0),
        },
      ];
    });
  const cause = str(power['cause']);
  return {
    gridUp: power['gridUp'],
    ...(cause === undefined ? {} : { cause }),
    outageDaysRemaining: numberOr(power['outageDaysRemaining'], 0),
    generatorFuelL: numberOr(power['generatorFuelL'], 0),
    installedAutomationLoadKw: numberOr(power['installedAutomationLoadKw'], 0),
    generatorReserveHours: numberOr(power['generatorReserveHours'], 0),
    pausedAutomation,
    pausedAutomationAssetIds: stringList(power['pausedAutomationAssetIds']),
  };
}

/** Installed automation, its load and the last Night's executions. */
function automationDeskView(raw: unknown): AutomationDeskView | undefined {
  const automation = asRecord(raw);
  if (Object.keys(automation).length === 0) return undefined;
  const assets = asArray(automation['assets'])
    .slice(0, MAX_DESK_ARRAY)
    .flatMap((entry) => {
      const asset = asRecord(entry);
      const assetId = str(asset['assetId']);
      if (assetId === undefined) return [];
      const lastRun = asRecord(asset['lastRun']);
      const applied = lastRun['applied'];
      return [
        {
          assetId,
          kind: str(asset['kind']) ?? 'asset',
          label: str(asset['label']) ?? assetId,
          conditionPct: numberOr(asset['conditionPct'], 0),
          serviceDue: asset['serviceDue'] === true,
          wornOut: asset['wornOut'] === true,
          serviceCostCents: numberOr(asset['serviceCostCents'], 0),
          serviceDueDay: numberOr(asset['serviceDueDay'], 0),
          powerKw: numberOr(asset['powerKw'], 0),
          ruleKind: str(asset['ruleKind']) ?? null,
          ruleBound: asset['ruleBound'] === true,
          linkedId: str(asset['linkedId']) ?? null,
          hoursSavedPerDay: numberOr(asset['hoursSavedPerDay'], 0),
          hoursStillRequiredPerDay: numberOr(
            asset['hoursStillRequiredPerDay'],
            0,
          ),
          enablingTool: str(asset['enablingTool']) ?? 'service_automation',
          lastRun:
            typeof applied === 'boolean'
              ? { applied, reason: str(lastRun['reason']) ?? '' }
              : null,
        },
      ];
    });
  const labour = asRecord(automation['labour']);
  const lastNight = asRecord(automation['lastNight']);
  const lastNightDay = asNumber(lastNight['day']);
  return {
    assets,
    totalLoadKw: numberOr(automation['totalLoadKw'], 0),
    backupCapacityKw: numberOr(automation['backupCapacityKw'], 0),
    loadWithinBackup: automation['loadWithinBackup'] === true,
    labour: {
      hoursSavedPerDay: numberOr(labour['hoursSavedPerDay'], 0),
      hoursStillRequiredPerDay: numberOr(labour['hoursStillRequiredPerDay'], 0),
      netHoursSavedPerDay: numberOr(labour['netHoursSavedPerDay'], 0),
      assetCount: numberOr(labour['assetCount'], 0),
    },
    maxAssets: numberOr(automation['maxAssets'], 0),
    lastNight:
      lastNightDay === undefined
        ? null
        : {
            day: lastNightDay,
            yearIndex: numberOr(lastNight['yearIndex'], 0),
            executions: asArray(lastNight['executions'])
              .slice(0, MAX_DESK_ARRAY)
              .flatMap((entry) => {
                const execution = asRecord(entry);
                const ruleId = str(execution['ruleId']);
                if (ruleId === undefined) return [];
                return [
                  {
                    ruleId,
                    kind: str(execution['kind']) ?? 'asset',
                    applied: execution['applied'] === true,
                    reason: str(execution['reason']) ?? '',
                  },
                ];
              }),
          },
  };
}

/** Pasture-facing totals from the environmental derived readout. */
function infrastructureDerivedView(
  raw: unknown,
): InfrastructureDeskView['derived'] {
  const derived = asRecord(raw);
  if (Object.keys(derived).length === 0) return undefined;
  const reserve = asRecord(derived['grazingReserve']);
  const spike = asRecord(derived['spikeProbabilityBand']);
  const pastureAcres = asNumber(reserve['pastureAcres']);
  const probabilityPct = asNumber(spike['probabilityPct']);
  return {
    pastureAcres: numberOr(derived['pastureAcres'], 0),
    acresPerAum: numberOr(derived['acresPerAum'], 1),
    ...(pastureAcres === undefined
      ? {}
      : {
          grazingReserve: {
            pastureAcres,
            estimatedHayKg: numberOr(reserve['estimatedHayKg'], 0),
            silageQualityScore: numberOr(reserve['silageQualityScore'], 0),
            basis: str(reserve['basis']) ?? '',
          },
        }),
    ...(probabilityPct === undefined
      ? {}
      : {
          spikeProbabilityBand: {
            probabilityPct,
            minUpliftC: numberOr(spike['minUpliftC'], 0),
            maxUpliftC: numberOr(spike['maxUpliftC'], 0),
            activeMonths: asArray(spike['activeMonths']).filter(
              (month): month is number => typeof month === 'number',
            ),
            basis: str(spike['basis']) ?? '',
            enablingTool: str(spike['enablingTool']) ?? 'get_weather_forecast',
          },
        }),
    waterStressed: derived['waterStressed'] === true,
    enablingTool: str(derived['enablingTool']) ?? 'get_field_status',
  };
}

/**
 * Yard and services board: the engine's infrastructure projection forwarded
 * with its own field names. Every nested block is read explicitly instead of
 * walking the record by scalar sniffing, so a new engine field is either
 * typed here or visibly absent - never silently guessed.
 */
function infrastructureDeskView(
  raw: unknown,
): InfrastructureDeskView | undefined {
  const infrastructure = asRecord(raw);
  if (Object.keys(infrastructure).length === 0) return undefined;
  const assetWatch = asArray(infrastructure['assetWatch'])
    .slice(0, MAX_DESK_ARRAY)
    .flatMap((entry): AssetWatchDeskView[] => {
      const asset = asRecord(entry);
      const assetId = str(asset['assetId']);
      const serviceStateRaw = str(asset['serviceState']);
      const serviceState =
        serviceStateRaw === 'ok' ||
        serviceStateRaw === 'degraded' ||
        serviceStateRaw === 'blocked'
          ? serviceStateRaw
          : undefined;
      if (assetId === undefined || serviceState === undefined) {
        return [];
      }
      return [
        {
          assetId,
          kind: str(asset['kind']) ?? 'asset',
          condition: numberOr(asset['condition'], 0),
          serviceState,
          affects: stringList(asset['affects']),
          enablingTool:
            str(asset['enablingTool']) ?? 'repair_infrastructure_asset',
          pausedWorkOrderIds: stringList(asset['pausedWorkOrderIds']),
        },
      ];
    });
  const machines = asArray(infrastructure['machines'])
    .slice(0, MAX_DESK_ARRAY)
    .flatMap((entry) => {
      const machine = asRecord(entry);
      const machineId = str(machine['machineId']);
      if (machineId === undefined) return [];
      const readyTick = asNumber(machine['readyTick']);
      const enablingTool = str(machine['enablingTool']);
      return [
        {
          machineId,
          coldStartRiskPct: numberOr(machine['coldStartRiskPct'], 0),
          laidUp: machine['laidUp'] === true,
          freezing: machine['freezing'] === true,
          mudWorkHours: numberOr(machine['mudWorkHours'], 0),
          condition: numberOr(machine['condition'], 0),
          grounded: machine['grounded'] === true,
          available: machine['available'] === true,
          layUpStructureId: str(machine['layUpStructureId']) ?? null,
          ...(readyTick === undefined ? {} : { readyTick }),
          ...(enablingTool === undefined ? {} : { enablingTool }),
        },
      ];
    });
  const structures = asArray(infrastructure['structures'])
    .slice(0, MAX_DESK_ARRAY)
    .flatMap((entry) => {
      const structure = asRecord(entry);
      const id = str(structure['id']);
      if (id === undefined) return [];
      const cause = str(structure['cause']);
      const enablingTool = str(structure['enablingTool']);
      return [
        {
          id,
          condition: numberOr(structure['condition'], 0),
          resaleValueCents: numberOr(structure['resaleValueCents'], 0),
          stormDamagePct: numberOr(structure['stormDamagePct'], 0),
          floodProtected: structure['floodProtected'] === true,
          cause: cause ?? null,
          ...(enablingTool === undefined ? {} : { enablingTool }),
        },
      ];
    });
  const assets = asArray(infrastructure['assets'])
    .slice(0, MAX_DESK_ARRAY)
    .flatMap((entry) => {
      const asset = asRecord(entry);
      const id = str(asset['id']);
      if (id === undefined) return [];
      return [
        {
          id,
          kind: str(asset['kind']) ?? 'asset',
          conditionPct: numberOr(asset['conditionPct'], 0),
          dueDay: numberOr(asset['dueDay'], 0),
          failed: asset['failed'] === true,
        },
      ];
    });
  const gates = asArray(infrastructure['gates'])
    .slice(0, MAX_DESK_ARRAY)
    .flatMap((entry): InfrastructureGateView[] => {
      const gate = asRecord(entry);
      const id = str(gate['id']);
      if (id === undefined) return [];
      const lock = asRecord(gate['lock']);
      return [
        {
          id,
          conditionPct: numberOr(gate['conditionPct'], 0),
          dueDay: numberOr(gate['dueDay'], 0),
          daysUntilDue: numberOr(gate['daysUntilDue'], 0),
          overdueDays: numberOr(gate['overdueDays'], 0),
          failed: gate['failed'] === true,
          servesFieldId: str(gate['servesFieldId']) ?? null,
          lastInspectedDay: asNumber(gate['lastInspectedDay']) ?? null,
          lastInspectedYearIndex:
            asNumber(gate['lastInspectedYearIndex']) ?? null,
          lock: {
            siteId: str(lock['siteId']) ?? 'yard',
            installed: lock['installed'] === true,
          },
          access: asArray(gate['access'])
            .slice(0, MAX_DESK_ARRAY)
            .flatMap(
              (accessRaw): InfrastructureGateView['access'][number][] => {
                const access = asRecord(accessRaw);
                const entryId = str(access['entry']);
                const accessStateRaw = str(access['state']);
                const accessState =
                  accessStateRaw === 'open' ||
                  accessStateRaw === 'locked' ||
                  accessStateRaw === 'blocked'
                    ? accessStateRaw
                    : undefined;
                if (entryId === undefined || accessState === undefined) {
                  return [];
                }
                return [
                  {
                    entry: entryId,
                    state: accessState,
                    reason: str(access['reason']) ?? '',
                  },
                ];
              },
            ),
        },
      ];
    });
  const perimeter = asRecord(infrastructure['perimeter']);
  const winterisation = asRecord(infrastructure['winterisation']);
  const automation = automationDeskView(infrastructure['automation']);
  const derived = infrastructureDerivedView(infrastructure['derived']);
  return {
    assetWatch,
    machines,
    structures,
    assets,
    gates,
    perimeter: {
      theftExposureFactor: numberOr(perimeter['theftExposureFactor'], 1),
      theftDeterrenceFactor: numberOr(perimeter['theftDeterrenceFactor'], 1),
      gateUpliftPct: numberOr(perimeter['gateUpliftPct'], 0),
      fenceUpliftPct: numberOr(perimeter['fenceUpliftPct'], 0),
      failedAssetIds: stringList(perimeter['failedAssetIds']),
    },
    power: infrastructurePowerView(infrastructure['power']),
    binDustRisk: asArray(infrastructure['binDustRisk'])
      .slice(0, MAX_DESK_ARRAY)
      .flatMap((entry) => {
        const row = asRecord(entry);
        const lotId = str(row['lotId']);
        if (lotId === undefined) return [];
        return [
          {
            lotId,
            riskIndex: numberOr(row['riskIndex'], 0),
            advisory: row['advisory'] === true,
          },
        ];
      }),
    winterisation: {
      deadlineDay: numberOr(winterisation['deadlineDay'], 0),
      dueCount: numberOr(winterisation['dueCount'], 0),
      burstCostEstimateCents: numberOr(
        winterisation['burstCostEstimateCents'],
        0,
      ),
      forecastMinC: numberOr(winterisation['forecastMinC'], 0),
      freezeRiskTonight: winterisation['freezeRiskTonight'] === true,
      basis: str(winterisation['basis']) ?? 'advisory-forecast',
      settlementInput: winterisation['settlementInput'] === true,
      projectedFields: stringList(winterisation['projectedFields']),
    },
    ...(automation === undefined ? {} : { automation }),
    ...(derived === undefined ? {} : { derived }),
  };
}

/** Bounded herd-work sessions, cold chain and drench resistance. */
function herdWorkDeskView(raw: unknown): HerdWorkDeskView | undefined {
  const work = asRecord(raw);
  if (Object.keys(work).length === 0) return undefined;
  const sessions = asArray(work['sessions'])
    .slice(0, MAX_DESK_ARRAY)
    .flatMap((entry) => {
      const row = asRecord(entry);
      const id = str(row['id']);
      const herdId = str(row['herdId']);
      const kind = str(row['kind']);
      if (id === undefined || herdId === undefined || kind === undefined) {
        return [];
      }
      const completedPhaseKey = str(row['completedPhaseKey']);
      return [
        {
          id,
          herdId,
          kind,
          scheduledYearIndex: numberOr(row['scheduledYearIndex'], 0),
          scheduledDay: numberOr(row['scheduledDay'], 0),
          costCents: numberOr(row['costCents'], 0),
          complete: row['complete'] === true,
          ...(completedPhaseKey === undefined ? {} : { completedPhaseKey }),
        },
      ];
    });
  const drenchResistance = asArray(work['drenchResistance'])
    .slice(0, MAX_DESK_ARRAY)
    .flatMap((entry) => {
      const row = asRecord(entry);
      const herdId = str(row['herdId']);
      if (herdId === undefined) return [];
      return [{ herdId, resistance: numberOr(row['resistance'], 0) }];
    });
  return {
    sessions,
    fridgeTempC: numberOr(work['fridgeTempC'], 0),
    fridgeExcursions: numberOr(work['fridgeExcursions'], 0),
    vaccineEfficacy: numberOr(work['vaccineEfficacy'], 1),
    drenchResistance,
    enablingTool: str(work['enablingTool']) ?? 'manage_herd_work',
  };
}

function buildDesks(
  record: Record<string, unknown>,
  state: ToolSession['run']['state'],
  seed: string,
): DeskViews {
  const views: Record<string, unknown> = {};
  const put = (key: string, value: unknown): void => {
    if (value !== undefined) views[key] = value;
  };
  const putBounded = (key: string, value: unknown): void => {
    if (value === undefined) return;
    const next = bounded(value);
    if (next !== undefined) views[key] = next;
  };
  put('sales', salesView(record['sales'], state));
  put('storage', storageDeskView(record['storage']));
  put('contractor', contractorView(record['contractor']));
  put('manure', manureDeskView(record['manureReadiness'], state));
  put('valueAdded', valueAddedDeskView(record['valueAdded']));
  put('postharvest', postharvestDeskView(record['postharvest']));
  put('lender', lenderDeskView(record['lender']));
  put('ledger', ledgerDeskView(state));
  put('tax', taxDeskView(record['tax']));
  put('pasture', pastureDeskView(record, state));
  put('herdWork', herdWorkDeskView(asRecord(record['v6'])['herdWork']));
  put('infrastructure', infrastructureDeskView(record['infrastructure']));
  put('negotiation', negotiationDeskView(state));
  put(
    'landEnterprise',
    landEnterpriseDeskView(asRecord(record['v6'])['landEnterprise']),
  );
  put('farmPlan', farmPlanDeskView(record['farmPlan']));
  put(
    'labour',
    labourDeskView(record['labourComplianceView'], record['labourReserveView']),
  );
  putBounded('information', {
    ...asRecord(record['info']),
    knowledgeFlags: knowledgeFlagReadouts(
      state.extendedSystems?.infoNetwork?.knowledgeFlags ?? [],
    ),
    eventOffers: eventOfferReadouts(
      state.extendedSystems?.infoNetwork?.knowledgeFlags ?? [],
    ),
    rumours: townBoardRumours(
      seed,
      state.clock.yearIndex,
      state.clock.day,
      state.market,
    ),
  });
  put('memory', memoryDeskView(state.memory));
  putBounded('protectedLand', record['protected']);
  for (const key of [
    'finance',
    'apiary',
    'marketReport',
    'ponds',
    'carryover',
    'readiness',
  ]) {
    putBounded(key, record[key]);
  }
  const externalities = asRecord(record['externalities']);
  if (record['taskKindMinSkill'] !== undefined) {
    views['readiness'] = {
      ...asRecord(views['readiness']),
      taskKindMinSkill: bounded(record['taskKindMinSkill']),
    };
  }
  const community: Record<string, unknown> = {};
  for (const key of ['reputation', 'regulatorStanding', 'coop']) {
    if (record[key] === undefined) continue;
    community[key] = bounded(record[key]);
  }
  if (externalities['neighbours'] !== undefined) {
    community['neighbours'] = bounded(externalities['neighbours']);
  }
  if (externalities['community'] !== undefined) {
    community['standing'] = bounded(externalities['community']);
  }
  if (Object.keys(community).length > 0) views['community'] = community;
  const ecology: Record<string, unknown> = {};
  for (const key of ['wildlife', 'diversified']) {
    if (record[key] === undefined) continue;
    ecology[key] = bounded(record[key]);
  }
  if (Object.keys(ecology).length > 0) views['ecology'] = ecology;
  const choreView = asRecord(record['speciesChoreView']);
  if (choreView['chores'] !== undefined) {
    views['speciesChores'] = {
      due: numberOr(choreView['due'], 0),
      chores: list<SpeciesChoreView>(
        choreView['chores'],
        [
          'id',
          'choreId',
          'message',
          'severity',
          'requires',
          'enablingTool',
          'dueDay',
        ],
        (entry) => typeof entry.id === 'string',
      ),
    };
  }
  const catalogue = asRecord(record['catalogues']);
  if (catalogue['beneficials'] !== undefined) {
    views['beneficials'] = {
      profiles: bounded(catalogue['beneficials']),
      ...(typeof catalogue['maxActivePerField'] === 'number'
        ? { maxActivePerField: catalogue['maxActivePerField'] }
        : {}),
      ...(typeof catalogue['enablingTool'] === 'string'
        ? { enablingTool: catalogue['enablingTool'] }
        : {}),
    };
  }
  putBounded('incidents', externalities['incidents']);
  putBounded('floodProtected', externalities['floodProtected']);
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
      const costStack = asArray(row['costStack'])
        .slice(0, MAX_DESK_KEYS)
        .flatMap((line) => {
          const cost = asRecord(line);
          const label = str(cost['line']);
          if (label === undefined) return [];
          return [{ line: label, amountCents: numberOr(cost['amountCents'], 0) }];
        });
      return {
        cropId: str(row['cropId']) ?? 'flower',
        yearIndex: numberOr(row['yearIndex'], 0),
        revenueCents: numberOr(row['revenueCents'], 0),
        labourCents: numberOr(row['labourCents'], 0),
        coolerCents: numberOr(row['coolerCents'], 0),
        packingCents: numberOr(row['packingCents'], 0),
        cullLossCents: numberOr(row['cullLossCents'], 0),
        costCents: numberOr(row['costCents'], 0),
        marginCents: numberOr(row['marginCents'], 0),
        cutCount: numberOr(row['cutCount'], 0),
        bunchesOnHand: numberOr(row['bunchesOnHand'], 0),
        cullBunches: numberOr(row['cullBunches'], 0),
        cullSharePct: numberOr(row['cullSharePct'], 0),
        demandCapBunches: numberOr(row['demandCapBunches'], 0),
        settledBunches: numberOr(row['settledBunches'], 0),
        headroomBunches: numberOr(row['headroomBunches'], 0),
        costStack,
      };
    });
  const enablingTools = asArray(flower['enablingTools'])
    .flatMap((tool) => {
      const text = str(tool);
      return text === undefined ? [] : [text];
    })
    .slice(0, MAX_DESK_KEYS);
  return {
    revenueCents: numberOr(flower['revenueCents'], 0),
    labourCents: numberOr(flower['labourCents'], 0),
    coolerCents: numberOr(flower['coolerCents'], 0),
    packingCents: numberOr(flower['packingCents'], 0),
    cullLossCents: numberOr(flower['cullLossCents'], 0),
    costCents: numberOr(flower['costCents'], 0),
    marginCents: numberOr(flower['marginCents'], 0),
    cullSharePct: numberOr(flower['cullSharePct'], 0),
    demandCapBunches: numberOr(flower['demandCapBunches'], 0),
    settledBunches: numberOr(flower['settledBunches'], 0),
    headroomBunches: numberOr(flower['headroomBunches'], 0),
    ...(enablingTools.length === 0 ? {} : { enablingTools }),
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

/** Dealer catalog rows for the shop browser; null catalog values are omitted. */
function dealerMachineViews(
  machines: ToolSession['run']['catalog']['equipment']['machines'],
): DealerMachineView[] {
  return machines.slice(0, MAX_DESK_ARRAY).map((machine) => ({
    id: machine.id,
    name: machine.name,
    kind: machine.kind,
    tier: machine.tier,
    ...(typeof machine.power_hp === 'number'
      ? { powerHp: machine.power_hp }
      : {}),
    ...(typeof machine.required_power_hp === 'number'
      ? { requiredPowerHp: machine.required_power_hp }
      : {}),
    ...(typeof machine.working_width_m === 'number'
      ? { workingWidthM: machine.working_width_m }
      : {}),
    ...(typeof machine.working_speed_kph === 'number'
      ? { workingSpeedKph: machine.working_speed_kph }
      : {}),
    ...(typeof machine.acres_per_hour === 'number'
      ? { acresPerHour: machine.acres_per_hour }
      : {}),
    ...(typeof machine.fuel_l_per_hour === 'number'
      ? { fuelLPerHour: machine.fuel_l_per_hour }
      : {}),
    ...(typeof machine.grain_tank_bu === 'number'
      ? { grainTankBu: machine.grain_tank_bu }
      : {}),
    ...(typeof machine.payload_tons === 'number'
      ? { payloadTons: machine.payload_tons }
      : {}),
    purchasePriceCents: machine.purchase_price_cents,
    ...(typeof machine.used_price_cents === 'number'
      ? { usedPriceCents: machine.used_price_cents }
      : {}),
    ...(typeof machine.lease_cents_per_month === 'number'
      ? { leaseCentsPerMonth: machine.lease_cents_per_month }
      : {}),
    leadTimeDays: machine.lead_time_days,
    capabilities: machine.capabilities
      .slice(0, MAX_DESK_ARRAY)
      .map((entry) => entry.slice(0, MAX_DESK_STRING)),
    cropScope: machine.crop_scope
      .slice(0, MAX_DESK_ARRAY)
      .map((entry) => entry.slice(0, MAX_DESK_STRING)),
  }));
}

/** Yard diesel and machine reserve positions from the v6 fuel readout. */
function fuelDeskView(raw: unknown): FuelDeskView | undefined {
  const fuel = asRecord(raw);
  if (Object.keys(fuel).length === 0) return undefined;
  const machines = asArray(fuel['machines'])
    .slice(0, MAX_DESK_ARRAY)
    .flatMap((entry) => {
      const machine = asRecord(entry);
      const machineId = str(machine['machineId']);
      if (machineId === undefined) return [];
      const alertCode = str(machine['alertCode']);
      return [
        {
          machineId,
          fuelL: numberOr(machine['fuelL'], 0),
          reserveL: numberOr(machine['reserveL'], 0),
          usableFuelL: numberOr(machine['usableFuelL'], 0),
          lowReserve: machine['lowReserve'] === true,
          ...(alertCode === undefined ? {} : { alertCode }),
        },
      ];
    });
  const yardCapacityL = fuel['yardCapacityL'];
  const quoteCentsPerL = fuel['quoteCentsPerL'];
  const deliveryFeeCentsPerL = fuel['deliveryFeeCentsPerL'];
  const elevatorPumpPremiumCentsPerL =
    fuel['elevatorPumpPremiumCentsPerL'];
  const bulkTiers = asArray(fuel['bulkTiers']).flatMap((entry) => {
    const tier = asRecord(entry);
    const minLitres = tier['minLitres'];
    const discountRate = tier['discountRate'];
    return typeof minLitres === 'number' && typeof discountRate === 'number'
      ? [{ minLitres, discountRate }]
      : [];
  });
  const enablingTool = str(fuel['enablingTool']);
  return {
    yardDieselL: numberOr(fuel['yardDieselL'], 0),
    ...(typeof yardCapacityL === 'number' ? { yardCapacityL } : {}),
    ...(typeof quoteCentsPerL === 'number' ? { quoteCentsPerL } : {}),
    ...(typeof deliveryFeeCentsPerL === 'number'
      ? { deliveryFeeCentsPerL }
      : {}),
    ...(typeof elevatorPumpPremiumCentsPerL === 'number'
      ? { elevatorPumpPremiumCentsPerL }
      : {}),
    ...(bulkTiers.length === 0 ? {} : { bulkTiers }),
    lowReserveCount: numberOr(fuel['lowReserveCount'], 0),
    machines,
    ...(enablingTool === undefined ? {} : { enablingTool }),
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

const FORAGE_WINDROW_KEYS = [
  'fieldId',
  'cropId',
  'status',
  'moisturePct',
  'qualityPct',
  'rainHits',
  'cutDay',
  'cutAcres',
  'daysCuring',
  'targetMoisturePct',
  'safeMoistureMinPct',
  'safeMoistureMaxPct',
  'moistureBandReason',
  'cureAdvice',
  'daysToBaleWindow',
  'rainRiskDays',
  'horizonDays',
] as const;

/** Curing windrows with the engine's moisture band and bale-window projection. */
function forageWindrowsView(raw: unknown): ForageWindrowView[] {
  return list<ForageWindrowView>(
    raw,
    FORAGE_WINDROW_KEYS,
    (entry) => typeof entry.fieldId === 'string',
  );
}

/** Published hay early-cut premium, rain haircut and mowing window. */
function foragePricingView(raw: unknown): {
  forageEarlyCutPremium?: number;
  forageRainPriceFactor?: number;
  forageCutWindow?: { canCut: boolean; detail: string };
} {
  const forage = asRecord(raw);
  const premium = forage['earlyCutPremium'];
  const rainFactor = forage['rainPriceFactor'];
  const cutWindow = asRecord(forage['cutWindow']);
  const canCut = cutWindow['canCut'];
  return {
    ...(typeof premium === 'number' && Number.isFinite(premium)
      ? { forageEarlyCutPremium: premium }
      : {}),
    ...(typeof rainFactor === 'number' && Number.isFinite(rainFactor)
      ? { forageRainPriceFactor: rainFactor }
      : {}),
    ...(typeof canCut === 'boolean'
      ? {
          forageCutWindow: {
            canCut,
            detail: str(cutWindow['detail']) ?? '',
          },
        }
      : {}),
  };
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
            treatmentCostCentsPerAcre: profile.treatmentCostCentsPerAcre,
            treatmentEfficacy: profile.treatmentEfficacy,
            ...(profile.susceptibleStages === undefined
              ? {}
              : { susceptibleStages: [...profile.susceptibleStages] }),
            degreeDayThreshold: profile.degreeDayThreshold,
            ...(profile.leafWetnessThresholdHours === undefined
              ? {}
              : {
                  leafWetnessThresholdHours:
                    profile.leafWetnessThresholdHours,
                }),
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
  catalogMachines: ReadonlyMap<
    string,
    ToolSession['run']['catalog']['equipment']['machines'][number]
  >,
  currentDayOrdinal: number,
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
    .map(([kind, lastCalibratedDayOrdinal]) => {
      const intervalDays =
        CALIBRATION_INTERVAL_DAYS[
          kind as keyof typeof CALIBRATION_INTERVAL_DAYS
        ];
      const dueDayOrdinal =
        intervalDays === undefined
          ? undefined
          : lastCalibratedDayOrdinal + intervalDays;
      return {
        kind: kind.slice(0, MAX_DESK_STRING),
        lastCalibratedDayOrdinal,
        ...(intervalDays === undefined ? {} : { intervalDays }),
        ...(dueDayOrdinal === undefined ? {} : { dueDayOrdinal }),
        ...(dueDayOrdinal === undefined
          ? {}
          : { overdue: currentDayOrdinal >= dueDayOrdinal }),
      };
    })
    .slice(0, MAX_DESK_ARRAY);
  const equipment =
    machine.equipmentId === undefined
      ? undefined
      : catalogMachines.get(machine.equipmentId);
  return {
    machineId: machine.machineId,
    name: equipment?.name ?? machine.equipmentId ?? machine.machineId,
    ...(machine.equipmentId === undefined
      ? {}
      : { equipmentId: machine.equipmentId }),
    ...(equipment === undefined
      ? {}
      : {
          tier: equipment.tier,
          ...(typeof equipment.power_hp === 'number'
            ? { powerHp: equipment.power_hp }
            : {}),
          ...(typeof equipment.required_power_hp === 'number'
            ? { requiredPowerHp: equipment.required_power_hp }
            : {}),
          ...(typeof equipment.working_width_m === 'number'
            ? { workingWidthM: equipment.working_width_m }
            : {}),
        }),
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

/**
 * Zone quality entries as the Zone Board gauge reads them: finite numbers
 * only, sorted by zone id for a stable payload, rounded to three decimals and
 * bounded to the desk array cap.
 */
function zoneQualityMap(value: unknown): Record<string, number> | undefined {
  const entries = Object.entries(asRecord(value))
    .filter(
      (entry): entry is [string, number] =>
        typeof entry[1] === 'number' && Number.isFinite(entry[1]),
    )
    .sort(([left], [right]) => left.localeCompare(right))
    .slice(0, MAX_DESK_ARRAY);
  if (entries.length === 0) return undefined;
  return Object.fromEntries(
    entries.map(([id, quality]) => [id, Math.round(quality * 1000) / 1000]),
  );
}

/**
 * Live grid telemetry from the run-scoped world. Reads the session's own grid
 * entries, the world's last tick stats and the settled quality seam; it never
 * re-derives LOD, quality or a cache version. The world's identity is its
 * roll-up cache scope because `GridWorld` carries no separate id.
 */
export function spatialView(session: ToolSession): SpatialView | undefined {
  const world = session.gridWorld;
  const cache = world.rollupCache;
  const byField = new Map<string, Record<string, unknown>>();
  const row = (fieldId: string): Record<string, unknown> => {
    const existing = byField.get(fieldId);
    if (existing !== undefined) return existing;
    const next: Record<string, unknown> = { fieldId };
    byField.set(fieldId, next);
    return next;
  };
  for (const entry of world.store.values()) {
    const target = row(entry.field.grid.fieldId);
    target['cellM'] = entry.cellM;
    target['cells'] = entry.field.grid.cells;
    target['checksum'] = entry.checksum;
    if (entry.lodWarning !== null) {
      target['lodDegraded'] = true;
      target['lodWarning'] = entry.lodWarning;
    }
    if (entry.lastNightClosed !== null) {
      target['lastNightClosed'] = entry.lastNightClosed;
    }
  }
  for (const stat of world.lastStats) {
    const target = row(stat.fieldId);
    if (target['cellM'] === undefined) target['cellM'] = stat.cellM;
    if (target['cells'] === undefined) target['cells'] = stat.cells;
    target['chunks'] = stat.chunks;
    target['lodDegraded'] = stat.lodDegraded;
    target['lodPhase'] = stat.phase;
    if (target['qDay'] === undefined) target['qDay'] = stat.fieldQDay;
    if (target['checksum'] === undefined) target['checksum'] = stat.checksum;
    const zones = zoneQualityMap(stat.qDayByZone);
    if (zones !== undefined && target['qDayByZone'] === undefined) {
      target['qDayByZone'] = zones;
    }
  }
  const settled = asRecord(session.run.state.gridQuality?.fields);
  for (const [fieldId, raw] of Object.entries(settled)) {
    const quality = asRecord(raw);
    const target = row(fieldId);
    const settledQDay = asNumber(quality['qDay']);
    if (settledQDay !== undefined) target['qDay'] = settledQDay;
    const settledZones = zoneQualityMap(quality['qDayByZone']);
    if (settledZones !== undefined) target['qDayByZone'] = settledZones;
    if (target['checksum'] === undefined) {
      const checksum = str(quality['checksum']);
      if (checksum !== undefined) target['checksum'] = checksum;
    }
    if (target['lastNightClosed'] === undefined) {
      const yearIndex = asNumber(quality['yearIndex']);
      const day = asNumber(quality['day']);
      if (yearIndex !== undefined && day !== undefined) {
        target['lastNightClosed'] = { yearIndex, day };
      }
    }
  }
  for (const field of session.run.state.fields) {
    const gridRef = field.gridRef;
    if (gridRef === undefined) continue;
    const target = row(field.id);
    target['requestedCellM'] = gridRef.cellM;
    target['widthCells'] = gridRef.widthCells;
    target['heightCells'] = gridRef.heightCells;
    target['chunkCells'] = gridRef.chunkCells;
  }
  if (byField.size === 0) return undefined;
  const fields = [...byField.entries()]
    .sort(([left], [right]) => left.localeCompare(right))
    .slice(0, MAX_DESK_ARRAY)
    .map(([, value]) => value as unknown as SpatialFieldView);
  return {
    worldScope: cache.scope,
    cacheVersion: cache.version,
    cacheEntries: cache.entries.size,
    cacheBumps: cache.bumps,
    ...(cache.lastBumpReason === null
      ? {}
      : { lastBumpReason: cache.lastBumpReason }),
    fields,
  };
}

/**
 * The engine's settled record of the previous day. Every row is copied from
 * `yesterday`; a field the observation omits stays absent rather than zero.
 */
export function nightCloseView(raw: unknown): NightCloseView | undefined {
  const source = asRecord(raw);
  const day = asNumber(source['day']);
  if (day === undefined) return undefined;
  const events = asArray(source['events'])
    .slice(0, MAX_DESK_ARRAY)
    .flatMap((entry) => {
      const event = asRecord(entry);
      const id = str(event['id']);
      const name = str(event['name']);
      if (id === undefined || name === undefined) return [];
      const phase = str(event['phase']) ?? 'unknown';
      const severity = str(event['severity']);
      return [
        { id, name, phase, ...(severity === undefined ? {} : { severity }) },
      ];
    });
  const notices = asArray(source['notices'])
    .slice(0, MAX_DESK_ARRAY)
    .flatMap((entry): NoticeView[] => {
      const notice = asRecord(entry);
      const id = str(notice['id']);
      const code = str(notice['code']);
      const rawMessage = notice['message'];
      const message =
        typeof rawMessage === 'string' && rawMessage.length > 0
          ? rawMessage.length > MAX_DESK_STRING
            ? `${rawMessage.slice(0, MAX_DESK_STRING)}…`
            : rawMessage
          : undefined;
      if (id === undefined || code === undefined || message === undefined) {
        return [];
      }
      const enablingTool = str(notice['enablingTool']);
      return [
        {
          id,
          code,
          message,
          day: numberOr(notice['day'], day),
          yearIndex: numberOr(notice['yearIndex'], 0),
          phase: str(notice['phase']) ?? 'unknown',
          ...(enablingTool === undefined ? {} : { enablingTool }),
        },
      ];
    });
  const completed = list<NightCloseView['completedWorkOrders'][number]>(
    source['completedWorkOrders'],
    ['id', 'operation', 'fieldId', 'acres'],
    (entry) => entry.id.length > 0,
  );
  const failed = list<NonNullable<NightCloseView['failedWorkOrders']>[number]>(
    source['failedWorkOrders'],
    ['id', 'operation', 'fieldId', 'reason'],
    (entry) => entry.id.length > 0,
  );
  const cancelled = list<
    NonNullable<NightCloseView['cancelledWorkOrders']>[number]
  >(
    source['cancelledWorkOrders'],
    ['id', 'operation', 'fieldId', 'reason'],
    (entry) => entry.id.length > 0,
  );
  const paused = list<NonNullable<NightCloseView['pausedWorkOrders']>[number]>(
    source['pausedWorkOrders'],
    ['id', 'operation', 'fieldId', 'status', 'reason'],
    (entry) => entry.id.length > 0,
  );
  const due = list<NonNullable<NightCloseView['dueYesterday']>[number]>(
    source['dueYesterday'],
    ['id', 'kind', 'dueDay', 'amountCents'],
    (entry) => entry.id.length > 0,
  );
  const harvests = list<
    NonNullable<NightCloseView['harvestsYesterday']>[number]
  >(source['harvestsYesterday'], ['cropId', 'bushels', 'acres'], (entry) =>
    entry.cropId.length > 0,
  );
  return {
    yearIndex: numberOr(source['yearIndex'], 0),
    day,
    postingCount: numberOr(source['postingCount'], 0),
    revenueCents: numberOr(source['revenueCents'], 0),
    expensesCents: numberOr(source['expensesCents'], 0),
    netCents: numberOr(source['netCents'], 0),
    events,
    notices,
    completedWorkOrders: completed,
    ...(failed.length === 0 ? {} : { failedWorkOrders: failed }),
    ...(cancelled.length === 0 ? {} : { cancelledWorkOrders: cancelled }),
    ...(paused.length === 0 ? {} : { pausedWorkOrders: paused }),
    ...(due.length === 0 ? {} : { dueYesterday: due }),
    ...(harvests.length === 0 ? {} : { harvestsYesterday: harvests }),
  };
}

/**
 * Standing guard state: identical-failure counts and phase locks per tool.
 * Counts and lock flags come straight from the dispatcher session; the
 * clearing phase is the engine clock's next phase, never a re-derived policy.
 */
function guardStateView(session: ToolSession): GuardStateView | undefined {
  if (session.failureCounts.size === 0 && session.lockedCalls.size === 0) {
    return undefined;
  }
  const clearingPhase = advancePhase(session.run.state.clock).phase;
  const failuresByTool = new Map<string, number>();
  for (const [key, count] of session.failureCounts) {
    const tool = key.split(':', 1)[0] ?? key;
    failuresByTool.set(tool, Math.max(failuresByTool.get(tool) ?? 0, count));
  }
  const lockedTools = new Set(
    [...session.lockedCalls].map((key) => key.split(':', 1)[0] ?? key),
  );
  const locks = [...new Set([...failuresByTool.keys(), ...lockedTools])]
    .map((tool) => ({
      tool,
      failures: failuresByTool.get(tool) ?? 0,
      locked: lockedTools.has(tool),
      clearingPhase,
    }))
    .sort((left, right) => left.tool.localeCompare(right.tool));
  return locks.length === 0 ? undefined : { locks };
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
  const machineCatalog = new Map(
    input.session.run.catalog.equipment.machines.map((machine) => [
      machine.id,
      machine,
    ]),
  );
  const currentDayOrdinal = state.clock.yearIndex * 365 + state.clock.day;
  const machines = state.machinery.machines
    .map((machine) => machineView(machine, machineCatalog, currentDayOrdinal))
    .sort((left, right) => left.name.localeCompare(right.name));
  const crewReadinessById = new Map(
    asArray(record['crewReadiness'])
      .map(asRecord)
      .filter((entry) => typeof entry['workerId'] === 'string')
      .map((entry) => [entry['workerId'] as string, entry]),
  );
  const workers = (state.labour?.workers ?? [])
    .filter((worker) => worker.employed)
    .map((worker) => {
      const readiness = crewReadinessById.get(worker.id) ?? {};
      return {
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
        ...(readiness['specialty'] === undefined
          ? {}
          : { specialty: readiness['specialty'] }),
        ...(Array.isArray(readiness['qualifiedOperations'])
          ? {
              qualifiedOperations: readiness['qualifiedOperations'].filter(
                (entry): entry is string => typeof entry === 'string',
              ),
            }
          : {}),
        ...(typeof readiness['hoursUsedToday'] === 'number'
          ? { hoursUsedToday: readiness['hoursUsedToday'] }
          : {}),
        ...(typeof readiness['shiftHours'] === 'number'
          ? { shiftHours: readiness['shiftHours'] }
          : {}),
        ...(typeof readiness['noShowProb'] === 'number'
          ? { noShowProb: readiness['noShowProb'] }
          : {}),
        ...(typeof readiness['managerId'] === 'string'
          ? { managerId: readiness['managerId'] }
          : {}),
        ...(typeof readiness['payAccruedCents'] === 'number'
          ? { payAccruedCents: readiness['payAccruedCents'] }
          : {}),
        ...(typeof readiness['withheldPayCents'] === 'number'
          ? { withheldPayCents: readiness['withheldPayCents'] }
          : {}),
        ...(typeof readiness['spanUsed'] === 'number'
          ? { spanUsed: readiness['spanUsed'] }
          : {}),
        ...(typeof readiness['spanLimit'] === 'number'
          ? { spanLimit: readiness['spanLimit'] }
          : {}),
        ...(typeof readiness['dutyStatus'] === 'string'
          ? { dutyStatus: readiness['dutyStatus'] }
          : {}),
        ...(typeof readiness['certAttempts'] === 'number'
          ? { certAttempts: readiness['certAttempts'] }
          : {}),
        ...(typeof readiness['nextAttemptDay'] === 'number' ||
        readiness['nextAttemptDay'] === null
          ? { nextAttemptDay: readiness['nextAttemptDay'] as number | null }
          : {}),
        ...(typeof readiness['spendLimitCents'] === 'number'
          ? { spendLimitCents: readiness['spendLimitCents'] }
          : {}),
        ...(Array.isArray(readiness['stockChoresQualified'])
          ? {
              stockChoresQualified: readiness['stockChoresQualified'].filter(
                (entry): entry is string => typeof entry === 'string',
              ),
            }
          : {}),
        ...(typeof readiness['specialtyNote'] === 'string'
          ? { specialtyNote: readiness['specialtyNote'] }
          : {}),
        ...(typeof readiness['dutyCount'] === 'number'
          ? { dutyCount: readiness['dutyCount'] }
          : {}),
        ...(Array.isArray(readiness['overdueDutyIds'])
          ? {
              overdueDutyIds: readiness['overdueDutyIds'].filter(
                (entry): entry is string => typeof entry === 'string',
              ),
            }
          : {}),
        ...(Array.isArray(readiness['blockedCapabilities'])
          ? {
              blockedCapabilities: readiness['blockedCapabilities'].filter(
                (entry): entry is string => typeof entry === 'string',
              ),
            }
          : {}),
        ...(Array.isArray(readiness['alternatives'])
          ? {
              alternatives: readiness['alternatives'].filter(
                (entry): entry is string => typeof entry === 'string',
              ),
            }
          : {}),
        ...(readiness['parlorQualified'] === true
          ? { parlorQualified: true }
          : {}),
        ...(typeof readiness['cdlExemptMiles'] === 'number'
          ? { cdlExemptMiles: readiness['cdlExemptMiles'] }
          : {}),
        ...(typeof readiness['payrollOverdueDays'] === 'number'
          ? { payrollOverdueDays: readiness['payrollOverdueDays'] }
          : {}),
        ...(typeof readiness['rampDaysRemaining'] === 'number'
          ? { rampDaysRemaining: readiness['rampDaysRemaining'] }
          : {}),
        ...(typeof readiness['nightExposureCount'] === 'number'
          ? { nightExposureCount: readiness['nightExposureCount'] }
          : {}),
      };
    })
    .sort((left, right) => left.name.localeCompare(right.name));
  const owner = asRecord(record['owner']);
  const ownerWorker = {
    workerId: 'W-owner',
    name: 'Owner (you)',
    role: 'owner',
    wageCentsPerHour: 0,
    fatigue: numberOr(owner['fatigue'], 0),
    certifications: [] as string[],
    owner: true,
    ...(typeof owner['ownerHoursUsed'] === 'number'
      ? { hoursUsedToday: owner['ownerHoursUsed'] }
      : {}),
    ...(typeof owner['ownerHoursBudget'] === 'number'
      ? { hoursBudget: owner['ownerHoursBudget'] }
      : {}),
    ...(typeof owner['ownerHoursCap'] === 'number'
      ? { shiftHours: owner['ownerHoursCap'] }
      : {}),
    ...(typeof owner['ownerOvertimeHours'] === 'number'
      ? { overtimeHours: owner['ownerOvertimeHours'] }
      : {}),
    ...(typeof owner['spanUsed'] === 'number'
      ? { spanUsed: owner['spanUsed'] }
      : {}),
    ...(typeof owner['spanLimit'] === 'number'
      ? { spanLimit: owner['spanLimit'] }
      : {}),
    ...(typeof owner['directReports'] === 'number'
      ? { directReports: owner['directReports'] }
      : {}),
    ...(typeof owner['stress'] === 'number' ? { stress: owner['stress'] } : {}),
    ...(typeof owner['sleepDebt'] === 'number'
      ? { sleepDebt: owner['sleepDebt'] }
      : {}),
    ...(typeof owner['band'] === 'string'
      ? { wellbeingBand: owner['band'] }
      : {}),
    ...(owner['restDayRecommended'] === true
      ? { restDayRecommended: true }
      : {}),
  };
  const records = collectEntityRecords(state);
  const basePrices = state.market?.basePricesCents ?? {};
  const productUnits = new Map(
    input.session.run.catalog.products.products.map((product) => [
      product.id,
      product.base_price.unit,
    ]),
  );
  const marketPrices = Object.entries(state.market?.pricesCents ?? {})
    .map(([productId, priceCents]) => {
      const base = basePrices[productId];
      const unit = productUnits.get(productId);
      const provenance = state.market?.priceProvenance?.[marketCrop(productId)];
      return {
        productId,
        priceCents,
        day: state.clock.day,
        ...(unit === undefined ? {} : { unit }),
        ...(base === undefined ? {} : { basePriceCents: base }),
        ...(base === undefined || base === priceCents
          ? {}
          : { changeCents: priceCents - base }),
        ...(provenance === undefined
          ? {}
          : {
              sourceId: provenance.sourceId,
              sourceLabel: provenance.sourceLabel,
              confidence: provenance.confidence,
            }),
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
  const weatherToday = asRecord(record['weather']);
  // The engine's own regime label for today, reused so the outlook rows and
  // the regime chip cannot disagree about which regime is in force.
  const publishedRegime = asRecord(weatherToday['forecastBand'])['regime'];
  const weatherRegime =
    publishedRegime === 'wet' || publishedRegime === 'dry'
      ? publishedRegime
      : 'normal';
  const outlookByDay = new Map<number, Record<string, unknown>>(
    asArray(weatherToday['forecastOutlook']).flatMap((entry) => {
      const row = asRecord(entry);
      return typeof row['targetDay'] === 'number'
        ? [[row['targetDay'], row] as const]
        : [];
    }),
  );
  const bandOf = (value: unknown): WeatherDayBandView | undefined => {
    const band = asRecord(value);
    const p10 = band['p10'];
    const p50 = band['p50'];
    const p90 = band['p90'];
    return typeof p10 === 'number' &&
      typeof p50 === 'number' &&
      typeof p90 === 'number'
      ? { p10, p50, p90 }
      : undefined;
  };
  const todayNumber = (key: string): number | undefined =>
    asNumber(weatherToday[key]);
  const weatherDays: WeatherDayView[] = Array.from(
    { length: 7 },
    (_, offset) => {
      const absoluteDay = state.clock.day + offset;
      const day = ((((absoluteDay - 1) % 365) + 365) % 365) + 1;
      // Same generator the engine uses, with the regime label it published;
      // the regime-aware temperature/solar shifts are not public, so later
      // rows stay labelled as a seeded outlook rather than a settled value.
      const weather = dailyWeather(input.session.run.seed, day, weatherRegime);
      const outlook = outlookByDay.get(day);
      const bandTMinC =
        outlook === undefined ? undefined : bandOf(outlook['tMinC']);
      const bandTMaxC =
        outlook === undefined ? undefined : bandOf(outlook['tMaxC']);
      const bandPrecipMm =
        outlook === undefined ? undefined : bandOf(outlook['precipMm']);
      // Only call today settled when the engine actually published it.
      const settled = offset === 0 && todayNumber('tMaxC') !== undefined;
      const engineBand = bandTMinC ?? bandTMaxC ?? bandPrecipMm;
      const tMinC = settled
        ? (todayNumber('tMinC') ?? bandTMinC?.p50 ?? weather.tMinC)
        : (bandTMinC?.p50 ?? weather.tMinC);
      const tMaxC = settled
        ? (todayNumber('tMaxC') ?? bandTMaxC?.p50 ?? weather.tMaxC)
        : (bandTMaxC?.p50 ?? weather.tMaxC);
      const precipMm = settled
        ? (todayNumber('precipMm') ?? bandPrecipMm?.p50 ?? weather.precipMm)
        : (bandPrecipMm?.p50 ?? weather.precipMm);
      return {
        offset,
        day,
        tMinC,
        tMaxC,
        precipMm,
        windMs: settled
          ? (todayNumber('windMs') ?? weather.windMs)
          : weather.windMs,
        relativeHumidityPct: settled
          ? (todayNumber('relativeHumidityPct') ?? weather.relativeHumidityPct)
          : weather.relativeHumidityPct,
        solarMj: settled
          ? (todayNumber('solarMj') ?? weather.solarMj)
          : weather.solarMj,
        ...(settled ? {} : { estimate: true as const }),
        basis: settled
          ? 'settled'
          : engineBand === undefined
            ? 'seeded-outlook'
            : 'engine-band',
        ...(bandTMinC === undefined &&
        bandTMaxC === undefined &&
        bandPrecipMm === undefined
          ? {}
          : {
              band: {
                ...(bandTMinC === undefined ? {} : { tMinC: bandTMinC }),
                ...(bandTMaxC === undefined ? {} : { tMaxC: bandTMaxC }),
                ...(bandPrecipMm === undefined
                  ? {}
                  : { precipMm: bandPrecipMm }),
              },
            }),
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
  const handlingByCrop = new Map(
    input.session.run.catalog.grainHandling.profiles.map((profile) => [
      profile.crop_id,
      profile,
    ]),
  );
  // Marketing outlets per crop from the markets catalog, so the crop card can
  // name where a harvest can actually be sold instead of assuming an elevator.
  const outletsByCrop = new Map<
    string,
    { id: string; name: string; channelType: string }[]
  >();
  for (const channel of input.session.run.catalog.markets.channels) {
    for (const cropId of channel.crop_ids) {
      const rows = outletsByCrop.get(cropId) ?? [];
      rows.push({
        id: channel.id,
        name: channel.name,
        channelType: channel.channel_type,
      });
      outletsByCrop.set(cropId, rows);
    }
  }
  // Variety rows for the chooser: catalog traits and the seed-cost premium,
  // grouped by the crop they belong to. Nothing is ranked here; the client
  // compares the published numbers.
  const varietiesByCrop = new Map<
    string,
    {
      id: string;
      name: string;
      maturityOffsetDays: number;
      yieldPotentialPct: number;
      diseaseResistancePct: number;
      seedCostPremiumPct: number;
    }[]
  >();
  for (const variety of input.session.run.catalog.varieties.varieties) {
    const rows = varietiesByCrop.get(variety.crop_id) ?? [];
    rows.push({
      id: variety.id,
      name: variety.name,
      maturityOffsetDays: variety.maturity_offset_days,
      yieldPotentialPct: variety.yield_potential_pct,
      diseaseResistancePct: variety.disease_resistance_pct,
      seedCostPremiumPct: variety.seed_cost_premium_pct,
    });
    varietiesByCrop.set(variety.crop_id, rows);
  }
  const crops = input.session.run.catalog.crops.crops
    .map((crop) => {
      const rate = crop.planting.seed_rates[0];
      const handling = handlingByCrop.get(crop.id);
      const outlets = outletsByCrop.get(crop.id);
      const varieties = varietiesByCrop.get(crop.id);
      return {
        cropId: crop.id,
        name: crop.name,
        ...(crop.category === undefined ? {} : { category: crop.category }),
        ...(varieties === undefined ? {} : { varieties }),
        ...(rate === undefined
          ? {}
          : { seedRateQuantity: rate.quantity, seedRateUnit: rate.unit }),
        daysToMaturity: crop.gdd.to_maturity_c_days,
        ...(crop.stand_life_years === undefined
          ? {}
          : { standLifeYears: crop.stand_life_years }),
        plantingWindow: crop.planting.window,
        harvestWindow: crop.harvest,
        ...(outlets === undefined ? {} : { marketOutlets: outlets }),
        ...(crop.pollination_effect === null
          ? {}
          : { pollinationEffect: crop.pollination_effect }),
        flags: crop.flags,
        ...(crop.planting.optimal_window === null
          ? {}
          : { optimalPlantingWindow: crop.planting.optimal_window }),
        ...(handling === undefined
          ? {}
          : {
              handling: {
                handlingClass: handling.handling_class,
                moistureKind: handling.moisture_kind,
                ...(handling.ideal_harvest_moisture_pct === null
                  ? {}
                  : { idealHarvestMoisturePct: handling.ideal_harvest_moisture_pct }),
                ...(handling.safe_storage_moisture_pct === null
                  ? {}
                  : { safeStorageMoisturePct: handling.safe_storage_moisture_pct }),
                ...(handling.elevator_severe_moisture_pct === null
                  ? {}
                  : { severeMoisturePct: handling.elevator_severe_moisture_pct }),
                ...(handling.elevator_drying_gate_pct === null
                  ? {}
                  : { dryingGatePct: handling.elevator_drying_gate_pct }),
                ...(handling.field_drydown_rate_pct_per_day === null
                  ? {}
                  : { drydownPctPerDay: handling.field_drydown_rate_pct_per_day }),
                ...(handling.test_weight_lb_per_bu === null
                  ? {}
                  : { testWeightLbPerBu: handling.test_weight_lb_per_bu }),
                ...(handling.short_term_holding_hours === null
                  ? {}
                  : { shortTermHoldingHours: handling.short_term_holding_hours }),
              },
            }),
      };
    })
    .sort((left, right) => left.name.localeCompare(right.name))
    .slice(0, 200);
  const stockByProduct = new Map<string, number>();
  for (const lot of state.inventory) {
    if (lot.quantity <= 0) continue;
    stockByProduct.set(
      lot.productId,
      (stockByProduct.get(lot.productId) ?? 0) + lot.quantity,
    );
  }
  const products = input.session.run.catalog.products.products
    .map((product) => ({
      productId: product.id,
      name: product.name,
      category: product.category,
      basePriceCents: product.base_price.amount_cents,
      unit: product.base_price.unit,
      supplierId: product.supplier_id,
      stockQuantity: Math.round((stockByProduct.get(product.id) ?? 0) * 100) / 100,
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
  // The engine shapes each herd row; the wire contract types the members the
  // Animals desk reads and keeps the rest readable through an index signature.
  const herds = asArray(record['herds']) as readonly HerdView[];
  const livestock = input.session.run.catalog.animals.animals.map((animal) => ({
    speciesId: animal.id,
    name: animal.name,
    units: animal.units,
    ...(animal.starter_head === undefined
      ? {}
      : { starterHead: animal.starter_head }),
    housing: animal.housing,
    cycle: animal.cycle,
    products: [...animal.products],
    ...(animal.purchase_price_cents_per_head === undefined
      ? {}
      : { purchasePriceCentsPerHead: animal.purchase_price_cents_per_head }),
    ...(animal.purchase_age_days === undefined
      ? {}
      : { purchaseAgeDays: animal.purchase_age_days }),
    dailyFeedKgPerHead: animal.daily_feed_kg_per_head,
    dailyWaterLPerHead: animal.daily_water_l_per_head,
  }));
  const poultryNextActions = asArray(record['poultryNextActions']) as readonly PoultryNextActionView[];
  const parlourCrew = asArray(record['parlourCrew']) as readonly ParlourCrewView[];
  // Notices, domains and the cash/capacity projections are engine truth the
  // journal and Farm Desk read directly; the total is never recomputed from
  // the visible slice.
  const notices = asArray(record['notices']) as readonly NoticeView[];
  const noticeCount = asNumber(record['noticeCount']) ?? notices.length;
  const noticesDropped = asNumber(record['noticesDropped']);
  const actionableNotices = asNumber(record['actionableNotices']);
  const domains = asArray(record['domains']).filter(
    (entry): entry is string => typeof entry === 'string',
  );
  const pendingInputs = asArray(record['pendingInputs']) as readonly PendingInputView[];
  const cashFlowRecord = asRecord(record['cashFlow']);
  const cashFlow: CashFlowView | undefined =
    typeof cashFlowRecord['horizonDays'] !== 'number'
      ? undefined
      : {
          horizonDays: cashFlowRecord['horizonDays'],
          payableCents: numberOr(cashFlowRecord['payableCents'], 0),
          overdueCents: numberOr(cashFlowRecord['overdueCents'], 0),
          runwayDays:
            typeof cashFlowRecord['runwayDays'] === 'number'
              ? cashFlowRecord['runwayDays']
              : null,
          critical: cashFlowRecord['critical'] === true,
        };
  const capacityRecord = asRecord(record['capacity']);
  const capacity: CapacityView | undefined =
    typeof capacityRecord['machineSlots'] !== 'number'
      ? undefined
      : {
          active: numberOr(capacityRecord['active'], 0),
          queued: numberOr(capacityRecord['queued'], 0),
          paused: numberOr(capacityRecord['paused'], 0),
          machineSlots: capacityRecord['machineSlots'],
          crewSlots: numberOr(capacityRecord['crewSlots'], 0),
          serviceableTrucks: numberOr(capacityRecord['serviceableTrucks'], 0),
        };
  const builtAtDay = asNumber(record['day']);
  const builtAtPhase = record['phase'];
  const builtAtTick = asNumber(record['tick']);
  const builtAt: ContextBuiltAtView | undefined =
    builtAtDay === undefined || typeof builtAtPhase !== 'string'
      ? undefined
      : { day: builtAtDay, phase: builtAtPhase, tick: builtAtTick ?? 0 };
  const spatial = spatialView(input.session);
  const nightClose = nightCloseView(record['yesterday']);
  const backlog = asRecord(record['reviewBacklog']);
  const criticalUnreviewed = asNumber(backlog['criticalUnreviewed']);
  const reviewBacklog =
    criticalUnreviewed === undefined || criticalUnreviewed === 0
      ? undefined
      : {
          criticalUnreviewed,
          taskIds: asArray(backlog['taskIds'])
            .filter((entry): entry is string => typeof entry === 'string')
            .slice(0, MAX_DESK_ARRAY),
        };
  return {
    turnId: input.turnId,
    session: input.sessionView,
    observation,
    alerts: asArray(record['alerts']),
    deadlines: asArray(record['deadlines']),
    notices,
    noticeCount,
    ...(noticesDropped === undefined || noticesDropped === 0
      ? {}
      : { noticesDropped }),
    ...(actionableNotices === undefined || actionableNotices === 0
      ? {}
      : { actionableNotices }),
    ...(domains.length === 0 ? {} : { domains }),
    ...(pendingInputs.length === 0 ? {} : { pendingInputs }),
    ...(cashFlow === undefined ? {} : { cashFlow }),
    ...(builtAt === undefined ? {} : { builtAt }),
    ...(spatial === undefined ? {} : { spatial }),
    ...(nightClose === undefined ? {} : { nightClose }),
    ...(reviewBacklog === undefined ? {} : { reviewBacklog }),
    fields: asArray(record['fields']),
    herds,
    ...(poultryNextActions.length === 0 ? {} : { poultryNextActions }),
    ...(parlourCrew.length === 0 ? {} : { parlourCrew }),
    livestock,
    workOrders: asArray(record['workOrders']) as readonly WorkOrderView[],
    ...(capacity === undefined ? {} : { capacity }),
    machines,
    workers: [ownerWorker, ...workers],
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
      ...buildDesks(record, state, input.session.run.seed),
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
        ...(() => {
          const supplyShocks: SupplyShockView[] = (
            state.supplyShocks?.records ?? []
          )
            .filter((shock) => shock.status === 'active')
            .sort(
              (left, right) =>
                left.expiresYearIndex - right.expiresYearIndex ||
                left.expiresDay - right.expiresDay ||
                left.id.localeCompare(right.id),
            )
            .slice(0, MAX_DESK_ARRAY)
            .map((shock) => ({
              id: shock.id,
              shockId: shock.shockId,
              category: shock.category,
              severity: shock.severity,
              ...(shock.priceMultiplier === undefined
                ? {}
                : { priceMultiplier: shock.priceMultiplier }),
              ...(shock.rationingPct === undefined
                ? {}
                : { rationingPct: shock.rationingPct }),
              ...(shock.affectedProductIds === undefined
                ? {}
                : {
                    affectedProductIds: shock.affectedProductIds.slice(
                      0,
                      MAX_DESK_KEYS,
                    ),
                  }),
              ...(shock.affectedProductCategories === undefined
                ? {}
                : {
                    affectedProductCategories:
                      shock.affectedProductCategories.slice(0, MAX_DESK_KEYS),
                  }),
              expiresYearIndex: shock.expiresYearIndex,
              expiresDay: shock.expiresDay,
            }));
          return supplyShocks.length === 0 ? {} : { supplyShocks };
        })(),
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
        forageWindrows: forageWindrowsView(
          asRecord(asRecord(record['v6'])['forage'])['windrows'],
        ),
        ...foragePricingView(asRecord(record['v6'])['forage']),
        ...(() => {
          const fuel = fuelDeskView(asRecord(record['v6'])['fuel']);
          return fuel === undefined ? {} : { fuel };
        })(),
        dealerMachines: dealerMachineViews(
          input.session.run.catalog.equipment.machines,
        ),
      },
    },
    tools,
    roundBudget: { used, left, max },
    ...(() => {
      const guards = guardStateView(input.session);
      return guards === undefined ? {} : { guards };
    })(),
  };
}
