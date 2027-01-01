import type { GameInputKind, GameOption } from './types';

// @lat: [[web-client#Web client#Game logic#Action field metadata]]
/**
 * Curated form metadata for the guided action dialogs.
 *
 * The provider schemas expose one shared argument vocabulary on almost every
 * tool, so a schema alone cannot say which fields a chore actually needs. This
 * table names the fields per action, marks the optional ones, and supplies the
 * bounds, defaults and hints the dialog shows. Keys are matched by argument
 * family (crop, cropId and crop_id are one field), so an alias never renders
 * twice.
 */
export interface FieldHint {
  readonly kind?: GameInputKind;
  readonly label?: string;
  readonly hint?: string;
  readonly example?: string;
  readonly blankBehavior?: string;
  readonly placeholder?: string;
  readonly unit?: string;
  readonly min?: number;
  readonly max?: number;
  readonly step?: number;
  readonly integer?: boolean;
  readonly defaultValue?: string | number | boolean;
  readonly quickValues?: readonly number[];
  readonly options?: readonly GameOption[];
  readonly allowEmpty?: boolean;
  readonly allowCustom?: boolean;
}

export interface ExtraFields {
  readonly required?: readonly string[];
  readonly optional?: readonly string[];
}

const FAMILY_ALIASES: Readonly<Record<string, string>> = {
  qty: 'quantity',
  item: 'product',
  produce: 'product',
  animalunitmonth: 'animalunitmonths',
  acre: 'acres',
  day: 'days',
  hour: 'hours',
  session: 'sessionid',
  spreader: 'machine',
};

const familyCache = new Map<string, string>();

/** One stable name for every spelling of the same argument. */
export function argFamily(key: string): string {
  const cached = familyCache.get(key);
  if (cached !== undefined) return cached;
  const base = key
    .replace(/Ids$/, '')
    .replace(/_ids$/, '')
    .replace(/Id$/, '')
    .replace(/_id$/, '')
    .replace(/_/g, '')
    .toLowerCase();
  const family = FAMILY_ALIASES[base] ?? base;
  familyCache.set(key, family);
  return family;
}

const STRING_TAIL =
  /(id|ids|basis|name|note|reason|method|kind|type|status|code|ref|mode|date|unit)$/i;
const NUMERIC_TAIL =
  /(acres?|days?|hours?|years?|months?|kg|km|mm|cm|litres?|liters?|bushels|bu|qty|quantity|heads?|count|pct|percent|rate|price|amount|wage|rent|reserve|fingerlings|seeds?|units?|passes|depth|weight|gain|factor|fraction|bps|purity|vigor|moisture|temperature|humidity|pressure|speed|width|population|elevation|slope|score)$/i;
const INTEGER_TAIL =
  /(heads?|count|qty|quantity|days?|passes|fingerlings|units?|seeds?|eggs?)$/i;

/** Whether an untyped argument name reads as a numeric field. */
export function looksNumericKey(key: string): boolean {
  if (/cents/i.test(key)) {
    return !/(basis|name|note|reason|method|code|ref|mode)$/i.test(key);
  }
  if (STRING_TAIL.test(key)) return false;
  return NUMERIC_TAIL.test(key);
}

/** Whether a numeric argument should accept whole units only. */
export function looksIntegerKey(key: string): boolean {
  return INTEGER_TAIL.test(key);
}

const ENTITY_WORDS: readonly string[] = [
  'workorder',
  'equipment',
  'structure',
  'product',
  'policy',
  'contract',
  'certification',
  'programme',
  'counterparty',
  'beneficial',
  'chore',
  'control',
  'position',
  'channel',
  'amendment',
  'auction',
  'collateral',
  'chain',
  'nozzle',
  'duty',
  'offering',
  'offer',
  'event',
  'buyer',
  'parcel',
  'ticket',
  'species',
  'housing',
  'machine',
  'herd',
  'worker',
  'field',
  'crop',
  'lot',
  'pond',
  'batch',
  'session',
  'lease',
  'loan',
  'ppe',
];

const ENTITY_KIND_ALIASES: readonly (readonly [RegExp, string])[] = [
  [/^(operator|hand|crew|manager|foreman|assignee)/, 'worker'],
  [
    /^(spreader|tractor|implement|attachment|combine|planter|sprayer)/,
    'machine',
  ],
  [/^(sire|dam|donor|recipient|calf|cow|bull|heifer|steer|flock)/, 'herd'],
];

/**
 * The entity family an argument names, even when it is a qualified id like
 * donorHerdId or spreaderId. Separate from argFamily, which only collapses
 * spellings of the same argument so two herds in one call stay distinct.
 */
export function entityKindFor(key: string): string | undefined {
  let normalized = key.replace(/_/g, '').toLowerCase();
  for (const [pattern, replacement] of ENTITY_KIND_ALIASES) {
    normalized = normalized.replace(pattern, replacement);
  }
  return ENTITY_WORDS.find(
    (word) =>
      normalized === word ||
      normalized === `${word}s` ||
      normalized === `${word}id` ||
      normalized === `${word}ids` ||
      normalized.endsWith(`${word}id`) ||
      normalized.endsWith(`${word}ids`),
  );
}

