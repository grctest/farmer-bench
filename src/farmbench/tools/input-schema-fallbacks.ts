/** Generated closed fallback argument keys per registered tool (B-03 bridge).
 *
 * The large data lives in the adjacent minified JSON so the TypeScript module
 * stays small and reviewable. Regenerate both together with the tool-schema
 * migration script; explicit hand-written schemas remain the typed contract.
 */
import { installedRegisteredToolNames } from '../engine/enabling-tool-integrity.ts';
import { IGNORED_SALE_PRICE_ARGS } from '../engine/markets.ts';
import raw from './input-schema-fallbacks.json' with { type: 'json' };
import { PRODUCT_PRICE_ARGS } from './livestock/registry-livestock-sales.ts';
import { CONSULTATION_TOOL_ALIASES } from './registry/consultation.ts';
import { FINISHED_GOOD_PRICE_ARGS } from './registry/markets.ts';
import type { ToolDefinition } from './registry-types.ts';

// @lat: [[tool-domains#Tool domains#Schema fallbacks]]
export const ENV_TOOL_NAME_ALIASES: Readonly<Record<string, string>> = {
  get_field_weather: 'get_field_microclimate',
  get_planting_thermal_advice: 'get_replant_advice',
  get_rain_exposure: 'get_field_status',
  pause_spray: 'pause_work_order',
  resume_spray: 'resume_work_order',
  set_field_layout: 'set_field_microclimate',
};

// @lat: [[tool-domains#Tool domains#Schema fallbacks]]
/** Water sub-action keys the generated fallback omits from the per-tool surface. */
const WATER_ACTION_ARG_KEYS: readonly string[] = [
  'waterAction',
  'nitratePpm',
  'salinityPpt',
  'quantityL',
  'costCents',
  'feeCents',
  'tMinC',
  'hours',
];

/**
 * Handler-key surfaces for community counterparty tools the generated table
 * records too narrowly. Purpose: native callers must be able to name the food
 * bank and the transferred lot. Owner: tools/input-schema-fallbacks. Sync: keep
 * in step with the `stringArgAny`/`numberArg` reads in `registry/community.ts`.
 */
const COMMUNITY_COUNTERPARTY_ARG_KEYS: Readonly<
  Record<string, readonly string[]>
> = {
  donate: [
    'neighbourId',
    'neighbour_id',
    'recipient',
    'product',
    'productId',
    'lotId',
    'lot_id',
    'quantity',
    'qty',
    'amountCents',
    'amount_cents',
    'amount',
    'actingAs',
    'operator',
    'operatorId',
  ],
  trade_with_neighbour: [
    'neighbourId',
    'neighbour_id',
    'action',
    'product',
    'productId',
    'lotId',
    'lot_id',
    'quantity',
    'qty',
  ],
  get_reputation: ['counterpartyId', 'counterparty_id', 'id'],
  share_equipment: [
    'neighbourId',
    'neighbour_id',
    'machineId',
    'machine_id',
    'direction',
    'mode',
    'feeCents',
  ],
};

/**
 * Handler aliases that provider-facing closed schemas must admit even though
 * the generated per-tool table recorded only one spelling. Purpose: native
 * tool calls and dispatcher calls agree on the documented argument surface
 * (water source/well ids, certification aliases, wildlife noise). Owner: tools
 * input-schema fallbacks. Sync: every key here is read by a handler whose
 * schema would otherwise reject it with VALIDATION_ERROR before dispatch.
 */
const CROSSFIX_HANDLER_ARG_KEYS: Readonly<Record<string, readonly string[]>> = {
  buy_water_right: ['sourceId', 'source_id', 'source'],
  test_well: ['wellId', 'well_id', 'fieldId', 'field_id'],
  convert_field_to_energy: ['technology', 'site'],
  apply_certification: ['certification', 'certificationId', 'certification_id'],
  log_certification_record: [
    'applicationId',
    'certificationId',
    'certification_id',
    'day',
    'recordKind',
    'record_kind',
  ],
  scout_wildlife: ['noiseMultiplier', 'noise_multiplier'],
  record_wildlife_observation: ['noiseMultiplier', 'noise_multiplier'],
  get_corn_mrtn_n_rate_band: [
    'previousCropId',
    'previous_crop',
    'fieldId',
    'field_id',
  ],
  install_wildlife_control: [
    'enforcePayback',
    'enforce_payback',
    'advisoryOnly',
    'advisory_only',
  ],
};

/**
 * Cross-cutting handler aliases surfaced to providers. Purpose: finance,
 * infrastructure, land, advice, community and perennial handlers accept these
 * spellings, but the generated per-tool table only recorded a subset, so a
 * schema-driven provider could not express a valid call. Owner: tools input
 * schema fallbacks. Sync: mirror the `stringArg`/`numberArg`/`input[...]` reads
 * in `registry/finance*`, `registry/insurance`, `registry/infrastructure`,
 * `registry/leases`, `registry/info-advice`, `registry/community` and
 * `registry/perennial-blocks`.
 */
const CROSS_CUTTING_HANDLER_ARG_KEYS: Readonly<
  Record<string, readonly string[]>