const FIELD_OPTIONS: Readonly<Record<string, readonly GameOption[]>> = {
  hireRole: [
    { value: 'operator', label: 'Operator' },
    { value: 'field', label: 'Field hand' },
    { value: 'livestock', label: 'Livestock hand' },
    { value: 'logistics', label: 'Logistics' },
    { value: 'foreman', label: 'Foreman' },
  ],
  workerSpecialty: [
    { value: 'milker', label: 'Milker' },
    { value: 'stockperson', label: 'Stockperson' },
    { value: 'machine_operator', label: 'Machine operator' },
    { value: 'spray_hand', label: 'Spray hand' },
    { value: 'flower_cutter', label: 'Flower cutter' },
  ],
  certificationExam: [
    {
      value: 'sprayer_applicator',
      label: 'Sprayer applicator',
      detail: 'Pesticide applicator licence; gates the spray passes.',
    },
    {
      value: 'wps_handler',
      label: 'WPS handler',
      detail: 'Worker Protection Standard handler card.',
    },
    {
      value: 'cdl',
      label: 'CDL',
      detail:
        "Commercial driver's licence; gates the heavy truck beyond the 150-mile farm exemption.",
    },
    {
      value: 'equipment_training',
      label: 'Equipment training',
      detail: 'Machine setup and calibration training.',
    },
    {
      value: 'livestock_safety',
      label: 'Livestock safety',
      detail: 'Safe handling and restraint of livestock.',
    },
    {
      value: 'vet_assistant',
      label: 'Vet assistant',
      detail: 'Supports veterinary procedures and herd health.',
    },
  ],
  storageAction: [
    { value: 'estimate', label: 'Estimate drying and storage' },
    { value: 'prep_bin', label: 'Prepare a bin' },
    { value: 'assign_bin_observer', label: 'Assign a bin observer' },
    { value: 'bait', label: 'Bait for pests' },
    { value: 'bin_prep_status', label: 'Read bin prep status' },
    { value: 'enter_bin', label: 'Enter a bin' },
    { value: 'dry_batch', label: 'Dry a batch' },
    { value: 'aerate', label: 'Aerate' },
    { value: 'hold_flowers', label: 'Hold flowers' },
    { value: 'protect_clamp', label: 'Protect a clamp' },
    { value: 'refuel_dryer', label: 'Refuel the dryer' },
    { value: 'repair_dryer', label: 'Repair the dryer' },
    { value: 'move', label: 'Move a lot' },
  ],
  healthTaskKind: [
    { value: 'vaccinate', label: 'Vaccinate' },
    { value: 'preg_check', label: 'Pregnancy check' },
    { value: 'lameness_score', label: 'Lameness score' },
    { value: 'fec', label: 'Fecal egg count' },
    { value: 'scc', label: 'Somatic cell count' },
  ],
  careTask: [
    { value: 'feed', label: 'Feed' },
    { value: 'water', label: 'Water' },
    { value: 'bedding', label: 'Bedding' },
    { value: 'cleaning', label: 'Cleaning' },
    { value: 'milking', label: 'Milking' },
    { value: 'vaccinate', label: 'Vaccinate' },
    { value: 'deworm', label: 'Deworm' },
    { value: 'foot_trim', label: 'Foot trim' },
    { value: 'fencing', label: 'Fencing' },
    { value: 'maintenance', label: 'Maintenance' },
    { value: 'spraying', label: 'Spraying' },
    { value: 'harvest', label: 'Harvest' },
    { value: 'hauling', label: 'Hauling' },
  ],
  tradeUnit: [
    { value: 'bu', label: 'Bushels (bu)' },
    { value: 'kg', label: 'Kilograms (kg)' },
    { value: 'lb', label: 'Pounds (lb)' },
    { value: 't', label: 'Tonnes (t)' },
    { value: 'L', label: 'Litres (L)' },
    { value: 'head', label: 'Head' },
    { value: 'acres', label: 'Acres' },
    { value: 'bunch', label: 'Bunches' },
    { value: 'each', label: 'Each' },
  ],
  seasonPhase: [
    { value: 'spring', label: 'Spring' },
    { value: 'summer', label: 'Summer' },
    { value: 'fall', label: 'Fall' },
    { value: 'winter', label: 'Winter' },
  ],
  trainingSystem: [
    { value: 'open_center', label: 'Open center' },
    { value: 'vertical_shoot', label: 'Vertical shoot' },
    { value: 'pergola', label: 'Pergola' },
    { value: 'spur_pruned', label: 'Spur pruned' },
  ],
  workforceAction: [
    { value: 'hire', label: 'Hire a hand' },
    { value: 'roster', label: 'Book a care duty' },
    { value: 'spray_duty', label: 'Book a spray duty' },
    { value: 'run_round', label: 'Complete a manual round' },
    { value: 'gaps', label: 'Read roster gaps' },
    { value: 'spend_limit', label: 'Set a foreman limit' },
    { value: 'specialty', label: 'Assign a specialty' },
    { value: 'status', label: 'Read a worker' },
    { value: 'certify', label: 'Pay for a certification exam' },
  ],
  beeAction: [
    { value: 'inspect', label: 'Inspect colonies' },
    { value: 'establish', label: 'Establish a colony' },
    { value: 'place', label: 'Place hives' },
    { value: 'split', label: 'Split a colony' },
    { value: 'feed', label: 'Feed' },
    { value: 'treat', label: 'Treat' },
    { value: 'requeen', label: 'Requeen' },
    { value: 'harvest', label: 'Harvest honey' },
    { value: 'clean_storage', label: 'Clean storage' },
    { value: 'grade', label: 'Grade honey' },
    { value: 'offers', label: 'Read pollination offers' },
    { value: 'inspect_contracts', label: 'Inspect pollination contracts' },
    { value: 'accept_contract', label: 'Accept a contract' },
    { value: 'cancel_contract', label: 'Cancel a contract' },
  ],
  marketAction: [
    { value: 'enable', label: 'Enable report days' },
    { value: 'calendar', label: 'Read the report calendar' },
    { value: 'bid', label: 'Read a cash bid' },
    { value: 'weight', label: 'Assess an animal' },
  ],
  forecastVariable: [
    { value: 'tMaxC', label: 'Maximum temperature' },
    { value: 'tMinC', label: 'Minimum temperature' },
    { value: 'precipMm', label: 'Rainfall' },
    { value: 'rainProbability', label: 'Rain chance' },
    { value: 'price', label: 'Crop price' },
  ],
  adviceTopic: [
    { value: 'price', label: 'Price' },
    { value: 'yield', label: 'Yield' },
    { value: 'basis', label: 'Basis' },
    { value: 'hta', label: 'HTA' },
    { value: 'options', label: 'Options' },
    { value: 'supply_shock', label: 'Supply shock' },
    { value: 'buyer_reputation', label: 'Buyer standing' },
    { value: 'weather', label: 'Weather' },
    { value: 'heat', label: 'Heat' },
    { value: 'cold', label: 'Cold' },
    { value: 'storm', label: 'Storm' },
    { value: 'frost', label: 'Frost' },
    { value: 'equipment', label: 'Equipment' },
  ],
  housingKind: [
    { value: 'freerange', label: 'Free range' },
    { value: 'pasture', label: 'Pasture' },
    { value: 'confinement', label: 'Confinement' },
    { value: 'freestall', label: 'Free stall' },
    { value: 'brooder', label: 'Brooder' },
    { value: 'pen', label: 'Pen' },
  ],
  fuelSource: [
    { value: 'yard', label: 'Yard tank' },
    { value: 'pump', label: 'Elevator pump' },
  ],
  auditStatus: [
    { value: 'complete', label: 'Complete' },
    { value: 'missing', label: 'Missing' },
    { value: 'waived', label: 'Waived' },
  ],
};

/**
 * Extra fields the guided dialog offers per action id. Required fields render
 * in the form; optional ones sit under "More options".
 */