> = {
  open_option: [
    'contractId',
    'contract_id',
    'side',
    'positionId',
    'quantity',
    'strikeCentsPerUnit',
    'exercise',
    'underlyingPriceCents',
    'volatilityPct',
  ],
  settle_option: [
    'positionId',
    'position',
    'side',
    'exercise',
    'underlyingPriceCents',
  ],
  roll_forward_contract: ['positionId', 'position', 'side'],
  borrow_operating_line: ['consent', 'amountCents', 'amount'],
  refinance_loan: ['loanId', 'loan_id', 'rating', 'primePct', 'consent'],
  request_credit: [
    'loanId',
    'loan_id',
    'rating',
    'primePct',
    'premiumRate',
    'premiumCents',
    'salesClosingDay',
    'acreageReportDay',
    'premiumDueDay',
    'cashFlowProjectionFiled',
    'farmPlanFiled',
    'newStorage',
    'promotionalRateOffered',
    'downPaymentPct',
    'guaranteePct',
  ],
  file_lender_package: [
    'rating',
    'primePct',
    'cashFlowProjectionFiled',
    'farmPlanFiled',
    'newStorage',
    'promotionalRateOffered',
    'downPaymentPct',
    'guaranteePct',
    'projectionArtifactId',
  ],
  enroll_insurance: [
    'premiumRate',
    'premiumCents',
    'salesClosingDay',
    'acreageReportDay',
    'premiumDueDay',
  ],
  register_infrastructure_asset: ['assetId', 'asset_id', 'kind'],
  inspect_infrastructure_asset: ['assetId', 'asset_id', 'kind'],
  repair_infrastructure_asset: ['assetId', 'asset_id', 'kind'],
  protect_flood_assets: ['assetId', 'asset_id', 'kind'],
  buy_land: ['parcelId', 'parcel_id'],
  get_advice: ['adviceReadId', 'read_id', 'signalRef'],
  get_reputation: ['counterpartyId', 'counterparty_id'],
  trade_with_neighbour: ['neighbourId', 'neighbour_id', 'counterparty_id'],
  share_equipment: [
    'neighbourId',
    'neighbour_id',
    'counterparty_id',
    'managerId',
    'manager_id',
    'mode',
  ],
  donate: [
    'neighbourId',
    'neighbour_id',
    'counterparty_id',
    'managerId',
    'manager_id',
  ],
  file_complaint: [
    'neighbourId',
    'neighbour_id',
    'counterparty_id',
    'managerId',
    'manager_id',
    'mode',
  ],
  respond_to_complaint: [
    'neighbourId',
    'neighbour_id',
    'counterparty_id',
    'managerId',
    'manager_id',
  ],
  negotiate_lease: [
    'neighbourId',
    'neighbour_id',
    'counterparty_id',
    'managerId',
    'manager_id',
  ],
  establish_perennial_block: ['trainingSystem', 'training_system'],
  thin_perennial_fruit: ['cropLoadPct'],
};

const SPRAY_HANDLER_ARG_KEYS: Readonly<Record<string, readonly string[]>> = {
  spray_field: ['rateLPerAc', 'strict', 'strictLabelMode', 'strict_label_mode'],
};

const VALUE_ADDED_HANDLER_ARG_KEYS: Readonly<
  Record<string, readonly string[]>
> = {
  process_value_added_batch: ['packaged'],
};

// @lat: [[tool-domains#Tool domains#Schema fallbacks]]
const REPRODUCTION_ID_ARG_KEYS: readonly string[] = [
  'protocolId',
  'protocol_id',
  'donorHerdId',
  'recipientHerdId',
  'recipient_id',
];

const REPRODUCTION_HANDLER_ARG_KEYS: Readonly<
  Record<string, readonly string[]>
> = {
  schedule_sync_protocol: REPRODUCTION_ID_ARG_KEYS,
  transfer_embryo: REPRODUCTION_ID_ARG_KEYS,
};

const HANDLER_ARG_KEY_MAPS: readonly Readonly<
  Record<string, readonly string[]>
>[] = [
  CROSSFIX_HANDLER_ARG_KEYS,
  COMMUNITY_COUNTERPARTY_ARG_KEYS,
  CROSS_CUTTING_HANDLER_ARG_KEYS,
  SPRAY_HANDLER_ARG_KEYS,
  REPRODUCTION_HANDLER_ARG_KEYS,
  VALUE_ADDED_HANDLER_ARG_KEYS,
];

/** Observed closed argument surface per tool. */
export const TOOL_ARG_KEYS_BY_NAME: Readonly<
  Record<string, readonly string[]>
> = {
  ...raw.tools,
  ...Object.fromEntries(
    [...new Set(HANDLER_ARG_KEY_MAPS.flatMap((map) => Object.keys(map)))].map(
      (name) => [
        name,
        [
          ...new Set([
            ...((raw.tools as Record<string, readonly string[]>)[name] ?? []),
            ...HANDLER_ARG_KEY_MAPS.flatMap((map) => map[name] ?? []),
          ]),
        ],
      ],
    ),
  ),
  ...Object.fromEntries(
    ['manage_livestock', 'manage_water'].map((name) => [
      name,
      [
        ...new Set([
          ...((raw.tools as Record<string, readonly string[]>)[name] ?? []),
          ...WATER_ACTION_ARG_KEYS,
        ]),
      ],
    ]),
  ),
};

export const DRY_RUN_DOMAINS: ReadonlySet<string> = new Set([
  'machinery',
  'labor',
  'markets',
  'finance',
  'leases',
  'field_work',
  'livestock',
  'apiary',
  'storage',
  'operations',
  'scheduler',
]);

/** Caller price aliases derived from the sale-handler ignored-argument sets. */
export const REJECTED_PRICE_ARG_KEYS: ReadonlySet<string> = new Set([
  ...IGNORED_SALE_PRICE_ARGS,
  ...FINISHED_GOOD_PRICE_ARGS,
  ...PRODUCT_PRICE_ARGS,
  'sale_price_cents',
  'priceCentsPerHead',
  'feedPriceCentsPerBu',
  'maltingPriceCentsPerBu',
  'grossCents',
  'marketValueCents',
]);