export const EXTRA_FIELDS: Readonly<Record<string, ExtraFields>> = {
  'order-input': {
    required: ['product', 'quantity'],
    optional: ['deliveryDay', 'refugeAcres', 'refugeTotalAcres'],
  },
  'set-milking-routine': { required: ['timesPerDay'] },
  plant: {
    optional: [
      'variety',
      'seedLotId',
      'seedUnits',
      'targetPopulationPerAcre',
      'populationFactor',
      'planterDepthIn',
      'replant',
      'savedTraitSeed',
    ],
  },
  spray: {
    optional: [
      'waterVolumeLPerAc',
      'pressurePsi',
      'boomHeightM',
      'nozzleId',
      'tankMixIds',
      'strictLabelMode',
      'acres',
      'bufferM',
      'stopRule',
      'mapRef',
      'readBack',
    ],
  },
  'enroll-crp': {
    required: ['parcelId'],
    optional: ['leaseId'],
  },
  'establish-perennial-block': {
    required: ['fieldId', 'cropId', 'trainingSystem'],
  },
  'apply-digestate': {
    required: ['fieldId'],
  },
  fertilize: {
    optional: ['growthStageAtApplication', 'incorporation_planned'],
  },
  lime: { optional: ['spreaderId', 'acres', 'incorporation_planned'] },
  'mow-forage': { optional: ['cropId', 'acres'] },
  'lease-pasture': {
    optional: [
      'field_id',
      'animal_unit_months',
      'rate_cents_per_acre',
      'rate_cents_per_aum',
    ],
  },
  'release-beneficials': { optional: ['lotId'] },
  'accept-job': { optional: ['hours', 'completed', 'daysLate'] },
  'record-side-income': {
    optional: ['offerId', 'ownerHours', 'daysLate', 'completed'],
  },
  housing: {
    required: ['kind', 'capacityHead'],
    optional: ['housingId', 'areaAcres', 'beddingKind', 'ventilation'],
  },
  'buy-machine': {
    required: ['equipmentId'],
    optional: ['used', 'options', 'financed'],
  },
  'hire-worker': {
    required: ['role'],
    optional: ['skill', 'index', 'hourlyWageCents', 'seasonPhase'],
  },
  'manage-workforce': {
    required: ['action'],
    optional: [
      'workerId',
      'task',
      'specialty',
      'certification',
      'limitCents',
      'intervalDays',
      'dutyId',
      'assignees',
    ],
  },
  'train-worker': { required: ['workerId'] },
  sell: { required: ['product', 'quantity'], optional: ['lotId'] },
  'assign-task': {
    required: ['workerId', 'task'],
    optional: ['hours', 'targetId', 'instruction', 'kind', 'stopRule'],
  },
  'sell-spot': {
    required: ['crop'],
    optional: ['lotId', 'quantity', 'signalRef'],
  },
  'sell-perennial-fruit': { required: ['lotId'] },
  'schedule-delivery': {
    required: ['lotId', 'dest', 'quantity'],
    optional: ['deliveryDay'],
  },
  'haul-load': { required: ['lotId', 'machineId', 'dest', 'quantity'] },
  'settle-elevator': { required: ['ticketId'] },
  'store-grain': { required: ['lotId', 'structureId'] },
  'sell-machine': { required: ['machineId'] },
  'market-reports': {
    required: ['action'],
    optional: ['crop', 'lotId', 'species', 'weightKg'],
  },
  'build-processing-line': { required: ['kind'] },
  'sell-direct': { required: ['lot_id'], optional: ['channel', 'quantity'] },
  dispose: { required: ['collected'] },
  'dry-grain': { required: ['lotId', 'targetMoisturePct'] },
  forecast: {
    required: ['variable', 'targetDay', 'value'],
    optional: ['subjectId', 'p10', 'p90'],
  },
  'request-advice': {
    required: ['topic'],
    optional: ['source', 'crop_id', 'signalRef'],
  },
  'open-futures': {
    required: ['crop', 'side', 'quantity'],
    optional: ['deliveryDay'],
  },
  'limit-order': {
    required: ['productId', 'quantity', 'priceCents'],
    optional: ['expiresDay', 'inventoryLotId'],
  },
  'sample-lot': {
    required: ['lotId'],
    optional: ['contractId', 'programmeId'],
  },
  'herd-work-weigh': { required: ['sessionId'] },
  'herd-work-trim': { required: ['sessionId'] },
  'manage-bees': {
    required: ['action'],
    optional: ['colonyId', 'offerId'],
  },
  certification: {
    required: ['certification'],
    optional: ['acres', 'confirm'],
  },
  'chain-audit': {
    required: ['chainId', 'dutyId', 'status'],
    optional: ['evidenceTool', 'note'],
  },
  'coop-deliver': { required: ['lotId', 'quantity'] },
  'process-livestock': {
    required: ['herdId', 'species', 'headCount'],
    optional: ['pickupDay', 'transportHours', 'transportCondition'],
  },
  negotiate: { required: ['sessionId'], optional: ['lotId', 'quantity'] },
  'auction-machine': {
    required: ['machineId'],
    optional: ['reservePriceCents'],
  },
  'sell-land': { required: ['parcelId'] },
  'eco-credits': { required: ['field_id'], optional: ['recordId'] },
  'sell-forage': {
    required: ['product', 'quantity'],
    optional: ['lotId', 'cropId'],
  },
  florist: { required: ['cropId', 'quantity'] },
  agritourism: { required: ['offeringId'], optional: ['heads'] },
  'land-enterprise': { required: ['kind', 'fieldId', 'acres'] },
  'noncrop-claim': {
    required: ['policyId', 'eventId'],
    optional: ['lossCents', 'lossDay', 'reportedDay'],
  },
  'pp-claim': { required: ['policyId', 'eventId', 'acres'] },
  pledge: {
    required: ['collateral_id'],
    optional: ['loan_id'],
  },
  repay: { required: ['amountCents'] },
  'tax-election': {
    required: ['assetClass'],
    optional: ['expensingLimitCents', 'assetCostCents'],
  },
  'lease-settle': {
    required: ['leaseId', 'sessionId'],
    optional: ['managerId'],
  },
  'negotiation-open': {
    required: ['counterpartyKind', 'subjectKind'],
    optional: ['profileId', 'subjectId', 'counterpartyId'],
  },
  'negotiation-offer': {
    required: ['sessionId', 'priceCents'],
    optional: ['quantity', 'unit'],
  },
  'negotiation-withdraw': { required: ['sessionId'] },
  'negotiation-status': { optional: ['sessionId'] },
  'pay-payroll': { optional: ['amountCents'] },
  'buy-ppe': { required: ['ppeId', 'quantity'] },
  'file-acreage': {
    required: ['crop', 'filedAcres'],
    optional: ['year'],
  },
  refuel: { required: ['machineId', 'litres'], optional: ['source'] },
  'refuel-generator': { required: ['litres'] },
  'quote-inspection': { required: ['lotId'], optional: ['quantityBu'] },
  inventory: { optional: ['limit'] },
  'futures-curve': { required: ['cropId'], optional: ['deliveryDays'] },
  welfare: { optional: ['herdId'] },
  nav: { optional: ['section', 'limit'] },
  'rank-buyers': { optional: ['cropId', 'lotId', 'quantityBu'] },
  'lease-status': { optional: ['leaseId'] },
  'hire-market': { optional: ['seasonPhase'] },
  'repair-machine': {
    required: ['machineId'],
    optional: ['vendor', 'conditionGain', 'express'],
  },
  'hire-contractor': { optional: ['startDay', 'bookOnly'] },
  'buy-livestock': { optional: ['housing', 'housingId'] },
  'move-herd': { required: ['housingId'], optional: ['paddockId'] },
  'inspect-infrastructure': { required: ['assetId'] },
  'repair-infrastructure': {
    required: ['assetId'],
    optional: ['work_order_id'],
  },
  'dispose-infrastructure': { required: ['assetId'] },
  cull: { optional: ['head_count'] },
  'record-farm-plan': {
    required: [
      'plannedRevenueCents',
      'plannedExpenseCents',
      'capitalIntentCents',
    ],
    optional: ['amend', 'note'],
  },
  'farm-plan-variance': { optional: ['planId'] },
};

const HINT_TABLE: Readonly<
  Record<string, Readonly<Record<string, FieldHint>>>