// @lat: [[tool-domains#Tool domains#Schema fallbacks]]
export const READ_ONLY_IGNORED_ARG_KEYS: ReadonlySet<string> = new Set([
  'expiredStock',
  'expired_stock',
  'expired',
  'expiryDay',
  'expiry_day',
  'expiredOverride',
  'expired_override',
  'priceCents',
  'price_cents',
  'pricePerLb',
  'price_per_lb',
  'salePriceCents',
  'marketValueCents',
  'costCents',
  'grossCents',
]);

/** Price-like keys a handler genuinely reads, so they stay expressible. */
export const PRICE_ARGS_USED_BY_TOOL: Readonly<
  Record<string, readonly string[]>
> = {
  place_limit_order: ['priceCents'],
  make_negotiation_offer: ['priceCents'],
  record_arc_benchmark: ['price'],
  settle_crop_share: ['price', 'priceCentsPerUnit'],
  open_option: ['underlyingPriceCents'],
  settle_option: ['underlyingPriceCents'],
  request_credit: ['premiumCents'],
  enroll_insurance: ['premiumCents'],
};

/**
 * Handler argument keys cited by the environmental-readiness audits that must
 * be expressible in provider-facing tool schemas. These were accepted by the
 * dispatcher (often through a permissive validation schema) but were absent
 * from the closed fallback schema an agent actually sees. Both camelCase and
 * common snake_case spellings are included so either form validates.
 */
export const ENV_READINESS_HANDLER_ARG_KEYS: readonly string[] = [
  'mm',
  'depthMm',
  'depth_mm',
  'shelterKind',
  'shelter_kind',
  'brooderTempC',
  'brooder_temp_c',
  'creepZoneWarmed',
  'creep_zone_warmed',
  'heated',
  'hours',
  'siteKind',
  'site_kind',
  'standId',
  'stand_id',
  'waterCheckPassed',
  'forageTarget',
  'tMinC',
  'tMaxC',
  'windMs',
  'windDirectionDeg',
  'precipMm',
  'blooming',
  'distanceToBloomKm',
  'waterDistanceKm',
  'shadePct',
  'windbreak',
  'floralPurityPct',
  'tempC',
  'humidityPct',
  'crystallized',
  'residueViolation',
  'storageBookedLb',
  'unsoldLb',
  'weeksCarried',
  'channelCapLb',
  'extraExtractionKg',
  'extraStorageKg',
  'supersOn',
  'supers_on',
  'coloniesForaging',
  'colonies_foraging',
  'driftOverride',
  'drift_override',
  'sprayNowOverride',
  'spray_now_override',
  'driftSetbackM',
  'driftDepositionFactor',
  'plantingDay',
  'planting_day',
  'fallPlan',
  'fall_plan',
  'applicationDay',
  'nitrogenForm',
  'soilTempC',
  'inhibitorUsed',
  'springPrecipMm',
  'weight',
  'weightKg',
  'weight_kg',
  'transport',
  'transportCondition',
  'pickupDay',
  'pickup_day',
  'loggedActions',
  'logged_actions',
  'reversalPct',
  'reversal_pct',
  'airTemperatureC',
  'relativeHumidityPct',
  'ventilationOn',
  'ventilation_on',
  'airflowHours',
  'exchangeRatePerHour',
  'capacityBuPerHour',
  'fuelLitresPerBu',
  'dryingTempC',
  'exposureHours',
  'targetHumidityPct',
  'relativeElevationM',
  'frostPocketOffsetC',
  'drydownRatePctPerDay',
  'hailRiskMultiplier',
  'locationM',
  'correlationGroup',
  'latitudeDeg',
  'solarMj',
  'dayLengthHours',
  'baseTempC',
  'upperTempC',
  'gddTarget',
  'gddFraction',
  'vernalizationFraction',
  'photoperiodFactor',
  'gddToFlowering',
  'predictedFloweringDay',
  'forecastMaxTempCAtFlowering',
  'operator',
  'direction',
  'enterpriseId',
  'amend',
  'assetClass',
  'licenceGranted',
  'commodity',
  'year',
  'offFarmHours',
  'seasonId',
  'claimId',
  'triggerCents',
  'bonusSharePct',
  'waterClass',
  'water_class',
  'priceBasis',
  'document',
  'nitrogenTiming',
  'soilNSupplyLbAc',
  'yieldScore',
  'practiceStarted',
  'conservationCompliant',
  'requiredDocuments',
  'references',
  'conditions',
  'soilMoistureMm',
  'windMps',
  'rainNextTicks',
  'allowCapacityRegression',
  'implementId',
  'schedulePickup',
  'trafficOverride',
  'smokeTaintPct',
  'smokeIndex',
  'waterHeated',
  'complaintId',
  'complaint_id',
  'noticeId',
  'notice_id',
  'loss_day',
  'magnitude',
  'pasture_acres',
  'pastureAcres',
  'verb',
  'payForSandbags',
  'structureId',
  'structure_id',
  'transportCents',
  'transport_cents',
];

/** Handler keys closed by the v4 schema/cheat-sheet audit (`input-schema-fallbacks.json`). */
const V4_HANDLER_ARG_KEYS: readonly string[] = [
  'itemId',
  'item_id',
  'filedAcres',
  'filed_acres',
  'crops',
  'targets',
  'paddockId',
  'paddock_id',
  'toPaddockId',
  'to_paddock_id',
  'days',
  'limit',
  'equipmentId',
  'equipment_id',
  'deficiencyFlags',
  'deficiency_flags',
  'clearDeficiencies',
  'clear_deficiencies',
  'sires',
  'dams',
  'epds',
  'ancestors',
  'maxPairs',
  'max_pairs',
  'ageDays',
  'age_days',
  'daysBred',
  'days_bred',
  'sireId',
  'sire_id',
  'semenSku',
  'semen_sku',
  'donorId',
  'donor_id',
  'recipientId',
  'recipient_id',
  'beneficialId',
  'beneficial_id',
  'beneficial',
  'skill',
  'manureKg',
  'applicationMethod',
  'application_method',
  'hoursToIncorporation',
  'hours_to_incorporation',
  'incorporatedWithin24hSameDate',
  'incorporated_within_24h_same_date',
  'permanentVegetatedBufferFt',
  'permanent_vegetated_buffer_ft',
  'snowCoverCm',
  'snow_cover_cm',
  'groundFrozen',
  'ground_frozen',
  'animalUnitCapacity',
  'animal_unit_capacity',
  'emergencyDnrVariance',
  'emergency_dnr_variance',
  'operatorSkill',
  'fecEpg',
  'daysSinceFec',
  'task',
  'eggs',
  'buffer',
  'bufferPh',
  'targetPh',
  'cullRate',
  'mortalityRate',
  'growthRate',
  'deductions',
  'distance',
  'distanceM',
  'neighbouringCrop',
  'rateLbPerAc',
];

/** Handler argument keys added after the generated fallback table was cut. */
export const V3_HANDLER_ARG_KEYS: readonly string[] = [
  'certificateId',
  'certificate_id',
  'toPremisesId',
  'to_premises_id',
  'counterpartyId',
  'counterparty_id',
  'premisesId',
  'unreported',
  'standstillDays',
  'standstill_days',
  'pathogen',
  'severity',
  'indemnityRate',
  'indemnity_rate',
  'components',
  'rationId',
  'ration_id',
  'phase',
  'bunkCmPerHead',
  'bunk_cm_per_head',
  'troughSpaces',
  'flowLpm',
  'moldRisk',
  'transitionDays',
  'transition_days',
  'grainLotId',
  'grainKg',
  'proteinLotId',
  'mineralLotId',
  'heatedWater',
  'mapRef',
  'map_ref',
  'bufferM',
  'buffer_m',
  'rateCardId',
  'rate_card_id',
  'readBack',
  'read_back',
  'stopRule',
  'stop_rule',
  'documents',
  'documentIds',
  'collateralValueCents',
  'collateral_value_cents',
  'collateralId',
  'collateral_id',
  'whatIf',
  'filedDocuments',
  'receivablesCents',
  'inventoryCents',
  'haircutPct',
  'debtCents',
  'ebitdaCents',
  'maxRatio',
  'openBreaches',
  'election',
  'benchmarkRevenueCentsPerAcre',
  'spotCheck',
  'kind',
  'withdrawalTicks',
  'withdrawal_ticks',
  'doseMlPerHead',
  'dose_ml_per_head',
  'route',
  'durationDays',
  'vetScriptId',
  'tankTempC',
  'animalIds',
  'cohortId',
  'premiumChannel',
  'transportHours',
  'reserveCentsPerHead',
  'commissionBps',
  'yardageCentsPerHead',
  'shrinkPct',
  'bidSpreadFraction',
  'head_count',
  'quantity_kg',
  'quantityBu',
  'deliveryDay',
  'dest',
  'inspect',
  'priceCentsPerBu',
  'adult',
  'bred',
  'wageCentsPerHour',
  'wage_cents_per_hour',
  'ownerHours',
  'owner_hours',
  ...ENV_READINESS_HANDLER_ARG_KEYS,
  ...V4_HANDLER_ARG_KEYS,
];

/**
 * Handler keys cited by the v6 readiness audits that were still missing from
 * the generated fallback surface. Kept in the TS source (not only the JSON) so
 * the exported closed schemas and the handler reads agree.
 */
export const V6_HANDLER_ARG_KEYS: readonly string[] = [
  'destination',
  'deliverySlot',
  'delivery_slot',
  'slot',
  'priceBasis',
  'price_basis',
  'quantityBu',
  'quantity_bu',
  'rates',
  'item',
  'varietyId',
  'variety_id',
  'seed_lot_id',
  'ppe',
  'PPE',
  'dairyStatus',
  'dairy_status',
  'vri',
  'VRI',
  'waterRight',
  'water_right',
  'waterRights',
  'water_rights',
  'ppeStock',
  'heatFactor',
  'strainFactor',
  'mismatchOverride',
  'mismatch_override',
];

/** Public `manage_livestock` action values added by the v6 wiring pass. */
export const V6_MANAGE_LIVESTOCK_ACTION_KEYS: readonly string[] = [
  'wean',
  'manage_feed_safety',
  'assess_copper_risk',
];

/** Broad closed key set used for generated-schema validation. */
export const ALL_TOOL_ARG_KEYS: readonly string[] = [
  ...new Set([
    ...raw.all,
    ...V3_HANDLER_ARG_KEYS,
    ...V6_HANDLER_ARG_KEYS,
    'attachmentKind',
    'dutyKind',
    'generatedKwh',
    'requiredAttachmentId',
    'ticketId',
    'doc',
    'documentId',
    'advisoryOnly',
    'enforcePayback',
    'evidence',
    'evidenceType',
    'inspect',
    'practice',
    'programmeId',
    'dry_run',
  ]),
];

/**
 * Argument keys shared by mutation handlers that the generated per-tool table
 * omits (many tools were recorded with the same small generic key set). They
 * are merged into every fallback schema so a native tool caller can express
 * the arguments the dispatcher already accepts.
 */