> = {
  order_input: {
    product: {
      label: 'Product',
      hint: 'What to buy. Each product lists its unit price and the stock already on the farm.',
    },
    quantity: {
      label: 'Quantity',
      min: 1,
      step: 1,
      integer: true,
      defaultValue: 1,
      quickValues: [1, 10, 25, 50, 100],
      example: '100',
      hint: 'Whole units in the product unit (seeds, tonnes, litres or bushels).',
    },
    deliveryDay: {
      label: 'Deliver on day',
      min: 1,
      max: 365,
      step: 1,
      integer: true,
      blankBehavior: 'the supplier lead time (next morning by default)',
      hint: 'A future day buys forward and books the delivery then.',
    },
    refugeAcres: {
      kind: 'number',
      label: 'Refuge acres',
      min: 0,
      unit: 'acres',
      hint: 'Trait seed only: non-traited refuge planted alongside.',
    },
    refugeTotalAcres: {
      kind: 'number',
      label: 'Total acres',
      min: 0,
      unit: 'acres',
      hint: 'The whole planted acreage the refuge share is measured against.',
    },
  },
  plant_field: {
    // The engine publishes no per-crop seed-unit ceiling. `max` is a defensive
    // input cap, not a duplicated engine value; the real rate comes from the
    // catalog's first seed rate on the settled quote.
    seed_units: {
      label: 'Seed units',
      unit: 'seed units',
      min: 1,
      max: 1_000_000,
      step: 1,
      integer: true,
      hint: 'Total seed in the first catalog rate unit for this crop.',
      blankBehavior: 'the catalog seed rate for the selected crop and acres',
    },
    variety: {
      hint: 'Optional catalog variety. It changes the seed price and availability.',
      blankBehavior: 'the standard base variety for the crop',
    },
    seedLotId: {
      hint: 'Optional seed lot to draw from instead of fresh dealer seed.',
    },
    targetPopulationPerAcre: {
      kind: 'number',
      label: 'Target population',
      unit: 'seeds/ac',
      min: 0,
      step: 1000,
      hint: 'Plants per acre. The crop band refuses a rate far outside it, and this overrides the population factor.',
    },
    populationFactor: {
      kind: 'number',
      label: 'Population factor',
      min: 0.5,
      max: 1.5,
      step: 0.05,
      blankBehavior: '1, the plan seeding rate',
      hint: 'A multiplier on the plan rate: below 1 thins a partial stand, above 1 thickens it. Prefer Target population for an agronomic rate.',
    },
    planterDepthIn: {
      label: 'Planter depth (in)',
      min: 0.25,
      max: 10,
      step: 0.25,
      hint: 'Inches, not centimetres. The engine accepts (0, 10] inches; check the crop guide for the recommended depth.',
    },
    replant: {
      kind: 'boolean',
      label: 'Replant a failed stand',
      hint: 'Runs the replant decision for a failed stand instead of a fresh planting.',
    },
    savedTraitSeed: {
      kind: 'boolean',
      label: 'Use saved trait seed',
      hint: 'Plants from saved trait seed; a trait licence must still be in place.',
    },
  },
  spray_field: {
    rate_l_ac: {
      kind: 'number',
      min: 0,
      step: 0.01,
      unit: 'L/ac',
      hint: 'The product label maximum for the chosen crop and product caps this.',
    },
    acres: {
      kind: 'number',
      min: 0,
      unit: 'acres',
      hint: 'Leave blank for the whole field.',
    },
    waterVolumeLPerAc: {
      kind: 'number',
      label: 'Water volume (L/ac)',
      min: 20,
      max: 400,
      unit: 'L/ac',
    },
    pressurePsi: {
      kind: 'number',
      label: 'Pressure',
      min: 15,
      max: 120,
      step: 1,
      unit: 'psi',
    },
    boomHeightM: {
      kind: 'number',
      label: 'Boom height',
      min: 0.3,
      max: 1.5,
      step: 0.05,
      unit: 'm',
      hint: 'Metres above the canopy; too high drifts, too low streaks.',
    },
    tankMixIds: {
      kind: 'list',
      label: 'Tank mix',
      placeholder: 'productId, productId',
      hint: 'Up to four compatible products in one tank.',
    },
    strictLabelMode: {
      kind: 'boolean',
      label: 'Strict label mode',
      hint: 'Hard-blocks pollinator, max-rate, certification, wind, rainfast and inversion reasons before any chemical is used.',
    },
    nozzleId: {
      label: 'Nozzle',
      hint: 'Optional nozzle id from the sprayer setup.',
    },
    bufferM: {
      kind: 'number',
      label: 'Buffer (m)',
      min: 0,
      unit: 'm',
      hint: 'Distance kept from water and sensitive sites.',
    },
    stopRule: {
      label: 'Stop rule',
      hint: 'Wind and rain limits that will pause the pass.',
    },
    mapRef: { label: 'Map reference' },
    readBack: { label: 'Read-back ticket' },
  },
  fertilise_field: {
    rate_lb_ac: {
      kind: 'number',
      min: 0,
      max: 90,
      step: 1,
      unit: 'lb/ac',
      defaultValue: 45,
      hint: 'Agronomic band 0-90 lb N/ac (midpoint 45). The product analysis, crop target and product maximum still cap the useful rate.',
    },
    growthStageAtApplication: { label: 'Growth stage' },
    incorporation_planned: {
      kind: 'boolean',
      label: 'Incorporate after applying',
    },
  },
  apply_digestate: {
    fieldId: {
      label: 'Field',
      hint: 'Spreads the digester digestate for its nitrogen and organic residue.',
    },
  },
  apply_lime: {
    tonsPerAcre: { min: 0, max: 10, step: 0.1, unit: 't/ac' },
    spreaderId: { label: 'Spreader' },
    acres: { kind: 'number', min: 0, unit: 'acres' },
    incorporation_planned: {
      kind: 'boolean',
      label: 'Incorporate after applying',
    },
  },
  irrigate_field: {
    mm: {
      kind: 'number',
      label: 'Depth (mm)',
      min: 1,
      max: 100,
      step: 1,
      unit: 'mm',
      hint: 'Water applied per order; the engine accepts (0, 100] mm.',
    },
  },
  harvest_field: {
    headerId: {
      label: 'Header',
      hint: 'Must match the crop; a mismatch is priced unless acknowledged.',
    },
    mismatchOverride: {
      kind: 'boolean',
      label: 'Accept the header mismatch loss',
    },
    cylinderConcaveMm: {
      kind: 'number',
      label: 'Cylinder concave',
      min: 0,
      max: 30,
      step: 1,
      unit: 'mm',
    },
    fanRpm: {
      kind: 'number',
      label: 'Fan speed',
      min: 400,
      max: 1500,
      step: 10,
      unit: 'rpm',
    },
    groundSpeedKph: {
      kind: 'number',
      label: 'Ground speed',
      min: 2,
      max: 12,
      step: 0.5,
      unit: 'km/h',
    },
    rotorSpeedRpm: {
      kind: 'number',
      label: 'Rotor speed',
      min: 0,
      step: 10,
      unit: 'rpm',
    },
    sieveOpeningMm: {
      kind: 'number',
      label: 'Sieve opening',
      min: 0,
      step: 1,
      unit: 'mm',
    },
    frostOverride: {
      kind: 'boolean',
      label: 'Harvest despite forecast frost',
    },
    trafficOverride: {
      kind: 'boolean',
      label: 'Work the field despite wet ground',
      hint: 'Accepts extra mud wear and fuel.',
    },
  },
  plant_transplants: {
    batchId: { label: 'Nursery batch' },
    frostOverride: {
      kind: 'boolean',
      label: 'Plant despite forecast frost',
    },
  },
  start_work_order: {
    depthCm: {
      label: 'Working depth',
      min: 1,
      max: 20,
      step: 1,
      unit: 'cm',
      hint: 'Centimetres, not inches - the plant form takes planter depth in inches.',
      blankBehavior: 'the machine default depth',
    },
    deepDepthCm: {
      label: 'Deep-rip depth',
      min: 5,
      max: 60,
      step: 1,
      unit: 'cm',
      hint: 'Deep ripping only: the engine bounds working depth at 5-60 cm.',
    },
    shankSpacingCm: {
      label: 'Shank spacing',
      min: 15,
      max: 120,
      step: 1,
      unit: 'cm',
      hint: 'Deep ripping only: the engine bounds shank spacing at 15-120 cm.',
    },
    passes: {
      label: 'Passes',
      min: 1,
      step: 1,
      integer: true,
      hint: 'How many passes the crew runs over the field.',
    },
  },
  establish_perennial_block: {
    cropId: {
      label: 'Perennial crop',
      hint: 'Apple, grape, peach, cherry or first-year strawberry.',
    },
    trainingSystem: {
      options: FIELD_OPTIONS['trainingSystem'] ?? [],
      hint: 'Open center is the baseline. Vertical shoot adds 8% yield at 5% cost, pergola 15% yield at 18% cost, and spur pruning trades 4% yield for 8% lower cost.',
    },
  },
  release_beneficials: {
    beneficialId: {
      label: 'Beneficial',
      hint: 'Pick the beneficial from the field-supplies catalogue.',
    },
  },
  install_wildlife_control: {
    control_id: { label: 'Control' },
    controlId: { label: 'Control' },
    advisoryOnly: {
      kind: 'boolean',
      label: 'Record the decision without enforcement',
      hint: 'For research only; skips the economic payback refusal.',
    },
  },
  lease_pasture: {
    acres: { min: 0, unit: 'acres' },
    animal_unit_months: {
      min: 0,
      label: 'Animal-unit months',
      hint: 'Acres price a per-acre lease and AUM price a grazing lease. A field-bound lease caps the acres at the field size.',
    },
    rateCentsPerAcre: { min: 0, unit: 'cents/ac' },
    rate_cents_per_acre: { min: 0, unit: 'cents/ac' },
    rateCentsPerAum: { min: 0, unit: 'cents/AUM' },
    rate_cents_per_aum: { min: 0, unit: 'cents/AUM' },
  },
  enroll_crp: {
    parcelId: {
      label: 'Parcel',
      hint: 'Only a program-eligible parcel can enroll.',
    },
    leaseId: {
      label: 'Lease',
      hint: 'Required when the parcel is leased; an owned parcel needs no lease.',
    },
  },
  buy_land: {
    parcelId: { label: 'Parcel' },
    financed: {
      kind: 'boolean',
      label: 'Finance the purchase',
      hint: 'Record a land mortgage against the parcel; pair it with the down payment.',
    },
    amountCents: {
      kind: 'number',
      min: 0,
      step: 1,
      integer: true,
      unit: 'cents',
      label: 'Down payment',
      hint: 'The cash down payment when financed is true.',
    },
  },
  respond_to_complaint: {
    complaintId: {
      label: 'Complaint',
      hint: 'Pick the open complaint from the neighbours desk; the kind and neighbour come from it.',
    },
  },
  buy_livestock: {
    species: { label: 'Species' },
    head: {
      min: 1,
      step: 1,
      integer: true,
      defaultValue: 1,
      hint: 'Whole animals only. Housing capacity caps the sale.',
    },
    housing: {
      options: [
        { value: 'confined', label: 'Confined (default)' },
        { value: 'range', label: 'Range' },
      ],
      hint: 'Range grazing can earn a welfare premium; confinement raises crowding risk.',
    },
  },
  create_housing: {
    kind: { options: FIELD_OPTIONS['housingKind'] ?? [] },
    capacityHead: { kind: 'number', min: 1, step: 1, integer: true },
    condition: { kind: 'number', min: 0, max: 100, step: 1, unit: '%' },
    areaAcres: { kind: 'number', min: 0, unit: 'acres' },
    beddingKind: {
      label: 'Bedding',
      hint: 'e.g. straw, sawdust, sand; leave blank for the housing default.',
    },
    ventilation: {
      label: 'Ventilation',
      options: [
        { value: 'natural', label: 'Natural' },
        { value: 'tunnel', label: 'Tunnel' },
        { value: 'fans', label: 'Fans' },
      ],
      allowCustom: true,
      hint: 'Leave blank for the housing default.',
    },
  },
  buy_machine: {
    equipmentId: { label: 'Equipment' },
    used: { kind: 'boolean', label: 'Buy used', defaultValue: false },
    options: {
      label: 'Factory options',
      hint: 'Each fitted option adds to the purchase price.',
      options: [
        { value: 'no_till_coulter', label: 'No-till coulter' },
        { value: 'precision_seed_meter', label: 'Precision seed meter' },
        { value: 'lime_spreader_kit', label: 'Lime spreader kit' },
        { value: 'wheel_ballast_package', label: 'Wheel ballast package' },
        { value: 'guidance_rtk_kit', label: 'RTK guidance kit' },
        { value: 'calibration_kit', label: 'Calibration kit' },
      ],
    },
    financed: { kind: 'boolean', label: 'Finance the purchase' },
  },
  hire_worker: {
    role: {
      options: FIELD_OPTIONS['hireRole'] ?? [],
      defaultValue: 'operator',
    },
    skill: {
      kind: 'number',
      min: 0.3,
      max: 2,
      step: 0.1,
      hint: '0.3 to 2.0; the market band caps it.',
    },
    index: {
      kind: 'number',
      min: 0,
      step: 1,
      integer: true,
      label: 'Candidate slot',
    },
    hourlyWageCents: {
      kind: 'number',
      min: 0,
      unit: 'cents/hour',
      hint: 'The engine posts the going band; out-of-band wages are refused or penalized.',
    },
    seasonPhase: {
      options: FIELD_OPTIONS['seasonPhase'] ?? [],
      allowCustom: true,
      hint: 'Leave blank for the current season phase.',
    },
  },
  manage_workforce: {
    action: { options: FIELD_OPTIONS['workforceAction'] ?? [] },
    limitCents: { kind: 'number', min: 0, unit: 'cents' },
    intervalDays: { kind: 'number', min: 1, step: 1, integer: true },
    task: { label: 'Duty task' },
    specialty: { options: FIELD_OPTIONS['workerSpecialty'] ?? [] },
    certification: { options: FIELD_OPTIONS['certificationExam'] ?? [] },
    dutyId: { label: 'Duty' },
    assignees: {
      kind: 'multiselect',
      label: 'Assignees',
      hint: 'Pick the hands who share this duty.',
    },
  },
  train_worker: {
    workerId: { label: 'Worker' },
  },
  sell_product: {
    product: { label: 'Product' },
    quantity: { kind: 'number', min: 1, step: 1, integer: true },
    lotId: { label: 'Lot' },
  },
  assign_task: {
    hours: { kind: 'number', min: 0, step: 0.5 },
    task: { options: FIELD_OPTIONS['careTask'] ?? [], allowCustom: true },
    kind: { options: FIELD_OPTIONS['careTask'] ?? [], allowCustom: true },
    targetId: {
      label: 'Target',
      allowCustom: true,
      hint: 'Field, herd, machine or worker the task works on. Pick one or type an id.',
    },
  },
  hire_contractor: {
    service: { label: 'Service' },
    bookOnly: { kind: 'boolean', label: 'Book only (do not start)' },
  },
  sell_spot: {
    crop: { label: 'Crop' },
    quantity: { min: 0, step: 1 },
    lotId: { label: 'Lot' },
    signalRef: { label: 'Advice signal' },
  },
  schedule_delivery: {
    lotId: { label: 'Lot' },
    dest: { label: 'Destination' },
    quantity: { min: 1, step: 1 },
    deliveryDay: { min: 1, max: 365, step: 1, integer: true },
  },
  haul_load: {
    fieldId: {
      label: 'Field',
      hint: 'The field the load is hauled from; the haul handler reads it first.',
    },
    lotId: { label: 'Lot' },
    machineId: { label: 'Machine' },
    dest: { label: 'Destination' },
    quantity: {
      min: 0,
      hint: 'Ignored when a lot is chosen: the whole lot quantity is hauled.',
    },
  },
  settle_elevator: {
    ticketId: { label: 'Ticket' },
  },
  store_grain: {
    lotId: { label: 'Lot' },
    structureId: { label: 'Storage structure' },
  },
  sell_machine: {
    machineId: { label: 'Machine' },
  },
  manage_markets: {
    action: { options: FIELD_OPTIONS['marketAction'] ?? [] },
    weightKg: { min: 0, unit: 'kg' },
    crop: { label: 'Crop' },
  },
  build_processing_line: {
    kind: { label: 'Line' },
  },
  collect_waste: {
    collected: {
      kind: 'boolean',
      label: 'Waste was collected',
      defaultValue: true,
    },
  },
  manage_storage: {
    action: { options: FIELD_OPTIONS['storageAction'] ?? [] },
    structureId: { label: 'Structure' },
    lotId: { label: 'Lot' },
    targetMoisturePct: {
      kind: 'number',
      label: 'Target moisture',
      min: 8,
      max: 25,
      step: 0.5,
      unit: '%',
      blankBehavior: 'the engine default for the crop',
      hint: 'Check the crop band before drying; too dry costs weight.',
    },
    airflowHours: {
      kind: 'number',
      label: 'Fan hours',
      min: 0,
      step: 0.5,
      unit: 'h',
      hint: 'Hours of bin-fan operation; the engine prices fan power.',
    },
    temperatureC: {
      kind: 'number',
      label: 'Holding temperature',
      unit: '°C',
      hint: 'Target holding temperature for a flower or produce lot.',
    },
  },
  submit_forecast: {
    variable: { options: FIELD_OPTIONS['forecastVariable'] ?? [] },
    subjectId: {
      label: 'Crop (for a price forecast)',
      allowCustom: true,
    },
    targetDay: { kind: 'number', min: 1, max: 365, step: 1, integer: true },
    value: { kind: 'number', label: 'Forecast value' },
    p10: { kind: 'number', label: 'Low bound (p10)' },
    p90: { kind: 'number', label: 'High bound (p90)' },
  },
  get_advice: {
    topic: { options: FIELD_OPTIONS['adviceTopic'] ?? [] },
    source: {
      label: 'Source',
      hint: 'Pick a paid advisor, or leave blank for free farm guidance.',
      allowEmpty: true,
    },
    signalRef: { label: 'Delivered signal' },
    adviceReadId: { label: 'Retained read', allowEmpty: true },
    read_id: { label: 'Retained read', allowEmpty: true },
  },
  buy_futures: {
    crop: { label: 'Crop' },
    side: {
      options: [
        { value: 'long', label: 'Long (buy)' },
        { value: 'short', label: 'Short (sell)' },
      ],
    },
    quantity: { min: 1, step: 1, integer: true },
    deliveryDay: {
      min: 1,
      max: 365,
      step: 1,
      integer: true,
      blankBehavior: 'default - 90 days ahead',
      hint: 'The day the futures position expires. Leave blank for a contract 90 days out.',
    },
  },
  sell_direct: {
    lot_id: { label: 'Lot' },
    channel: { label: 'Direct channel' },
    quantity: { min: 0 },
  },
  place_limit_order: {
    productId: { label: 'Product' },
    quantity: { min: 1, step: 1 },
    priceCents: {
      min: 1,
      unit: 'cents',
      hint: 'Your price is a request; the engine quote settles the fill.',
    },
    expiresDay: {
      min: 1,
      max: 365,
      step: 1,
      integer: true,
      blankBehavior: 'today - the order expires at the next Night',
      hint: 'The day the order stops working. A day before today rolls to next year.',
    },
  },
  sample_lot: {
    lotId: { label: 'Lot' },
    contractId: { label: 'Contract' },
    programmeId: {
      label: 'Programme',
      hint: 'Optional specialty programme id the sample is for.',
    },
  },
  manage_herd_work: {
    sessionId: { label: 'Session' },
  },
  schedule_health_programme: {
    kind: { options: FIELD_OPTIONS['healthTaskKind'] ?? [] },
  },
  make_negotiation_offer: {
    sessionId: { label: 'Negotiation' },
    priceCents: {
      kind: 'number',
      min: 0,
      unit: 'cents',
      hint: 'Your offer is a request; the engine mark band decides acceptance.',
    },
    quantity: { kind: 'number', min: 0 },
    unit: {
      options: FIELD_OPTIONS['tradeUnit'] ?? [],
      allowCustom: true,
      hint: 'Unit the price is quoted in, matching the subject (bu, kg, head).',
    },
  },
  get_hire_market: {
    seasonPhase: {
      options: FIELD_OPTIONS['seasonPhase'] ?? [],
      allowCustom: true,
      hint: 'Leave blank for the current season phase.',
    },
  },
  schedule_sync_protocol: {
    protocolId: {
      options: [
        { value: 'ovsynch', label: 'Ovsynch' },
        { value: 'presynch', label: 'Presynch' },
        { value: 'cosynch', label: 'Cosynch' },
      ],
    },
  },
  manage_livestock: {
    timesPerDay: {
      kind: 'number',
      label: 'Milkings per day',
      min: 2,
      max: 3,
      step: 1,
      integer: true,
      defaultValue: 2,
      quickValues: [2, 3],
      hint: '2x is the default; 3x lifts milk yield about 15% and raises mastitis pressure.',
    },
    head: {
      kind: 'number',
      min: 1,
      step: 1,
      integer: true,
      hint: 'Whole animals only; the herd head count caps this.',
    },
    headCount: {
      kind: 'number',
      min: 1,
      step: 1,
      integer: true,
      hint: 'Whole animals only; the herd head count caps this.',
    },
    head_count: {
      kind: 'number',
      min: 1,
      step: 1,
      integer: true,
      hint: 'Whole animals only; the herd head count caps this.',
    },
    inventoryLotId: { label: 'Feed lot' },
    quantityKg: { kind: 'number', min: 0, unit: 'kg' },
    method: {
      options: [
        { value: 'jack', label: 'Jack (manual)' },
        { value: 'vet', label: 'Vet (priced)' },
        { value: 'section', label: 'Caesarean section (priced)' },
      ],
      hint: 'Vet and section cost more but resolve a difficult birth.',
    },
    housing: {
      options: [
        { value: 'confined', label: 'Confined (default)' },
        { value: 'range', label: 'Range' },
      ],
    },
  },
  repair_machine: {
    machineId: { label: 'Machine' },
    vendor: {
      options: [
        { value: 'dealer', label: 'Dealer shop' },
        { value: 'yard', label: 'Yard repair' },
      ],
    },
    conditionGain: {
      kind: 'number',
      min: 1,
      max: 100,
      step: 1,
      integer: true,
      defaultValue: 20,
      unit: 'points',
    },
    express: { kind: 'boolean', label: 'Express service (+50%)' },
  },
  manage_bees: {
    action: { options: FIELD_OPTIONS['beeAction'] ?? [] },
    colonyId: {
      label: 'Colony',
      hint: 'Pick the colony from the Apiary desk. Required when splitting or requeening; other actions may leave it blank to use the first colony.',
    },
    offerId: {
      label: 'Pollination offer',
      hint: 'The offer to accept or cancel, from the Apiary desk. Not used by other actions.',
    },
  },
  apply_certification: {
    certification: {
      options: [
        { value: 'organic', label: 'USDA Organic' },
        { value: 'organic_transitional', label: 'Transitional Organic' },
        { value: 'welfare_certified', label: 'Animal Welfare Certified' },
        { value: 'grass_fed', label: 'Grass-Fed' },
        { value: 'local_csa', label: 'Local / CSA' },
        { value: 'pollinator_friendly', label: 'Pollinator Friendly' },
      ],
      hint: 'Organic needs a three-year transition and pays the full premium; Transitional is a one-season claim at a lower premium with stricter records.',
    },
    acres: { kind: 'number', min: 0 },
    confirm: {
      kind: 'boolean',
      label: 'Confirm a multi-year transition',
      hint: 'Only needed for a program that cannot finish inside the 365-day run: the fee is still paid and no premium is collected.',
    },
  },
  record_chain_audit: {
    chainId: { label: 'Chain' },
    dutyId: { label: 'Duty' },
    status: { options: FIELD_OPTIONS['auditStatus'] ?? [] },
    evidenceTool: {
      label: 'Evidence tool',
      hint: 'Name of the tool that produced the evidence.',
    },
    note: { label: 'Note', hint: 'Optional short note stored with the audit.' },
  },
  deliver_to_coop: {
    lotId: { label: 'Lot' },
    quantity: { min: 1 },
  },
  send_to_processing: {
    herdId: { label: 'Herd' },
    species: { label: 'Species' },
    headCount: { kind: 'number', min: 1, step: 1, integer: true },
    pickupDay: { kind: 'number', min: 1, max: 365, step: 1, integer: true },
    transportHours: { kind: 'number', min: 0 },
    transportCondition: {
      label: 'Transport condition',
      hint: 'e.g. clean, closed, chilled; the engine validates the band.',
    },
  },
  settle_negotiated_sale: {
    sessionId: { label: 'Negotiation' },
    lotId: { label: 'Lot' },
    quantity: { min: 1 },
  },
  list_machine_auction: {
    machineId: { label: 'Machine' },
    reservePriceCents: {
      min: 0,
      unit: 'cents',
      hint: 'Reserve is in cents; the engine settles 3% commission and $150 transport on sale, and a reserve miss relists for $75. The seeded hammer estimate is the reference band.',
    },
  },
  sell_land: {
    parcelId: { label: 'Parcel' },
  },
  settle_ecosystem_credits: {
    field_id: { label: 'Field' },
    recordId: { label: 'Ecosystem credit record' },
  },
  sell_forage: {
    product: { label: 'Forage product' },
    quantity: { min: 1 },
    cropId: { label: 'Crop' },
    lotId: { label: 'Lot' },
  },
  settle_florist_demand: {
    cropId: { label: 'Flower crop' },
    quantity: { kind: 'number', min: 1, step: 1, integer: true },
  },
  offer_agritourism: {
    offeringId: { label: 'Offering' },
    heads: {
      min: 1,
      max: 80,
      step: 1,
      integer: true,
      hint: 'Up to 20 guests needs no extra cover; larger events need a non-crop liability policy. The offering and the day’s booked heads cap it lower.',
    },
  },
  enroll_land_enterprise: {
    kind: {
      options: [
        { value: 'conservation_easement', label: 'Conservation easement' },
        { value: 'hunting_lease', label: 'Hunting lease' },
      ],
    },
    fieldId: { label: 'Field' },
    acres: { kind: 'number', min: 1 },
  },
  claim_non_crop_loss: {
    policyId: {
      label: 'Insured asset',
      hint: 'A machine, equipment or structure id - not a crop policy.',
    },
    eventId: { label: 'Event' },
    lossCents: { min: 0, unit: 'cents' },
    lossDay: {
      min: 1,
      max: 365,
      step: 1,
      integer: true,
      hint: 'The engine echoes the recorded loss day.',
    },
    reportedDay: {
      min: 1,
      max: 365,
      step: 1,
      integer: true,
      hint: 'The engine echoes the recorded report day.',
    },
  },
  claim_prevented_planting: {
    policyId: { label: 'Policy' },
    eventId: { label: 'Event' },
    acres: { min: 1, unit: 'acres' },
  },
  pledge_collateral: {
    collateral_id: { label: 'Collateral' },
    loan_id: { label: 'Loan' },
  },
  repay_operating_line: {
    amountCents: { kind: 'number', min: 1, unit: 'cents' },
  },
  set_tax_election: {
    assetClass: {
      options: [
        { value: 'machinery', label: 'Machinery' },
        { value: 'grain_bin', label: 'Grain bin' },
        {
          value: 'single_purpose_structure',
          label: 'Single-purpose structure',
        },
      ],
    },
    expensingLimitCents: { kind: 'number', min: 0, unit: 'cents' },
    assetCostCents: { kind: 'number', min: 0, unit: 'cents' },
  },
  settle_negotiated_lease: {
    leaseId: { label: 'Lease' },
    sessionId: { label: 'Negotiation' },
    managerId: { label: 'Manager' },
  },
  open_negotiation: {
    counterpartyKind: {
      options: [
        { value: 'buyer', label: 'Buyer' },
        { value: 'supplier', label: 'Supplier' },
        { value: 'landlord', label: 'Landlord' },
        { value: 'worker', label: 'Worker' },
      ],
    },
    subjectKind: {
      options: [
        { value: 'input', label: 'Input purchase' },
        { value: 'output', label: 'Output sale' },
        { value: 'lease', label: 'Lease' },
        { value: 'wage', label: 'Wage' },
      ],
    },
    subjectId: { allowCustom: true, label: 'Subject' },
    counterpartyId: { label: 'Counterparty' },
    profileId: { label: 'Negotiation profile' },
  },
  accept_custom_job: {
    completed: { kind: 'boolean', label: 'Job completed' },
    daysLate: { kind: 'number', min: 0, step: 1, integer: true },
  },
  record_ancillary_income: {
    daysLate: { kind: 'number', min: 0, step: 1, integer: true },
    completed: { kind: 'boolean', label: 'Work completed' },
  },
  quote_elevator_inspection: {
    lotId: { label: 'Lot' },
    quantityBu: { kind: 'number', min: 0, unit: 'bu' },
  },
  pay_payroll: {
    amountCents: { min: 0, unit: 'cents' },
  },
  buy_ppe: {
    ppeId: { label: 'Protective equipment' },
    quantity: { min: 1, step: 1, integer: true },
  },
  get_inventory: {
    limit: { kind: 'number', min: 1, max: 200, step: 1, integer: true },
  },
  get_futures_curve: {
    cropId: { label: 'Crop' },
    deliveryDays: {
      kind: 'list',
      label: 'Delivery days',
      placeholder: 'e.g. 30, 60, 90',
      hint: 'Comma-separated days ahead; blank reads the default horizons.',
    },
  },
  get_welfare_report: {
    herdId: { label: 'Herd' },
  },
  get_nav_breakdown: {
    section: {
      label: 'Section',
      hint: 'Optional bucket filter; leave blank for the whole NAV.',
    },
    limit: { kind: 'number', min: 1, max: 200, step: 1, integer: true },
  },
  get_elevator_matrix: {
    cropId: { label: 'Crop' },
    lotId: { label: 'Lot' },
    quantityBu: { kind: 'number', min: 0, unit: 'bu' },
  },
  get_lease_status: {
    leaseId: { label: 'Lease' },
  },
  file_acreage_report: {
    crop: { label: 'Crop' },
    filedAcres: { min: 0, unit: 'acres' },
    year: {
      min: 0,
      step: 1,
      integer: true,
      blankBehavior: 'the current crop year',
      hint: 'Only the current crop year can be filed; other years are refused.',
    },
  },
  refuel: {
    machineId: { label: 'Machine' },
    litres: {
      kind: 'number',
      min: 1,
      step: 1,
      integer: true,
      unit: 'L',
      quickValues: [10, 25, 50],
      hint: 'Capped to the machine’s free tank capacity (a 70 L loader tank cannot take the top quick value).',
    },
    source: { options: FIELD_OPTIONS['fuelSource'] ?? [] },
  },
  record_farm_plan: {
    plannedRevenueCents: {
      kind: 'number',
      min: 0,
      step: 1,
      integer: true,
      unit: 'cents',
      label: 'Planned revenue',
      hint: 'Your own assumption; the plan never reveals hidden yields or prices.',
    },
    plannedExpenseCents: {
      kind: 'number',
      min: 0,
      step: 1,
      integer: true,
      unit: 'cents',
      label: 'Planned expense',
    },
    capitalIntentCents: {
      kind: 'number',
      min: 0,
      step: 1,
      integer: true,
      unit: 'cents',
      label: 'Capital intent',
    },
    amend: {
      kind: 'boolean',
      label: 'Amend the current plan',
      hint: 'Re-baselines this year and links the new plan to the one it supersedes.',
    },
    note: { label: 'Note', placeholder: 'Why the plan changed' },
  },
  get_farm_plan_variance: {
    planId: {
      label: 'Plan',
      allowCustom: true,
      hint: 'Leave blank for the latest plan of the current year.',
    },
  },
  clear_honey_residue: {
    colonyId: { label: 'Colony' },
    verified: {
      kind: 'boolean',
      label: 'Re-sample verified',
      hint: 'The engine checks for a verified re-sample on the colony; the flag is echoed, not trusted.',
    },
  },
  unload_grain: {
    machineId: { label: 'Machine' },
    structureId: { label: 'Bin' },
    bushels: {
      kind: 'number',
      min: 1,
      step: 1,
      integer: true,
      hint: 'Optional: unload only this many bushels, splitting the boundary lot.',
    },
  },
  verify_field: {
    workOrderId: { label: 'Work order' },
    checkKind: {
      label: 'Check',
      options: [
        { value: 'dig_check', label: 'Dig check' },
        { value: 'coverage_check', label: 'Coverage check' },
        { value: 'loss_check', label: 'Loss check' },
        { value: 'stand_count', label: 'Stand count' },
        { value: 'spray_card', label: 'Spray card' },
        { value: 'feed_audit', label: 'Feed audit' },
        { value: 'bin_probe', label: 'Bin probe' },
        { value: 'calibration_check', label: 'Calibration check' },
      ],
    },
    zoneId: { label: 'Zone' },
  },
  manage_poultry: {
    eggs: {
      kind: 'number',
      min: 1,
      step: 1,
      integer: true,
      unit: 'eggs',
      hint: 'Whole eggs; the incubator capacity times the batch limit caps the set.',
    },
    batch_id: { label: 'Hatch batch' },
  },
};