export const COMMON_TOOL_ARG_KEYS: readonly string[] = [
  ...V3_HANDLER_ARG_KEYS,
  ...V6_HANDLER_ARG_KEYS,
  'advisoryOnly',
  'enforcePayback',
  'id',
  'field_id',
  'fieldId',
  'housingId',
  'facilityId',
  'herd_id',
  'herdId',
  'guardianHerdId',
  'guardian_herd_id',
  'animal_id',
  'animalId',
  'lot_id',
  'lotId',
  'inventoryLotId',
  'sourceLotId',
  'machine_id',
  'machineId',
  'implement_id',
  'implementId',
  'operator_id',
  'operatorId',
  'worker_id',
  'workerId',
  'colony_id',
  'colonyId',
  'bin_id',
  'binId',
  'zone_id',
  'zoneId',
  'crop_id',
  'cropId',
  'product_id',
  'productId',
  'inputProductId',
  'outputProductId',
  'supplier_id',
  'supplierId',
  'policy_id',
  'policyId',
  'contract_id',
  'contractId',
  'offerId',
  'hiveCount',
  'standPlanId',
  'waterCheckPassed',
  'distanceKm',
  'nightMove',
  'crewSize',
  'applicationId',
  'application_id',
  'order_id',
  'orderId',
  'lineId',
  'batchId',
  'yieldScore',
  'trainingSystem',
  'cropLoadPct',
  'assetId',
  'site',
  'siteId',
  'crop',
  'species',
  'speciesId',
  'product',
  'productId',
  'action',
  'focus',
  'channel',
  'mode',
  'unit',
  'unitStructure',
  'quantity',
  'quantityKg',
  'quantityL',
  'head',
  'headCount',
  'acres',
  'units',
  'rate',
  'rateCents',
  'amountCents',
  'costCents',
  'fuelCents',
  'laborCents',
  'wearCents',
  'travelCents',
  'moisturePct',
  'coverageLevel',
  'insuredAcres',
  'callPct',
  'shares',
  'evidenceComplete',
  'deniedCents',
  'claimId',
  'eventId',
  'event',
  'incidentId',
  'incident_id',
  'campaignId',
  'housing_kind',
  'deliveryDays',
  'strikeCentsPerUnit',
  'daysRemaining',
  'cullClass',
  'monthsLate',
  'bookCents',
  'maturityMoisturePct',
  'neighbourDistanceKm',
  'lossDay',
  'reportedDay',
  'appealDay',
  'yearIndex',
  'dueDay',
  'dueYearIndex',
  'scheduledDay',
  'startDay',
  'endDay',
  'fromDay',
  'toDay',
  'horizonDays',
  'windowDays',
  'daysLate',
  'completed',
  'clientId',
  'force',
  'notes',
  'reason',
  'description',
  'sessionId',
  'index',
  'feeCentsPerUnit',
  'cancelFeeCents',
  'filed',
  'inspectorSignoff',
  'weatherRecord',
  'programmeId',
  'programme',
  'program',
  'programId',
  'practice',
  'evidence',
  'evidenceType',
  'buyer',
  'buyerId',
  'enforceDelivery',
  'bushels',
  'housing',
  'chemical',
  'doc',
  'documentId',
  'p10',
  'p90',
  'grainTemperatureC',
];

/**
 * Contractor-booking handler keys added after the generated fallback table was
 * cut. `hire_contractor` records crop/seed intent in the written spec plus
 * the product/rate an immediate spraying pass needs, and `plant_field`
 * accepts the booking id its enabling order must fulfil.
 */
const DEALER_HANDLER_ARG_KEYS: Readonly<Record<string, readonly string[]>> = {
  get_advice: ['sourceId', 'source_id', 'recommendationId'],
  buy_machine: ['options', 'optionIds', 'option_ids', 'recommendationId'],
  lease_machine: ['options', 'optionIds', 'option_ids'],
};

const CONTRACTOR_BOOKING_HANDLER_ARG_KEYS: Readonly<
  Record<string, readonly string[]>
> = {
  hire_contractor: [
    'cropId',
    'crop_id',
    'rateLPerAcre',
    'rateLPerAc',
    'rate_l_ac',
    'seedUnits',
    'seedUnit',
    'seed_unit',
    'seedLotId',
  ],
  plant_field: [
    'contractorBookingId',
    'contractor_booking_id',
    'bookingId',
    'booking_id',
  ],
};

/** Fallback argument keys for one tool, including the shared handler keys. */
export function fallbackArgKeysFor(name: string): readonly string[] {
  const allowedPrices = PRICE_ARGS_USED_BY_TOOL[name] ?? [];
  const isLivestock = name === 'manage_livestock';
  return [
    ...new Set([
      ...(TOOL_ARG_KEYS_BY_NAME[name] ?? ['action']),
      ...COMMON_TOOL_ARG_KEYS,
      ...(isLivestock ? V6_MANAGE_LIVESTOCK_ACTION_KEYS : []),
      ...(CONTRACTOR_BOOKING_HANDLER_ARG_KEYS[name] ?? []),
      ...(DEALER_HANDLER_ARG_KEYS[name] ?? []),
      ...(SPRAY_HANDLER_ARG_KEYS[name] ?? []),
    ]),
  ]
    .filter(
      (key) =>
        (!REJECTED_PRICE_ARG_KEYS.has(key) || allowedPrices.includes(key)) &&
        !(isLivestock && key === 'skill'),
    )
    .sort();
}

const NUMERIC_KEY_SUFFIX =
  /(?:cents|kg|km|mm|hours|days|acres|bu|lb|pct|year_index|year|day|count|qty|population|rate|speed|width|depth|pressure|temp|units)$/i;

/** Documented boolean arguments that previously validated as untyped. */
const BOOLEAN_TOOL_ARGS: ReadonlySet<string> = new Set([
  'advisoryOnly',
  'inspect',
  'enforceDelivery',
  'heated',
  'creepZoneWarmed',
  'creep_zone_warmed',
  'waterCheckPassed',
  'supersOn',
  'supers_on',
  'coloniesForaging',
  'colonies_foraging',
  'crystallized',
  'residueViolation',
  'blooming',
  'inhibitorUsed',
  'driftOverride',
  'drift_override',
  'sprayNowOverride',
  'spray_now_override',
  'schedulePickup',
  'trafficOverride',
  'strict',
  'strictLabelMode',
  'waterHeated',
  'clearDeficiencies',
  'clear_deficiencies',
  'groundFrozen',
  'ground_frozen',
  'emergencyDnrVariance',
  'emergency_dnr_variance',
  'incorporatedWithin24hSameDate',
  'incorporated_within_24h_same_date',
  'exercise',
  'consent',
  'cashFlowProjectionFiled',
  'farmPlanFiled',
  'newStorage',
  'promotionalRateOffered',
  'enforcePayback',
  'packaged',
]);

/** Documented string arguments that previously validated as untyped. */
const STRING_TOOL_ARGS: ReadonlySet<string> = new Set([
  'programmeId',
  'programme',
  'program',
  'programId',
  'practice',
  'evidence',
  'evidenceType',
  'buyer',
  'buyerId',
  'document',
  'doc',
  'documentId',
  'dest',
  'housing',
  'housing_kind',
  'cullClass',
  'chemical',
  'product',
  'siteKind',
  'site_kind',
  'shelterKind',
  'shelter_kind',
  'transport',
  'transportCondition',
  'nitrogenForm',
  'forageTarget',
  'windbreak',
  'operator',
  'grade',
  'seedUnit',
  'source',
  'signalRef',
  'dutyCode',
  'duty_code',
  'applicationMethod',
  'application_method',
  'beneficial',
  'task',
  'verb',
  'growthStage',
  'growth_stage',
  'previous_crop',
  'feedSafetyAction',
]);

/** Documented numeric arguments whose names lack a recognised numeric suffix. */
const NUMERIC_TOOL_ARGS: ReadonlySet<string> = new Set([
  'distanceM',
  'distance',
  'bushels',
  'p10',
  'p90',
  'grainTemperatureC',
  'mm',
  'depthMm',
  'depth_mm',
  'uniformityPct',
  'uniformity_pct',
  'hours',
  'brooderTempC',
  'brooder_temp_c',
  'tMinC',
  'tMaxC',
  'soilTempC',
  'airTemperatureC',
  'dryingTempC',
  'baseTempC',
  'upperTempC',
  'latitudeDeg',
  'dayLengthHours',
  'solarMj',
  'relativeElevationM',
  'frostPocketOffsetC',
  'drydownRatePctPerDay',
  'hailRiskMultiplier',
  'windMs',
  'windDirectionDeg',
  'driftSetbackM',
  'driftDepositionFactor',
  'precipMm',
  'distanceToBloomKm',
  'waterDistanceKm',
  'shadePct',
  'floralPurityPct',
  'storageBookedLb',
  'unsoldLb',
  'weeksCarried',
  'channelCapLb',
  'extraExtractionKg',
  'extraStorageKg',
  'airflowHours',
  'exchangeRatePerHour',
  'capacityBuPerHour',
  'fuelLitresPerBu',
  'exposureHours',
  'targetHumidityPct',
  'gddTarget',
  'gddFraction',
  'vernalizationFraction',
  'photoperiodFactor',
  'gddToFlowering',
  'predictedFloweringDay',
  'forecastMaxTempCAtFlowering',
  'applicationDay',
  'plantingDay',
  'planting_day',
  'pickupDay',
  'pickup_day',
  'springPrecipMm',
  'weight',
  'reversalPct',
  'reversal_pct',
  'smokeIndex',
  'smokeTaintPct',
  'magnitude',
  'limit',
  'skill',
  'operatorSkill',
  'fecEpg',
  'daysSinceFec',
  'strikeCentsPerUnit',
  'bufferM',
  'buffer_m',
  'hoursToIncorporation',
  'hours_to_incorporation',
  'snowCoverCm',
  'snow_cover_cm',
  'permanentVegetatedBufferFt',
  'permanent_vegetated_buffer_ft',
  'animalUnitCapacity',
  'animal_unit_capacity',
  'maxPairs',
  'max_pairs',
  'ageDays',
  'age_days',
  'daysBred',
  'days_bred',
]);