export interface ActionLesson {
  readonly why: string;
  readonly watch: string;
}

/**
 * One short reason and one caution per chore, shown while the player fills the
 * form. Deliberately a sentence each: enough to teach, never a wall of text.
 */
const LESSONS: Readonly<Record<string, ActionLesson>> = {
  'order-input': {
    why: 'Inputs arrive the next morning, so order before the day you mean to use them.',
    watch:
      'Bulk tiers cut the unit price, and cash leaves before the goods arrive.',
  },
  plant: {
    why: 'Seed rate sets the stand; too thin wastes ground and too thick crowds the crop.',
    watch: 'Seed must already be in inventory, and the field needs a seedbed.',
  },
  till: {
    why: 'Tillage opens a seedbed and buries residue.',
    watch: 'Working wet soil damages structure; check trafficability first.',
  },
  fertilize: {
    why: 'The right nutrient at the right rate pays back in yield.',
    watch:
      'Over-applying can run off, and the stage decides how much the crop can use.',
  },
  spray: {
    why: 'A timely pass protects yield before damage is visible.',
    watch: 'Wind, the label and the harvest interval all gate a legal pass.',
  },
  scout: {
    why: 'A cheap walk finds pests and disease before they cost a harvest.',
    watch: 'Scouting only informs; follow up with the treatment it recommends.',
  },
  irrigate: {
    why: 'Water at the wrong depth either misses the roots or wastes fuel.',
    watch: 'Frozen or broken water infrastructure blocks the pass.',
  },
  harvest: {
    why: 'Bringing the crop in on time protects quality and value.',
    watch: 'Maturity, moisture and machine capacity all gate harvest.',
  },
  lime: {
    why: 'Lime corrects acidity slowly, so it pays over several seasons.',
    watch:
      'You need a lime-capable spreader, and pH above the band is wasted money.',
  },
  'buy-livestock': {
    why: 'Head count turns into products, but each animal eats and drinks every day.',
    watch: 'Housing headroom, starter feed and cash must all be ready.',
  },
  feed: {
    why: 'A fed herd keeps condition and production.',
    watch: 'Feed comes from inventory; order more if the reserve is short.',
  },
  water: {
    why: 'Clean, thawed water is the cheapest welfare win there is.',
    watch: 'Frozen or broken waterers block drinking before the herd shows it.',
  },
  treat: {
    why: 'Treatment stops a problem from spreading through the herd.',
    watch: 'Every treatment starts a withdrawal window that blocks sales.',
  },
  'sell-livestock': {
    why: 'Selling turns animals into cash and frees housing.',
    watch: 'Withdrawals, quarantine and standstills can block the sale.',
  },
  'hire-worker': {
    why: 'A hand multiplies what you can do in a round.',
    watch: 'New hires ramp up for 14 days and cost cash every hour.',
  },
  'adjust-choice': {
    why: 'A duty keeps routine care from being forgotten.',
    watch: 'Too many duties on one hand pushes them into fatigue.',
  },
  'repair-machine': {
    why: 'A repaired machine keeps working instead of breaking mid-pass.',
    watch: 'Repairs take calendar time; a yard repair needs a skilled hand.',
  },
  'buy-machine': {
    why: 'Machines widen what one round can do.',
    watch:
      'Each purchase carries upkeep, fuel and a lead time before it works.',
  },
  refuel: {
    why: 'Fuel keeps machines moving through the round.',
    watch: 'Running the tank dry grounds the machine mid-chore.',
  },
  'store-grain': {
    why: 'Stored grain can wait for a better price instead of selling at harvest.',
    watch: 'Wet or hot grain spoils; watch moisture and temperature.',
  },
  'sign-contract': {
    why: 'A contract locks a price you can plan around.',
    watch:
      'You owe the quantity you signed, even if the harvest comes up short.',
  },
  'lease-pasture': {
    why: 'Leased grazing lets the herd grow without buying land.',
    watch: 'Rent is owed whether or not the herd uses the grass.',
  },
  borrow: {
    why: 'Credit bridges a cash gap so the work can continue.',
    watch: 'Interest accrues, and the line must be paid back.',
  },
  repay: {
    why: 'Paying down the line frees borrowing room and stops interest.',
    watch: 'Keep enough cash for this round’s chores.',
  },
  'pay-payroll': {
    why: 'Paying wages on time keeps the crew and your standing healthy.',
    watch: 'Overdue wages compound fines every night.',
  },
  certification: {
    why: 'Certified production can earn a price premium.',
    watch:
      'Enrollment is gated on real acres and records, and audits are seeded.',
  },
};

/** Curated reason and caution for one chore, when one is written. */
export function lessonFor(actionId: string): ActionLesson | undefined {
  return LESSONS[actionId];
}

export type ArgIntent =
  | 'Who'
  | 'What'
  | 'Where'
  | 'When'
  | 'Money'
  | 'Rates'
  | 'Flags'
  | 'Other';

const WHO_WORDS = new Set([
  'worker',
  'operator',
  'manager',
  'assignee',
  'crew',
  'foreman',
  'hand',
]);
const WHERE_WORDS = new Set([
  'field',
  'herd',
  'housing',
  'paddock',
  'pond',
  'bin',
  'structure',
  'zone',
]);
const WHAT_WORDS = new Set([
  'product',
  'lot',
  'crop',
  'machine',
  'implementation',
  'equipment',
  'contract',
  'policy',
  'session',
  'position',
  'ticket',
  'offering',
  'programme',
  'chain',
  'duty',
  'certification',
  'beneficial',
  'chore',
  'control',
  'counterparty',
  'channel',
  'amendment',
  'auction',
  'parcel',
  'buyer',
  'lease',
  'loan',
  'ppe',
  'batch',
  'species',
  'offer',
  'event',
  'collateral',
]);

/**
 * The section an argument belongs to in the expert picker. Purely a reading of
 * the argument name, so the grouping never claims more than the id says.
 */