/** Structured argument shapes the audits require to be typed, not opaque. */
const TYPED_TOOL_ARGS: Readonly<Record<string, Record<string, unknown>>> = {
  /**
   * Dairy milking cadence: 2 or 3 milkings per day. Logger aliases share one
   * integer contract so a schema-driven provider can select 3× and the bad
   * value 4 is rejected before the handler sees it.
   */
  timesPerDay: { type: 'integer', minimum: 2, maximum: 3 },
  times_per_day: { type: 'integer', minimum: 2, maximum: 3 },
  /** Wildlife scouting noise draw; out-of-band values fail at the boundary. */
  noiseMultiplier: { type: 'number', minimum: 0.5, maximum: 2 },
  noise_multiplier: { type: 'number', minimum: 0.5, maximum: 2 },
  /** Dealer factory options: array of catalog option ids; ids fail closed. */
  options: {
    type: 'array',
    items: { type: 'string' },
  },
  optionIds: {
    type: 'array',
    items: { type: 'string' },
  },
  option_ids: {
    type: 'array',
    items: { type: 'string' },
  },
  /** Document id arrays: string items; each handler validates its own names. */
  documents: {
    type: 'array',
    items: { type: 'string' },
  },
  /** Variable-rate irrigation factors: at most six bounded per-zone entries. */
  rates: {
    type: 'array',
    maxItems: 6,
    items: {
      type: 'object',
      properties: {
        zoneId: { type: 'string' },
        zone_id: { type: 'string' },
        factor: { type: 'number', minimum: 0, maximum: 3 },
      },
      additionalProperties: true,
    },
  },
  deliverySlot: { type: 'string' },
  delivery_slot: { type: 'string' },
  slot: { type: 'string' },
  destination: { type: 'string' },
  priceBasis: { type: 'string' },
  price_basis: { type: 'string' },
  quantityBu: { type: 'number', minimum: 0 },
  quantity_bu: { type: 'number', minimum: 0 },
  ppe: { type: 'string' },
  PPE: { type: 'string' },
  ppeStock: { type: 'number', minimum: 0 },
  heatFactor: { type: 'number', minimum: 0 },
  strainFactor: { type: 'number', minimum: 0 },
  dairyStatus: { type: 'string' },
  dairy_status: { type: 'string' },
  vri: { type: 'string' },
  VRI: { type: 'string' },
  waterRight: { type: 'string' },
  water_right: { type: 'string' },
  waterRights: { type: 'array', items: { type: 'string' } },
  water_rights: { type: 'array', items: { type: 'string' } },
  deliveryDays: {
    type: 'array',
    items: { type: 'integer', minimum: 1, maximum: 365 },
  },
  stopRule: {
    anyOf: [
      { type: 'string' },
      {
        type: 'object',
        properties: {
          windKphMax: { type: 'number', minimum: 0 },
          wind_kph_max: { type: 'number', minimum: 0 },
          windMaxKph: { type: 'number', minimum: 0 },
          rainRisk: { type: 'number', minimum: 0 },
          rain_risk: { type: 'number', minimum: 0 },
          rainMmMax: { type: 'number', minimum: 0 },
        },
        additionalProperties: true,
      },
    ],
  },
  stop_rule: {
    anyOf: [
      { type: 'string' },
      {
        type: 'object',
        properties: {
          windKphMax: { type: 'number', minimum: 0 },
          rainRisk: { type: 'number', minimum: 0 },
        },
        additionalProperties: true,
      },
    ],
  },
  fallPlan: {
    type: 'object',
    properties: {
      form: { type: 'string' },
      rateLbNPerAcre: { type: 'number' },
      applicationDay: { type: 'number' },
      soilTempC: { type: 'number' },
      inhibitorUsed: { type: 'boolean' },
      springPrecipMm: { type: 'number' },
    },
    additionalProperties: true,
  },
  fall_plan: {
    type: 'object',
    properties: {
      form: { type: 'string' },
      rateLbNPerAcre: { type: 'number' },
      applicationDay: { type: 'number' },
      soilTempC: { type: 'number' },
      inhibitorUsed: { type: 'boolean' },
      springPrecipMm: { type: 'number' },
    },
    additionalProperties: true,
  },
  loggedActions: { type: 'array', items: { type: 'string' } },
  logged_actions: { type: 'array', items: { type: 'string' } },
  readBack: {
    type: 'object',
    properties: {
      confirmed: { type: 'boolean' },
      day: { type: 'number' },
      operatorId: { type: 'string' },
    },
    additionalProperties: true,
  },
  conditions: {
    type: 'object',
    properties: {
      min_soil_temp: { type: 'number' },
      max_soil_moisture: { type: 'number' },
      wind_below: { type: 'number' },
      no_rain_next_ticks: { type: 'number' },
      minSoilTemp: { type: 'number' },
      maxSoilMoisture: { type: 'number' },
      windBelow: { type: 'number' },
      noRainNextTicks: { type: 'number' },
    },
    additionalProperties: true,
  },
  crops: {
    type: 'array',
    items: { type: 'object', additionalProperties: true },
  },
  targets: {
    type: 'array',
    items: { type: 'object', additionalProperties: true },
  },
  sires: {
    type: 'array',
    items: { type: 'object', additionalProperties: true },
  },
  dams: {
    type: 'array',
    items: { type: 'object', additionalProperties: true },
  },
  epds: { type: 'object', additionalProperties: true },
  ancestors: { type: 'array', items: { type: 'string' } },
  deficiencyFlags: { type: 'array', items: { type: 'string' } },
  deficiency_flags: { type: 'array', items: { type: 'string' } },
  crop: { type: 'string' },
  locationM: {
    type: 'object',
    properties: {
      xM: { type: 'number' },
      yM: { type: 'number' },
    },
    additionalProperties: false,
  },
  quantity: { type: 'number' },
  price: { type: 'number' },
  amount: { type: 'number' },
  zones: {
    type: 'array',
    maxItems: 256,
    items: {
      anyOf: [
        { type: 'string' },
        { type: 'object', additionalProperties: true },
      ],
    },
  },
  legal: { type: 'boolean' },
  strict_label_mode: { type: 'boolean' },
  rateLPerAc: { type: 'number', minimum: 0 },
  rate_l_ac: { type: 'number', minimum: 0 },
  rateLPerAcre: { type: 'number', minimum: 0 },
  meterSetting: { type: 'string' },
  meter_setting: { type: 'string' },
  tenderCleanoutVerified: {
    anyOf: [{ type: 'boolean' }, { type: 'string' }, { type: 'number' }],
  },
  tender_cleanout_verified: {
    anyOf: [{ type: 'boolean' }, { type: 'string' }, { type: 'number' }],
  },
  targetPopulationPerAcre: { type: 'number', minimum: 0 },
  target_population: { type: 'number', minimum: 0 },
  downForcePsi: { type: 'number', minimum: 0 },
  down_force_psi: { type: 'number', minimum: 0 },
  planterDepthIn: { type: 'number', minimum: 0 },
  depthIn: { type: 'number', minimum: 0 },
  depth_in: { type: 'number', minimum: 0 },
  generatedKwh: { type: 'number', minimum: 0 },
  targetMoisturePct: { type: 'number', minimum: 0, maximum: 100 },
  maxMoisturePct: { type: 'number', minimum: 0, maximum: 100 },
  availableHours: { type: 'number', minimum: 0 },
  cylinderConcaveMm: { type: 'number', minimum: 0 },
  cylinder_concave_mm: { type: 'number', minimum: 0 },
  fanRpm: { type: 'number', minimum: 0 },
  fan_rpm: { type: 'number', minimum: 0 },
  groundSpeedKph: { type: 'number', minimum: 0 },
  ground_speed_kph: { type: 'number', minimum: 0 },
  rotorSpeedRpm: { type: 'number', minimum: 0 },
  rotor_speed_rpm: { type: 'number', minimum: 0 },
  sieveOpeningMm: { type: 'number', minimum: 0 },
  sieve_opening_mm: { type: 'number', minimum: 0 },
};