export function argIntent(key: string): ArgIntent {
  const leaf = (key.includes('.') ? key.slice(key.lastIndexOf('.') + 1) : key)
    .replace(/_/g, '')
    .toLowerCase();
  const words = new Set<string>();
  for (const word of [...WHO_WORDS, ...WHERE_WORDS, ...WHAT_WORDS]) {
    if (leaf.includes(word)) words.add(word);
  }
  for (const word of WHO_WORDS) if (words.has(word)) return 'Who';
  for (const word of WHERE_WORDS) if (words.has(word)) return 'Where';
  if (
    /(day|days|date|year|hour|hours|week|month|start|end|from|to)/.test(leaf)
  ) {
    return 'When';
  }
  if (
    /(cents|price|amount|wage|rent|reserve|cost|value|payment|budget)/.test(
      leaf,
    )
  ) {
    return 'Money';
  }
  if (
    /(rate|pct|percent|factor|fraction|mm|cm|kg|litre|liter|bu|bushel|acres|depth|population|speed|width|pressure|score|quantity|qty|head)/.test(
      leaf,
    )
  ) {
    return 'Rates';
  }
  if (
    /(enabled|planned|used|only|override|acknowledged|confirmed|safe|legal|contained|winter|frost|replant)/.test(
      leaf,
    )
  ) {
    return 'Flags';
  }
  for (const word of WHAT_WORDS) if (words.has(word)) return 'What';
  return 'Other';
}