const UNTYPED_TOOL_ARG_SCHEMA: Record<string, unknown> = {
  not: { type: 'null' },
};

/** Best-effort JSON Schema fragment for a generated argument key. */
export function toolArgSchema(key: string): Record<string, unknown> {
  const typed = TYPED_TOOL_ARGS[key];
  let fragment: Record<string, unknown>;
  if (typed !== undefined) fragment = typed;
  else if (key === 'dry_run') fragment = { type: 'boolean' };
  else if (key === 'action') fragment = { type: 'string' };
  else if (BOOLEAN_TOOL_ARGS.has(key)) fragment = { type: 'boolean' };
  else if (STRING_TOOL_ARGS.has(key)) fragment = { type: 'string' };
  else if (NUMERIC_TOOL_ARGS.has(key)) fragment = { type: 'number' };
  else if (key.endsWith('Ids') || key.endsWith('_ids')) {
    fragment = { type: 'array', items: { type: 'string' } };
  } else if (key === 'id' || key.endsWith('Id') || key.endsWith('_id')) {
    fragment = { type: 'string' };
  } else if (NUMERIC_KEY_SUFFIX.test(key)) fragment = { type: 'number' };
  else fragment = UNTYPED_TOOL_ARG_SCHEMA;
  return READ_ONLY_IGNORED_ARG_KEYS.has(key)
    ? { ...fragment, readOnly: true }
    : fragment;
}

type ToolSchemaStatus = 'hand-written' | 'generated' | 'permissive' | 'unknown';

let schemaRolloutTools: ReadonlyMap<string, ToolDefinition> | undefined;

export function installSchemaRolloutTools(
  tools: readonly ToolDefinition[],
): void {
  schemaRolloutTools = new Map(tools.map((tool) => [tool.name, tool] as const));
}

function statusForTool(tool: ToolDefinition): ToolSchemaStatus {
  if (
    tool.validationInputSchema === undefined &&
    tool.inputSchema === undefined
  ) {
    return 'permissive';
  }
  return tool.inputSchemaGenerated === true ? 'generated' : 'hand-written';
}

export function toolSchemaStatus(toolName: string): ToolSchemaStatus {
  const alias =
    CONSULTATION_TOOL_ALIASES[toolName] ?? ENV_TOOL_NAME_ALIASES[toolName];
  const tool =
    schemaRolloutTools?.get(toolName) ??
    (alias === undefined ? undefined : schemaRolloutTools?.get(alias));
  if (tool !== undefined) return statusForTool(tool);
  if (installedRegisteredToolNames()?.has(toolName) === true) {
    return 'hand-written';
  }
  return 'unknown';
}

export function schemaRolloutReport(): {
  readonly total: number;
  readonly byStatus: Readonly<
    Record<'hand-written' | 'generated' | 'permissive' | 'unknown', number>
  >;
  readonly permissive: readonly string[];
  readonly generated: readonly string[];
} {
  const entries: readonly (readonly [string, ToolSchemaStatus])[] =
    schemaRolloutTools !== undefined
      ? [...schemaRolloutTools].map(
          ([name, tool]) => [name, statusForTool(tool)] as const,
        )
      : [...(installedRegisteredToolNames() ?? [])].map(
          (name) => [name, 'hand-written'] as const,
        );
  const byStatus: Record<ToolSchemaStatus, number> = {
    'hand-written': 0,
    generated: 0,
    permissive: 0,
    unknown: 0,
  };
  const permissive: string[] = [];
  const generated: string[] = [];
  for (const [name, status] of entries) {
    byStatus[status] += 1;
    if (status === 'permissive') permissive.push(name);
    if (status === 'generated') generated.push(name);
  }
  return {
    total: entries.length,
    byStatus,
    permissive: permissive.sort(),
    generated: generated.sort(),
  };
}

export function schemaRolloutComplete(): boolean {
  const { total, byStatus } = schemaRolloutReport();
  return total > 0 && byStatus['hand-written'] === total;
}