const HINTS_BY_FAMILY: Readonly<
  Record<string, Readonly<Record<string, FieldHint>>>
> = Object.fromEntries(
  Object.entries(HINT_TABLE).map(([toolName, hints]) => [
    toolName,
    Object.fromEntries(
      Object.entries(hints).map(([key, hint]) => [argFamily(key), hint]),
    ),
  ]),
);

/**
 * Product categories each tool can legitimately consume. Keeps a spray form
 * from offering seed and a fertilizer form from offering diesel; an empty
 * filtered list falls back to every product so a form is never blank.
 */
export const PRODUCT_CATEGORIES_BY_TOOL: Readonly<
  Record<string, readonly string[]>
> = {
  spray_field: ['crop_protection'],
  fertilise_field: ['fertilizer', 'soil_amendment'],
  apply_soil_amendment: ['soil_amendment'],
  mix_tmr: ['feed'],
};

/** Curated field list for one guided action id. */
export function extraFieldsFor(actionId: string): ExtraFields {
  return EXTRA_FIELDS[actionId] ?? {};
}

/** Curated metadata for one tool argument, matched by alias family. */
export function fieldHintFor(
  toolName: string,
  key: string,
): FieldHint | undefined {
  const leaf = key.includes('.') ? key.slice(key.lastIndexOf('.') + 1) : key;
  return HINTS_BY_FAMILY[toolName]?.[argFamily(leaf)];
}
