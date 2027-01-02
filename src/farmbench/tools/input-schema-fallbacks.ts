/** Generated closed fallback argument keys per registered tool (B-03 bridge).
 *
 * The large data lives in the adjacent minified JSON so the TypeScript module
 * stays small and reviewable. Regenerate both together with the tool-schema
 * migration script; explicit hand-written schemas remain the typed contract.
 */
import { IGNORED_SALE_PRICE_ARGS } from '../engine/markets.ts';
import { FINISHED_GOOD_PRICE_ARGS } from './finished-good-price-args.ts';
import raw from './input-schema-fallbacks.json' with { type: 'json' };
import { PRODUCT_PRICE_ARGS } from './livestock/registry-livestock-sales.ts';
import { CONSULTATION_TOOL_ALIASES } from './registry/consultation.ts';
import type { ToolDefinition } from './registry-types.ts';
import {
  CALLER_ATTESTATION_ARG_KEYS,
  TOOL_ARG_ALIASES,
} from './registry-types.ts';

// @lat: [[tool-domains#Tool domains#Schema fallbacks]]
export const ENV_TOOL_NAME_ALIASES: Readonly<Record<string, string>> = {
  // `negotiate_lease` was registered twice (community order 89 and
  // land-auctions order 108 for the same rent-renegotiation mechanic). It is
  // now a name alias of the single canonical `request_rent_renegotiation`
  // handler, so the duplicate surface disappeared with no loss of reachability.
  negotiate_lease: 'request_rent_renegotiation',
  get_field_weather: 'get_field_microclimate',
  get_planting_thermal_advice: 'get_replant_advice',
  get_rain_exposure: 'get_field_status',
  pause_spray: 'pause_work_order',
  resume_spray: 'resume_work_order',
  set_field_layout: 'set_field_microclimate',
};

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
    'quantity',
    'qty',
  ],
  get_reputation: ['counterpartyId', 'counterparty_id', 'id'],
  pay_town_permit: [
    'neighbourId',
    'neighbour_id',
    'counterparty_id',
    'permitType',
    'permit_type',
    'actingAs',
    'operator',
    'operatorId',
  ],
  share_equipment: [
    'neighbourId',
    'neighbour_id',
    'machineId',
    'machine_id',
    'neighbourMachineId',
    'neighbour_machine_id',
    'direction',
    'mode',
    'feeCents',
  ],
  notify_neighbour: [
    'neighbourId',
    'neighbour_id',
    'fieldId',
    'field_id',
    'cropId',
    'crop_id',
  ],
};

/**
 * Handler aliases that provider-facing closed schemas must admit even though the
 * generated table recorded only one spelling; every key is read by a handler.
 */
const CROSSFIX_HANDLER_ARG_KEYS: Readonly<Record<string, readonly string[]>> = {
  manage_markets: [
    'action',
    'verb',
    'crop',
    'cropId',
    'crop_id',
    'lotId',
    'lot_id',
    'species',
    'herdId',
    'herd_id',
    'weightKg',
    'weight_kg',
  ],
  // Both limit-order tools read the handler alias `quantity` (the generated
  // table only named `quantityKg`/`qty`), so a caller spelling it `quantity`
  // would be rejected at the schema boundary.
  place_limit_order: ['quantity'],
  amend_limit_order: ['quantity'],
  create_housing: [
    'kind',
    'housingId',
    'id',
    'capacityHead',
    'capacity',
    'condition',
    'facilityId',
    'areaAcres',
    'area_acres',
    'beddingKind',
    'ventilation',
    'predatorProofed',
  ],
  manage_livestock: [
    'herdId',
    'method',
    'sireId',
    'sire_id',
    'heatDetection',
    'heat_detection',
    'nitrogenTankLevelPct',
    'nitrogen_tank_level_pct',
    'breedingSpecies',
    'breeding_species',
    'technicianId',
    'aiTechnicianId',
    'sireBirthWeightKg',
    'gestationDays',
    'shelterKind',
    'pensReady',
    'iodineStocked',
    'pens',
    'iodine',
    'litterSize',
    'doseMgPerKg',
    'dose_mg_per_kg',
    'weightKg',
    'weight_kg',
    // Documented feed-ration opt-ins read by `feedLivestock`.
    'components',
    'rationId',
    'ration_id',
    'allowIncompleteRation',
    'allow_incomplete_ration',
    'rationPolicy',
    'ration_policy',
    'bunkCmPerHead',
    'bunk_cm_per_head',
    'transitionDays',
    'transition_days',
    'moldRisk',
    'mold_risk',
    'allowHazard',
    'quantityKg',
    'quantity_kg',
    // Documented IGNORED_MOVEMENT_CLEAR_FLAGS: reported but never honoured, so
    // a movement permit with these keys reaches the handler and echoes them.
    'certificateOnFile',
    'clearStandstill',
    'standstillCleared',
    'quarantineCleared',
    'withdrawalCleared',
    'withdrawalComplete',
    // Optional processor selector for manage_livestock action=processor_delivery.
    'processorId',
    'processor_id',
  ],
  cull_livestock: [
    'action',
    'herdId',
    'herd_id',
    'headCount',
    'head_count',
    'count',
    'animalIds',
    'cohortId',
    'cohort_id',
    'tag',
    'animalTag',
    'animal_tag',
    'scope',
    'cullClass',
    'monthsLate',
    'reason',
    'priceCentsPerHead',
    'priceCentsPerKg',
  ],
  buy_water_right: ['sourceId', 'source_id', 'source'],
  resume_work_order: ['work_order_id'],
  test_well: ['wellId', 'well_id', 'fieldId', 'field_id'],
  buy_livestock: ['speciesId'],
  convert_field_to_energy: ['technology'],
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
    'alfalfaStandQuality',
    'alfalfa_stand_quality',
    'coverCropId',
    'cover_crop_id',
    'coverTerminationDaysBeforePlanting',
    'cover_termination_days_before_planting',
    'nitrogenForm',
    'nitrogen_form',
    'inhibitorUsed',
    'inhibitor_used',
    'springPrecipMm',
    'spring_precip_mm',
    'applicationDay',
    'application_day',
    'soilTempC',
    'soil_temp_c',
  ],
  fertilise_field: ['alfalfaStandQuality', 'alfalfa_stand_quality'],
  install_wildlife_control: [
    'enforcePayback',
    'enforce_payback',
    'advisoryOnly',
    'advisory_only',
  ],
};

/**
 * Cross-cutting handler aliases surfaced to providers, mirroring the
 * `stringArg`/`numberArg`/`input[...]` reads across the registry modules.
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
  roll_forward_contract: [
    'contractId',
    'contract_id',
    'deliveryDay',
    'delivery_day',
    'feeCentsPerUnit',
  ],
  borrow_operating_line: ['consent', 'amountCents', 'amount'],
  repay_term_loan: ['loanId', 'loan_id', 'amountCents', 'amount'],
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
    'evidence',
    'evidenceId',
    'evidence_id',
    'citation',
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
  // The harvest handler reads the explicit frost override flags (CH-14).
  harvest_perennial_block: ['override', 'frost_override'],
};

const SPRAY_HANDLER_ARG_KEYS: Readonly<Record<string, readonly string[]>> = {
  spray_field: [
    'rateLPerAc',
    'strict',
    'strictLabelMode',
    'strict_label_mode',
    'ticketPolicy',
    'ticket_policy',
  ],
  // The handler reads `verb` as the action alias and `lotId` to bind stored
  // pesticide metadata to a real purchased inventory lot.
  manage_sprayer: ['verb', 'lotId', 'lot_id'],
};

const VALUE_ADDED_HANDLER_ARG_KEYS: Readonly<
  Record<string, readonly string[]>
> = {
  process_value_added_batch: [
    'packaged',
    'packagingMaterial',
    'packaging_material',
    'packagingId',
    'idempotencyKey',
    'idempotency_key',
    'requestId',
    'request_id',
    // Caller grade/price marks are accepted and echoed as ignored by the
    // handler; they never set the lot grade or its booked value.
    'grade',
    'priceCents',
    'priceCentsPerKg',
    'valueCents',
  ],
  dispose_expired_finished_good: ['lotId', 'lot_id'],
  decommission_processing_line: ['lineId', 'line_id'],
};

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

const MARKETING_CONTRACT_HANDLER_ARG_KEYS: Readonly<
  Record<string, readonly string[]>
> = {
  sign_marketing_contract: ['signalRef'],
  price_hta: ['signalRef', 'signal_ref'],
};

/**
 * Enterprise-retirement target aliases read by the diversification handler; mirror
 * the `stringArgAny` reads in `retire_enterprise`.
 */
const DIVERSIFICATION_HANDLER_ARG_KEYS: Readonly<
  Record<string, readonly string[]>
> = {
  retire_enterprise: ['target', 'enterpriseId', 'enterprise', 'id'],
  convert_field_to_energy: ['technology', 'fieldId', 'field_id', 'financing'],
};

/** Contractor-service aliases read by the shared-market report handler. */
const SHARED_MARKET_HANDLER_ARG_KEYS: Readonly<
  Record<string, readonly string[]>
> = {
  get_shared_market: ['service', 'contractorService', 'contractor_service'],
};

/** P&L view arguments read by the financial-report handler. */
const FINANCIAL_REPORT_HANDLER_ARG_KEYS: Readonly<
  Record<string, readonly string[]>
> = {
  get_financial_report: ['category', 'monthly'],
};

/** Automation arguments read by the set/sell handlers. */
const AUTOMATION_HANDLER_ARG_KEYS: Readonly<Record<string, readonly string[]>> =
  {
    set_automation: [
      'ruleType',
      'rule_type',
      'kind',
      'ruleId',
      'rule_id',
      'fieldId',
      'field_id',
      'herdId',
      'herd_id',
      'assetId',
      'asset_id',
      'triggerPct',
      'amount',
      'enabled',
      'cancel',
    ],
    sell_automation: ['assetId', 'asset_id'],
    service_automation: ['assetId', 'asset_id'],
  };

/** Sale arguments read by the direct and florist-demand handlers. */
const SALE_HANDLER_ARG_KEYS: Readonly<Record<string, readonly string[]>> = {
  sell_direct: [
    'crop',
    'quantity',
    'qty',
    'lotId',
    'unit',
    'saleUnit',
    'unitName',
  ],
  settle_florist_demand: ['cropId', 'quantity'],
  // Bulk kg byproduct outlet: handler reads lot id aliases and qty/quantityKg.
  // Price keys are accepted and dropped (the catalog price is authoritative).
  sell_bulk_lot: [
    'inventoryLotId',
    'inventory_lot_id',
    'lotId',
    'qty',
    'quantityKg',
    'quantity',
    'priceCents',
    'priceCentsPerUnit',
    'priceCentsPerKg',
  ],
};

/**
 * Pickup-booking arguments read by the livestock sale and processing handlers.
 * `schedulePickup` and `pickupYearIndex` are handler reads with no generated
 * schema entry, so they are declared here to keep the provider surface closed
 * over what the handlers actually accept.
 */
const PROCESSOR_PICKUP_HANDLER_ARG_KEYS: Readonly<
  Record<string, readonly string[]>
> = {
  sell_product: [
    'schedulePickup',
    'schedule_pickup',
    'pickupDay',
    'pickup_day',
    'pickupYearIndex',
    'pickup_year_index',
    // Milk alternate-outlet selector read by sellLivestockProduct; it gates the
    // livestock certification premium on processor vs donation/salvage outlets.
    'outlet',
  ],
  send_to_processing: [
    'pickupYearIndex',
    'pickup_year_index',
    'processorId',
    'processor_id',
  ],
  // Reschedule/cancel a booked pickup: handler reads the pickup id aliases
  // plus the target day and optional next-year index.
  manage_pickup: [
    'action',
    'id',
    'pickupId',
    'pickup_id',
    'pickupDay',
    'pickup_day',
    'pickupYearIndex',
    'pickup_year_index',
  ],
};

const HANDLER_ARG_KEY_MAPS: readonly Readonly<
  Record<string, readonly string[]>
>[] = [
  CROSSFIX_HANDLER_ARG_KEYS,
  COMMUNITY_COUNTERPARTY_ARG_KEYS,
  CROSS_CUTTING_HANDLER_ARG_KEYS,
  SPRAY_HANDLER_ARG_KEYS,
  REPRODUCTION_HANDLER_ARG_KEYS,
  MARKETING_CONTRACT_HANDLER_ARG_KEYS,
  VALUE_ADDED_HANDLER_ARG_KEYS,
  DIVERSIFICATION_HANDLER_ARG_KEYS,
  SHARED_MARKET_HANDLER_ARG_KEYS,
  PROCESSOR_PICKUP_HANDLER_ARG_KEYS,
  FINANCIAL_REPORT_HANDLER_ARG_KEYS,
  AUTOMATION_HANDLER_ARG_KEYS,
  SALE_HANDLER_ARG_KEYS,
];

/**
 * Caller price aliases admitted on futures tools only so the handler can echo
 * them back in `ignoredArgs`; the engine term-structure/mark quote is the sole
 * authority and the values are never read.
 */
const FUTURES_CALLER_PRICE_ARG_KEYS: readonly string[] = [
  'priceCents',
  'price_cents',
  'price',
  'priceCentsPerBu',
  'price_cents_per_bu',
  'entryPriceCents',
  'entry_price_cents',
  'exitPriceCents',
  'exit_price_cents',
];

/** Observed closed argument surface per tool. */
export const TOOL_ARG_KEYS_BY_NAME: Readonly<
  Record<string, readonly string[]>
> = {
  ...raw.tools,
  // `trade_with_neighbour` reads only these handler arguments; the generated
  // table carried generic neighbouring-tool vocabulary (lotId, crop_id, ...)
  // that the handler never reads, so the provider schema advertised keys that
  // cannot affect the outcome.
  trade_with_neighbour: [
    'action',
    'neighbourId',
    'neighbour_id',
    'product',
    'productId',
    'quantity',
    'qty',
  ],
  // The stop-order tool shares the limit-order handler surface: the same
  // lot/product identity, quantity, crossing threshold and expiry spellings.
  place_stop_order: [
    ...((raw.tools as Record<string, readonly string[]>).place_limit_order ??
      []),
  ],
  // Read-only persisted grid replay verification reads one optional snapshot id.
  verify_grid_replay: ['snapshotId', 'snapshot_id'],
  // The haul handler reads `dest`/`destination` and `operator`/`operatorId`;
  // the generated table omitted the long-form destination alias.
  haul_load: [
    ...new Set([
      ...((raw.tools as Record<string, readonly string[]>).haul_load ?? []),
      'destination',
    ]),
  ],
  // Mower calibration persists the cutting-height/conditioner/windrow setup the
  // forage-quality settlement reads (F-01); the generated table omitted them.
  calibrate_equipment: [
    ...new Set([
      ...((raw.tools as Record<string, readonly string[]>)
        .calibrate_equipment ?? []),
      'cuttingHeightMm',
      'cutting_height_mm',
      'conditionerEngaged',
      'conditioner_engaged',
      'windrowWidthM',
      'windrow_width_m',
    ]),
  ],
  // Waste pickup duty selectors: collect_waste reads `duty`/`dutyKind` so a
  // pickup can settle the obligation it actually owes, and contain_spill reads
  // the disposal duty for chemical/used-oil containers. They were omitted
  // from the generated table, so the provider schema rejected them.
  collect_waste: [
    ...new Set([
      ...((raw.tools as Record<string, readonly string[]>).collect_waste ?? []),
      'duty',
      'dutyKind',
    ]),
  ],
  contain_spill: [
    ...new Set([
      ...((raw.tools as Record<string, readonly string[]>).contain_spill ?? []),
      'dutyKind',
      'duty_kind',
    ]),
  ],
  // Disaster-aid filings can anchor to one field so the acre ceiling comes
  // from that field's persisted area rather than the whole farm.
  file_disaster_aid_documents: [
    ...new Set([
      ...((raw.tools as Record<string, readonly string[]>)
        .file_disaster_aid_documents ?? []),
      'fieldId',
      'field_id',
    ]),
  ],
  // CRP enrolment reads the parcel and, for a leased parcel, the active lease
  // that carries the conservation restriction; the generated table omitted it.
  enroll_crp: [
    ...new Set([
      ...((raw.tools as Record<string, readonly string[]>).enroll_crp ?? []),
      'leaseId',
      'managerId',
      'manager_id',
    ]),
  ],
  // Early CRP exit needs the explicit clawback acknowledgement the handler reads.
  unenroll_crp: [
    ...new Set([
      ...((raw.tools as Record<string, readonly string[]>).unenroll_crp ?? []),
      'acceptClawback',
      'clawback',
    ]),
  ],
  // The one-season ecosystem enrollment shares the annual tool's enrollment
  // surface (program/field/crop/practice/acres) plus the season record id.
  enroll_ecosystem_market_season: [
    ...new Set([
      ...((raw.tools as Record<string, readonly string[]>)
        .enroll_ecosystem_market ?? []),
      'recordId',
      'measurementUncertaintyPct',
    ]),
  ],
  // Seed-applied biological treatment is ordered with the seed; the handler
  // reads the flag to price the treated lot once at purchase.
  order_input: [
    ...new Set([
      ...((raw.tools as Record<string, readonly string[]>).order_input ?? []),
      'seedTreatment',
      'seed_treatment',
      'idempotencyKey',
      'idempotency_key',
    ]),
  ],
  // Soil-amendment application reads an inventory-only flag and an explicit
  // lot selector beside the shared persisted-identity keys.
  apply_soil_amendment: [
    ...new Set([
      ...((raw.tools as Record<string, readonly string[]>)
        .apply_soil_amendment ?? []),
      'requireInventory',
      'require_inventory',
      'inventoryLotId',
      'inventory_lot_id',
    ]),
  ],
  // Grid-delta read and per-field grid sizing levers.
  get_grid_delta: ['fieldId', 'field_id', 'layer'],
  configure_field_grid: ['fieldId', 'field_id', 'cellM', 'maxGridMB'],
  buy_futures: [
    ...new Set([
      ...((raw.tools as Record<string, readonly string[]>).buy_futures ?? []),
      ...FUTURES_CALLER_PRICE_ARG_KEYS,
    ]),
  ],
  close_position: [
    ...new Set([
      ...((raw.tools as Record<string, readonly string[]>).close_position ??
        []),
      ...FUTURES_CALLER_PRICE_ARG_KEYS,
    ]),
  ],
  // `get_tax_forms` reads what-if election inputs the description narrowing
  // does not discover; the provider schema must advertise every key.
  get_tax_forms: [
    ...new Set([
      ...((raw.tools as Record<string, readonly string[]>).get_tax_forms ?? []),
      'assetClass',
      'assetId',
      'method',
    ]),
  ],
  // `set_tax_election` reads per-asset method and cost plus the bounded
  // expensing limit the generated schema could not discover.
  set_tax_election: [
    'action',
    'verb',
    'assetClass',
    'assetId',
    'method',
    'election',
    'expensingLimitCents',
    'assetCostCents',
    'year',
    'yearIndex',
    'crop',
  ],
  // `record_crop_plan` prices flower crops per bunch instead of per bushel.
  record_crop_plan: [
    ...new Set([
      ...((raw.tools as Record<string, readonly string[]>).record_crop_plan ??
        []),
      'unit',
      'targetYieldBunchesPerAcre',
      'expectedPriceCentsPerBunch',
    ]),
  ],
  // `get_replay_frame` pages hash-verified replay frames or diffs two ticks.
  get_replay_frame: ['cursor', 'limit', 'fromTick', 'toTick'],
  // `cancel_contractor_booking` reads `bookingId`/`booking_id` and the short
  // `id` alias (F-10); the generated table recorded only the snake spelling,
  // so a schema-conformant provider caller could not use the camel or short
  // alias the handler accepts.
  cancel_contractor_booking: [
    ...new Set([
      ...((raw.tools as Record<string, readonly string[]>)
        .cancel_contractor_booking ?? []),
      'bookingId',
      'id',
    ]),
  ],
  // `get_spray_stop_status` reads a booked spray order's own stop cutoff.
  get_spray_stop_status: [
    ...new Set([
      ...((raw.tools as Record<string, readonly string[]>)
        .get_spray_stop_status ?? []),
      'workOrderId',
      'work_order_id',
    ]),
  ],
  // `file_report` reads a nested `answers` object for the NMP planned-N rates
  // and an optional notice id when filing a notice-to-comply.
  file_report: [
    ...new Set([
      ...((raw.tools as Record<string, readonly string[]>).file_report ?? []),
      'answers',
      'noticeId',
      'notice_id',
    ]),
  ],
  // `manage_fish_pond` reads an optional partial-repair point budget.
  manage_fish_pond: ['action', 'pondId', 'ration', 'points'],
  // `manage_storage` action=hold_flowers accepts an optional partial bunch
  // quantity so a cut bigger than one cooler can be cooled a slice at a time;
  // action=set_cooler_setpoint reads the structure id and its two setpoints.
  manage_storage: [
    ...new Set([
      ...((raw.tools as Record<string, readonly string[]>).manage_storage ??
        []),
      'quantity',
      'qty',
      'structureId',
      'structure_id',
      'holdingTempC',
      'temperatureC',
      'holdingRhPct',
      'relativeHumidityPct',
      'humidityPct',
      'amountCents',
      'amount_cents',
    ]),
  ],
  // `manage_bees` contract actions declare a shared `verb` alias for `action`
  // in their conditional schema clause. The remaining keys are handler-read
  // arguments the description-word narrowing could not discover: `actionId`/
  // `idempotencyKey` for the water-haul idempotency seam, `quantityKg` for
  // feed/extraction, `site` for placement, and the loaded labour rate the
  // placement quote reads.
  manage_bees: [
    ...new Set([
      ...((raw.tools as Record<string, readonly string[]>).manage_bees ?? []),
      'verb',
      'actionId',
      'action_id',
      'idempotencyKey',
      'idempotency_key',
      'quantityKg',
      'quantity_kg',
      'site',
      'distanceKm',
      'distance_km',
      'force',
      'smokeIndex',
      'smoke_index',
      'labourRateCentsPerHour',
      'labour_rate_cents_per_hour',
    ]),
  ],
  // `assign_task(records_filing)` accepts dated certification evidence so the
  // chore appends a real record instead of incrementing a bare counter.
  assign_task: [
    ...new Set([
      ...((raw.tools as Record<string, readonly string[]>).assign_task ?? []),
      'recordKind',
      'record_kind',
      'recordDay',
      'record_day',
      'recordYearIndex',
      'record_year_index',
    ]),
  ],
  // `pause_work_order` accepts an optional explicit pause kind alongside the
  // reason-derived default.
  pause_work_order: [
    ...new Set([
      ...((raw.tools as Record<string, readonly string[]>).pause_work_order ??
        []),
      'paused_kind',
    ]),
  ],
  // `create_lease` selects flex/crop-share/grazing terms; the generated table
  // omitted the structure switch the handler reads.
  create_lease: [
    ...new Set([
      ...((raw.tools as Record<string, readonly string[]>).create_lease ?? []),
      'structure',
      'landlordId',
      'landlord_id',
    ]),
  ],
  // `decide_rent_renegotiation` takes the pending request id, the verdict and
  // the acting manager; the generated table carried no entry for this tool.
  decide_rent_renegotiation: [
    'action',
    'requestId',
    'request_id',
    'id',
    'decision',
    'answer',
    'managerId',
    'manager_id',
  ],
  // `lease_pasture` binds a grazing lease to an existing field or parcel
  // (`fieldId`/`parcelId`) in addition to pricing caller acres; the generated
  // table carried `field_id` only and never the parcel alias, so the boundary
  // ignored-argument policy refused the documented bound-field argument.
  lease_pasture: [
    ...new Set([
      ...((raw.tools as Record<string, readonly string[]>).lease_pasture ?? []),
      'parcelId',
      'parcel_id',
      'landlordId',
      'landlord_id',
      'managerId',
      'manager_id',
    ]),
  ],
  // Both renegotiation tools are owner-only; `managerId` reaches the handler's
  // `hasLeaseBindingAuthority` gate so an unauthorised manager sees
  // `UNAUTHORIZED_BINDING` rather than a closed-schema rejection.
  request_rent_renegotiation: [
    ...new Set([
      ...((raw.tools as Record<string, readonly string[]>)
        .request_rent_renegotiation ?? []),
      'managerId',
      'manager_id',
    ]),
  ],
  // `give_lease_notice` reads `leaseId` and echoes a caller `filedDay` (the
  // clock day is authoritative); the generated table carried no entry.
  give_lease_notice: [
    ...new Set([
      'action',
      'leaseId',
      'lease_id',
      'filedDay',
      'filed_day',
      'managerId',
      'manager_id',
    ]),
  ],
  // `terminate_lease` is owner-only and requires a filed notice; the handler
  // reads `managerId` for the binding gate.
  terminate_lease: [
    ...new Set([
      ...((raw.tools as Record<string, readonly string[]>).terminate_lease ??
        []),
      'action',
      'leaseId',
      'lease_id',
      'managerId',
      'manager_id',
    ]),
  ],
  // A negotiated lease settles with the structure negotiated on the session.
  settle_negotiated_lease: [
    ...new Set([
      ...((raw.tools as Record<string, readonly string[]>)
        .settle_negotiated_lease ?? []),
      'action',
      'sessionId',
      'session_id',
      'leaseId',
      'lease_id',
      'structure',
      'managerId',
      'manager_id',
    ]),
  ],
  // `settle_crop_share` provides its own hand-written closed schema; the
  // commented entry keeps the fallback inspector honest for direct callers.
  settle_crop_share: [
    ...((raw.tools as Record<string, readonly string[]>).settle_crop_share ??
      []),
    'quantityKg',
    'quantityBu',
  ],
  // `configure_root_store` reads the holding-temperature alias and echoes
  // caller clamp-protection requests as ignored (paid protection lives in
  // `manage_storage action=protect_clamp`), so the schema admits them.
  configure_root_store: [
    'holdingTempC',
    'temperatureC',
    'clampCondition',
    'frostProtection',
  ],
  // Loader construct booking reads sub-task, load and attachment scope so the
  // binding-time suitability/overload gate is live on the public path.
  start_work_order: [
    ...((raw.tools as Record<string, readonly string[]>).start_work_order ??
      []),
    'subTask',
    'sub_task',
    'actualLoadT',
    'actual_load_t',
    'misuseOverride',
    'misuse_override',
  ],
  // `configure_machine` reads the rock-trap engagement switch and persists the
  // five combine settings (with their snake/short aliases) accepted on harvest.
  configure_machine: [
    ...((raw.tools as Record<string, readonly string[]>).configure_machine ??
      []),
    'trailer',
    'trailerConfig',
    'trailer_config',
    'rockTrapEngaged',
    'rock_trap_engaged',
    'cylinderConcave',
    'cylinderConcaveMm',
    'cylinder_concave_mm',
    'fanRpm',
    'fan_rpm',
    'fanSpeed',
    'groundSpeed',
    'groundSpeedKph',
    'ground_speed_kph',
    'rotorSpeed',
    'rotorSpeedRpm',
    'rotor_speed_rpm',
    'sieveOpeningMm',
    'sieve_opening_mm',
    'baleSize',
    'bale_size',
    'baleDensityKgPerM3',
    'bale_density_kg_per_m3',
    'baleDensity',
    'rowSpacing',
    'rowSpacingM',
    'row_spacing_m',
    'workingDepth',
    'workingDepthM',
    'working_depth_m',
    // Loader construct suitability + overload gate inputs read by the handler.
    'subTask',
    'sub_task',
    'actualLoadT',
    'actual_load_t',
    'misuseOverride',
    'misuse_override',
  ],
  set_yard_containment: [
    'contained',
    'distanceToDitchM',
    'distance_to_ditch_m',
  ],
  get_extreme_outlook: [
    'eventId',
    'includeDeclaredTrigger',
    'include_declared_trigger',
  ],
  respond_to_incident: [
    'incidentId',
    'incident_id',
    'action',
    'assetIds',
    'asset_ids',
  ],
  get_disaster_campaign: ['campaignId', 'startDay'],
  // Lime prescription reads a caller target/buffer pH and one field; both
  // spellings are read by the handler and declared in its input schema.
  recommend_lime: [
    'fieldId',
    'field_id',
    'targetPh',
    'target_ph',
    'bufferPh',
    'buffer_ph',
  ],
  get_climate: ['includeHistory', 'includeDefinition'],
  // Drift risk reads the crop, field and planned setback; wind args are echoed.
  get_drift_risk: [
    'cropId',
    'crop_id',
    'crop',
    'fieldId',
    'field_id',
    'bufferM',
    'buffer_m',
    'windMs',
    'windDirectionDeg',
  ],
  arm_disaster_campaign: ['campaignId', 'eventId', 'startDay'],
  // Observation reads accept the documented crop/zone filters and live rain
  // override; handlers read every key below.
  get_replant_advice: [
    'action',
    'fieldId',
    'field_id',
    'zoneId',
    'zone_id',
    'crop',
    'cropId',
    'crop_id',
    'plantingDay',
    'planting_day',
    'rainMmLast48h',
    'rain_mm_last_48h',
  ],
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
          ...HANDLER_ARG_KEY_MAPS.flatMap((map) => map[name] ?? []),
          ...WATER_ACTION_ARG_KEYS,
        ]),
      ],
    ]),
  ),
  // Settlement outlets accept caller grade/price attestations only so the
  // handler can echo them in `ignoredArgs`; persisted state stays authoritative.
  ...Object.fromEntries(
    ['sell_spot', 'settle_elevator', 'sell_direct', 'sell_product'].map(
      (name) => [
        name,
        [
          ...new Set([
            ...((raw.tools as Record<string, readonly string[]>)[name] ?? []),
            ...HANDLER_ARG_KEY_MAPS.flatMap((map) => map[name] ?? []),
            ...CALLER_ATTESTATION_ARG_KEYS,
            ...IGNORED_SALE_PRICE_ARGS,
            ...(name === 'sell_spot' ? ['rumourRef'] : []),
          ]),
        ],
      ],
    ),
  ),
  // Reproduction handlers read a narrow argument contract; the shared raw
  // migration vocabulary is not admitted by these tools.
  schedule_sync_protocol: [
    'action',
    'herdId',
    'herd_id',
    'protocolId',
    'protocol_id',
    'semenSku',
    'semen_sku',
    'sireId',
    'sire_id',
    'nitrogenTankLevelPct',
    'nitrogen_tank_level_pct',
  ],
  transfer_embryo: [
    'action',
    'donorHerdId',
    'donor_herd_id',
    'donor_id',
    'donorId',
    'recipientHerdId',
    'recipient_herd_id',
    'recipient_id',
    'recipientId',
  ],
  get_advanced_reproduction_status: [
    'action',
    'herdId',
    'herd_id',
    'cursor',
    'limit',
  ],
  // The request_consultation alias shares the canonical request handler's
  // argument surface so its own request-only schema can validate (NUT-L2).
  request_consultation: [
    'action',
    'verb',
    'specialistId',
    'specialist_id',
    'topic',
    'subject',
    'brief',
    'question',
    'requestKey',
    'key',
  ],
};

// @lat: [[tool-domains#Tool domains#Dry run]]
export const DRY_RUN_DOMAINS: ReadonlySet<string> = new Set([
  'machinery',
  'labor',
  'markets',
  'logistics',
  'finance',
  'leases',
  'field_work',
  'livestock',
  'apiary',
  'storage',
  'operations',
  'scheduler',
]);

/**
 * How one audited argument key is treated at the validation boundary: `honoured`
 * (read by the handler), `echoed` (returned in `ignoredArgs`) or `unsupported`
 * (boundary rejection).
 */
export type AuditedArgDisposition = 'honoured' | 'echoed' | 'unsupported';

/** One group of argument keys audited together with the same disposition. */
export interface AuditedToolArg {
  readonly keys: readonly string[];
  readonly disposition: AuditedArgDisposition;
  /** Source evidence for the disposition (symbol or file:line). */
  readonly evidence: string;
}

// @lat: [[tool-domains#Tool domains#Schema fallbacks#Ignored argument policy]]
/**
 * Root-caller-trust audit of declared arguments outside the recorded handler
 * surface: every key is classified so it is accepted for a real reason or rejected
 * with `unsupportedArgs`, never silently ignored. Each entry is source-verified.
 */
export const AUDITED_TOOL_ARG_KEYS: Readonly<
  Record<string, readonly AuditedToolArg[]>
> = {
  install_wildlife_control: [
    {
      keys: ['advisoryOnly', 'advisory_only'],
      disposition: 'honoured',
      evidence:
        'registry/wildlife.ts install_wildlife_control reads advisoryOnly/advisory_only via booleanArgAny to disable payback enforcement',
    },
    {
      keys: ['enforcePayback', 'enforce_payback'],
      disposition: 'honoured',
      evidence:
        'registry/wildlife.ts install_wildlife_control reads enforcePayback/enforce_payback via booleanArgAny and echoes the effective flag',
    },
  ],
  get_lifecycle_duties: [
    {
      keys: ['chainId', 'chain_id'],
      disposition: 'honoured',
      evidence:
        'w3-read-tools lifecycleDutiesTool reads chainId/chain_id to filter one chain',
    },
  ],
  // Deposit idempotency: the cure deposit carries an optional caller-supplied
  // id that becomes the ledger posting's once key, so a retried
  // `deposit_futures_margin` posts nothing rather than transferring cash twice.
  deposit_futures_margin: [
    {
      keys: ['depositId', 'deposit_id', 'onceKey', 'once_key'],
      disposition: 'honoured',
      evidence:
        'registry/markets.ts deposit_futures_margin reads depositId/deposit_id and onceKey/once_key and passes it to depositFuturesMargin as the FUTURES-DEPOSIT once key',
    },
  ],
  get_observation: [
    {
      keys: ['includeProvenanceGapReport'],
      disposition: 'honoured',
      evidence:
        'registry/observe.ts get_observation reads input.includeProvenanceGapReport and appends provenanceGapReport() to the observation payload',
    },
  ],
  spray_field: [
    {
      keys: ['coveragePolygon', 'coverage_polygon'],
      disposition: 'honoured',
      evidence:
        'spray_field shares createOperationWorkOrder and stores coveragePolygon on the work-order coverage polygon',
    },
    {
      keys: ['trafficOverride'],
      disposition: 'honoured',
      evidence:
        'field-work.ts spray_field passes input.trafficOverride into workWindowBlock',
    },
  ],
  apply_lime: [
    {
      keys: ['coveragePolygon', 'coverage_polygon'],
      disposition: 'honoured',
      evidence:
        'apply_lime shares createOperationWorkOrder and stores coveragePolygon on the work-order coverage polygon',
    },
  ],
  plant_field: [
    {
      keys: ['coveragePolygon', 'coverage_polygon'],
      disposition: 'honoured',
      evidence:
        'plant_field shares createOperationWorkOrder and stores coveragePolygon on the work-order coverage polygon',
    },
    {
      keys: [
        'rotationPolicy',
        'rotation_policy',
        'strictPolicy',
        'strict_policy',
        'strict',
      ],
      disposition: 'honoured',
      evidence:
        'registry-work-order-planting createPlantingWorkOrder reads rotationPolicy aliases through strictPolicyFromInput and refuses tight rotations under strict',
    },
    {
      keys: ['operator'],
      disposition: 'honoured',
      evidence:
        'registry-work-orders maybeActivateCropWorkOrder reads operator through stringArgAny(operatorId, operator, operator_id); the plant_field description advertises `machine_id` and `operator`',
    },
    {
      keys: ['trafficOverride'],
      disposition: 'honoured',
      evidence:
        'registry-work-order-planting createPlantingWorkOrder reads input.trafficOverride for the trafficability gate',
    },
  ],
  offer_agritourism: [
    {
      keys: ['neighbourId', 'neighbour_id'],
      disposition: 'honoured',
      evidence:
        'registry/diversification.ts offer_agritourism forwards neighbourId to hostAgritourism as the standing-delta target',
    },
  ],
  // The grazing tool family reads these spellings through `stringArgAny`/`numberArg`
  // and the explicit provider schemas now publish them.
  establish_paddock: [
    {
      keys: [
        'paddockId',
        'paddock_id',
        'id',
        'fieldId',
        'field_id',
        'acres',
        'residualCm',
        'residual_cm',
        'forageKgHa',
        'forage_kg_ha',
      ],
      disposition: 'honoured',
      evidence:
        'registry/housing.ts establish_paddock handler reads the paddock/field ids, acres, residualCm and reports caller forageKgHa as ignored',
    },
  ],
  fence_check: [
    {
      keys: ['paddockId', 'paddock_id', 'repair', 'fix'],
      disposition: 'honoured',
      evidence:
        'registry/housing.ts invokeFenceCheck reads paddockId/paddock_id and repair/fix to post the 1,500c fence repair',
    },
  ],
  remove_paddock: [
    {
      keys: ['paddockId', 'paddock_id'],
      disposition: 'honoured',
      evidence:
        'registry/housing.ts invokeRemovePaddock reads the paddock id to release an empty paddock',
    },
  ],
  lease_pasture: [
    {
      keys: ['speciesId', 'species_id', 'species'],
      disposition: 'honoured',
      evidence:
        'registry/leases.ts lease_pasture reads the grazing species to derive the AUM-to-acre conversion',
    },
    {
      keys: ['fieldId', 'field_id'],
      disposition: 'honoured',
      evidence:
        'registry/leases.ts lease_pasture binds the grazing lease to an existing field and enforces its capacity',
    },
    {
      keys: ['parcelId', 'parcel_id'],
      disposition: 'honoured',
      evidence:
        'registry/leases.ts lease_pasture reads parcelId/parcel_id as the bound parcel fallback and carries its catalog features',
    },
  ],
  // `fertilise_field` derives the fall plan from real state (day, field soil
  // temperature, observed spring rain, nitrogenForm/inhibitorUsed) instead of
  // trusting a caller-supplied plan object. Reject it rather than ignore it.
  fertilise_field: [
    {
      keys: ['coveragePolygon', 'coverage_polygon'],
      disposition: 'honoured',
      evidence:
        'registry-work-orders createOperationWorkOrder reads coveragePolygon via coveragePolygonFromInput and stores it as the work-order coverage polygon so a zone-scoped partial pass clips the worked mask',
    },
    {
      keys: ['fallPlan', 'fall_plan'],
      disposition: 'unsupported',
      evidence:
        'registry-work-orders.ts createFertilizerWorkOrder builds its FallNitrogenPlan via fallNitrogenAssessmentFromState from state day/soil temperature/precip; a caller-supplied fallPlan object has no honouring path',
    },
  ],
  file_report: [
    {
      keys: ['daysLate', 'dailyPenaltyCents', 'capCents'],
      disposition: 'unsupported',
      evidence:
        'registry/compliance.ts file_report prices named-requirement penalties from the engine due day; a caller-supplied daysLate/penalty/cap has no honouring path and is never trusted',
    },
  ],
  start_work_order: [
    {
      keys: [
        'deepDepthCm',
        'deep_depth_cm',
        'deepDepthMm',
        'deep_depth_mm',
        'deepDepthIn',
        'deep_depth_in',
        'shankSpacingCm',
        'shank_spacing_cm',
        'spacingCm',
        'spacing_cm',
      ],
      disposition: 'honoured',
      evidence:
        'registry-work-orders.ts planDeepTillEffect reads the deep-rip depth/spacing keys to build a deep_till effect',
    },
    {
      keys: [
        'enterpriseId',
        'enterprise_id',
        'domain',
        'priority',
        'dueDay',
        'cellM',
        'cell_m',
        'coveragePolygon',
        'coverage_polygon',
      ],
      disposition: 'honoured',
      evidence:
        'registry-work-orders.ts createOperationWorkOrder reads enterpriseId/domain/priority/dueDay, cellM/cell_m and coveragePolygon/coverage_polygon and forwards them into createWorkOrder',
    },
    {
      keys: ['trafficOverride'],
      disposition: 'honoured',
      evidence:
        'registry-work-orders.ts createOperationWorkOrder reads input.trafficOverride for the field trafficability gate',
    },
  ],
  get_memory: [
    {
      keys: [
        'section',
        'entry_id',
        'archive',
        'action',
        'refs',
        'cursor',
        'limit',
      ],
      disposition: 'honoured',
      evidence:
        'registry/memory.ts get_memory parseMemoryReadQuery/parseMemoryRecallQuery read section/entry_id/archive/action/refs/cursor/limit',
    },
  ],
  update_memory: [
    {
      keys: [
        'patch',
        'confirm_delete',
        'section',
        'value',
        'deleteSection',
        'scratchpad',
      ],
      disposition: 'honoured',
      evidence:
        'registry/memory.ts update_memory parseMemoryPatch reads patch/confirm_delete/section/value/deleteSection/scratchpad',
    },
  ],
  repair_structure: [
    {
      keys: ['harden', 'hardenStorm'],
      disposition: 'honoured',
      evidence:
        'registry/machinery-repair.ts repair_structure reads harden/hardenStorm to add storm hardening',
    },
  ],
  repay_operating_line: [
    {
      keys: ['amount'],
      disposition: 'honoured',
      evidence:
        'registry/finance.ts repay_operating_line reads amount as the cents fallback',
    },
  ],
  coop_capital_call: [
    {
      keys: ['defer'],
      disposition: 'honoured',
      evidence:
        'registry/finance.ts coop_capital_call defers the call with defer:true',
    },
  ],
  manage_harvest: [
    {
      keys: ['acres', 'orderId'],
      disposition: 'honoured',
      evidence:
        'registry/harvest-logistics.ts manage_harvest prices a hand-harvest crew by acres and names the cart order by orderId/order_id',
    },
  ],
  recalibrate_sensor: [
    {
      keys: ['sensor_id'],
      disposition: 'honoured',
      evidence:
        'registry/machinery-repair.ts recalibrate_sensor reads sensor_id via stringArgAny',
    },
  ],
  respond_to_incident: [
    {
      keys: ['assetIds', 'asset_ids'],
      disposition: 'honoured',
      evidence:
        'registry/emergency-response.ts respond_to_incident reads assetIds/asset_ids and passes them to respondToIncident for targeted machinery and sandbag actions',
    },
  ],
  accept_custom_job: [
    {
      keys: ['work_order_id'],
      disposition: 'honoured',
      evidence:
        'registry/market-channels.ts accept_custom_job reads work_order_id via stringArgAny',
    },
  ],
  amend_limit_order: [
    {
      keys: ['expiresDay', 'expiresYearIndex'],
      disposition: 'honoured',
      evidence:
        'registry/markets.ts amend_limit_order resolves both through the shared resolveLimitExpiry and writes dueDay/dueYearIndex on the resting row',
    },
  ],
  settle_elevator: [
    {
      keys: ['enforceDelivery'],
      disposition: 'honoured',
      evidence:
        'registry/logistics.ts settle_elevator reads input.enforceDelivery into the delivery-window gate (market-system.ts)',
    },
  ],
  sell_spot: [
    {
      keys: ['enforceDelivery'],
      disposition: 'honoured',
      evidence:
        'registry/markets-tool-sell-spot.ts sell_spot resolves effectiveDeliveryEnforcement(state, input.enforceDelivery) and echoes the engine-derived boolean',
    },
    {
      keys: ['scheduleHaul', 'schedule_haul', 'truckId'],
      disposition: 'honoured',
      evidence:
        'registry/markets-tool-sell-spot.ts sell_spot reads scheduleHaul/schedule_haul/truckId to book a haul (DELIVERY_SCHEDULED) instead of refusing DELIVERY_REQUIRED',
    },
  ],
  set_field_microclimate: [
    {
      keys: ['locationM'],
      disposition: 'honoured',
      evidence:
        'registry/quotes.ts setFieldMicroclimate persists the bounded locationM on the field microclimate profile',
    },
    {
      keys: ['latitudeDeg'],
      disposition: 'unsupported',
      evidence:
        'registry/quotes.ts setFieldMicroclimate never reads latitudeDeg; the profile stores centroid xM/yM only',
    },
  ],
  manage_bees: [
    {
      keys: ['cancelFeeCents'],
      disposition: 'echoed',
      evidence:
        'registry-apiary-contracts.ts cancel_contract echoes cancelFeeCents: the published deposit-refund term is engine-derived',
    },
  ],
  sign_specialty_contract: [
    {
      keys: ['programme', 'program'],
      disposition: 'honoured',
      evidence:
        'registry/markets-specialty.ts sign_specialty_contract reads programme/program aliases',
    },
    {
      keys: ['quantity'],
      disposition: 'honoured',
      evidence:
        'registry/markets-specialty.ts sign_specialty_contract reads quantity as the committed delivery volume',
    },
  ],
  submit_forecast: [
    {
      keys: ['p10', 'p90'],
      disposition: 'honoured',
      evidence:
        'registry/info-economy.ts submit_forecast reads input.p10/p90 into the forecast interval',
    },
  ],
  file_acreage_report: [
    {
      keys: ['programId'],
      disposition: 'honoured',
      evidence:
        'registry/finance.ts file_acreage_report reads programId to scope the report',
    },
  ],
  assign_task: [
    {
      keys: ['operator'],
      disposition: 'honoured',
      evidence:
        'registry/labor.ts assign_task reads the operator alias for workerId',
    },
  ],
  get_specialty_terms: [
    {
      keys: ['programme'],
      disposition: 'honoured',
      evidence:
        'registry/markets-specialty.ts get_specialty_terms reads programme aliases',
    },
  ],
  irrigate_field: [
    {
      keys: ['zones', 'zoneIds', 'zone_ids', 'zoneAcres', 'zone_acres'],
      disposition: 'honoured',
      evidence:
        'registry-work-orders.ts createIrrigateWorkOrder -> parseZoneScope (registry-work-order-zones.ts)',
    },
  ],
  harvest_field: [
    {
      keys: ['coveragePolygon', 'coverage_polygon'],
      disposition: 'honoured',
      evidence:
        'harvest_field shares createOperationWorkOrder and stores coveragePolygon on the work-order coverage polygon',
    },
    {
      keys: ['header'],
      disposition: 'honoured',
      evidence:
        'registry-work-order-harvest.ts stringArgAny(headerId, header_id, header)',
    },
    {
      keys: ['trafficOverride'],
      disposition: 'honoured',
      evidence:
        'registry-work-order-harvest.ts harvest work order reads input.trafficOverride for the trafficability gate',
    },
  ],
  soil_test: [
    {
      keys: ['samplingConditions'],
      disposition: 'honoured',
      evidence:
        'field-work.ts soilTestConditionsArg(input[samplingConditions])',
    },
  ],
  verify_field: [
    {
      keys: ['check'],
      disposition: 'honoured',
      evidence: 'scheduler.ts stringArgAny(checkKind, check_kind, check)',
    },
  ],
  file_force_majeure: [
    {
      keys: [
        'zeroTrafficabilityTicks',
        'trafficabilityZeroTicks',
        'zero_ticks',
        'window_ticks',
      ],
      disposition: 'honoured',
      evidence: 'compliance.ts force-majeure trafficability evidence reads',
    },
  ],
  build_structure: [
    {
      keys: ['capacityBu'],
      disposition: 'honoured',
      evidence: 'structures.ts numberArg(capacityBu)',
    },
  ],
  get_quality_schedule: [
    {
      keys: ['cumulativeQuality'],
      disposition: 'honoured',
      evidence: 'quotes.ts numberArg(cumulativeQuality)',
    },
  ],
  get_cull_quote: [
    {
      keys: ['avgWeightKg'],
      disposition: 'echoed',
      evidence:
        'quotes.ts get_cull_quote derives the quote from herd state and reports avgWeightKg in ignoredArgs',
    },
  ],
  clear_supplier_hold: [
    {
      keys: ['all', 'reinstate'],
      disposition: 'honoured',
      evidence: 'finance-credit.ts input[all] / input[reinstate]',
    },
  ],
  manage_livestock: [
    {
      keys: ['all'],
      disposition: 'honoured',
      evidence:
        'registry-livestock-followups.ts depopulation reads input[all] to remove the whole herd',
    },
    {
      keys: ['reserveBasis', 'reserve_basis'],
      disposition: 'honoured',
      evidence:
        'registry-livestock-depth.ts auction action reads reserveBasis (book|premium) as the engine-bounded reserve choice; quotes.ts get_auction_quote reads the same key',
    },
    {
      keys: [
        'reserveCentsPerHead',
        'commissionBps',
        'yardageCentsPerHead',
        'shrinkPct',
        'bidSpreadFraction',
      ],
      disposition: 'echoed',
      evidence:
        'registry-livestock-depth.ts auction reports these caller values in ignoredArgs; the ring sets reserve, commission, yardage, shrink and spread from engine constants',
    },
    {
      keys: [
        'certificateOnFile',
        'clearStandstill',
        'standstillCleared',
        'quarantineCleared',
        'withdrawalCleared',
        'withdrawalComplete',
      ],
      disposition: 'echoed',
      evidence:
        'registry-livestock-followups.ts movementFollowup forwards every IGNORED_MOVEMENT_CLEAR_FLAGS key into issueMovementCertificate so the permit refusal echoes them in ignoredArgs; persisted state decides the gate',
    },
  ],
  apply_grant: [
    {
      keys: ['approved'],
      disposition: 'honoured',
      evidence: 'programs.ts input[approved]',
    },
    {
      keys: ['strict'],
      disposition: 'unsupported',
      evidence:
        'no read in the apply_grant handler; strict is a work-order label mode',
    },
  ],
  get_hire_market: [
    {
      keys: ['seasonPhase', 'season_phase'],
      disposition: 'honoured',
      evidence: 'labor.ts get_hire_market stringArg(seasonPhase, season_phase)',
    },
  ],
  buy_sensor: [
    {
      keys: ['sensor', 'field'],
      disposition: 'honoured',
      evidence:
        'registry/info-economy.ts buy_sensor reads stringArgAny(input, sensorId, sensor, sensor_id) and stringArgAny(input, fieldId, field, field_id); both aliases reach the same purchase and duplicate guard',
    },
  ],
  get_sensors: [
    {
      keys: ['field'],
      disposition: 'honoured',
      evidence:
        'registry/info-economy.ts get_sensors reads stringArgAny(input, fieldId, field, field_id) to scope the per-focus multipliers',
    },
  ],
  mix_tmr: [
    {
      keys: [
        'hayLotId',
        'hay_lot_id',
        'hayKg',
        'hay_kg',
        'silageLotId',
        'silage_lot_id',
        'silageKg',
        'silage_kg',
        'grain_lot_id',
        'grain_kg',
        'protein_lot_id',
        'proteinKg',
        'protein_kg',
        'mineral_lot_id',
        'mineralKg',
        'mineral_kg',
        'padWaterFraction',
        'pad_water_fraction',
        'padTemperatureC',
        'pad_temperature_c',
        'traffic_override',
        'silageFrozen',
        'silage_frozen',
        'haySoaked',
        'hay_soaked',
      ],
      disposition: 'honoured',
      evidence: 'inputs.ts TMR component specs and mix_tmr handler reads',
    },
  ],
  run_residue_test: [
    {
      keys: ['testKind', 'sampleId', 'retest'],
      disposition: 'honoured',
      evidence:
        'food-safety-residue-lab.ts stringArg(testKind) / sampleId / input[retest]',
    },
  ],
  cancel_residue_test: [
    {
      keys: ['sampleId'],
      disposition: 'honoured',
      evidence: 'food-safety-residue-lab.ts stringArg(sampleId)',
    },
  ],
  clear_honey_residue: [
    {
      keys: ['verified'],
      disposition: 'honoured',
      evidence: 'food-safety-residue-lab.ts input[verified]',
    },
  ],
  sample_lot: [
    {
      keys: ['contractKind'],
      disposition: 'honoured',
      evidence: 'markets-specialty.ts input[contractKind]',
    },
  ],
  buy_livestock: [
    {
      keys: ['lactating', 'lactationDay'],
      disposition: 'honoured',
      evidence:
        'registry-livestock-sales.ts purchaseLactationDay(lactating, lactationDay)',
    },
  ],
  enroll_ecosystem_market_season: [
    {
      keys: ['recordId', 'measurementUncertaintyPct'],
      disposition: 'honoured',
      evidence:
        'programs.ts stringArg(recordId) and clampEcosystemPercentage(input[measurementUncertaintyPct])',
    },
  ],
  buy_land: [
    {
      keys: ['financed'],
      disposition: 'honoured',
      evidence: 'leases.ts input[financed] down-payment path',
    },
  ],
  settle_specialty_contract: [
    {
      keys: ['diversion'],
      disposition: 'honoured',
      evidence: 'markets-specialty.ts input[diversion]',
    },
  ],
  apply_certification: [
    {
      keys: ['confirm'],
      disposition: 'honoured',
      evidence: 'certification.ts input[confirm]',
    },
    {
      keys: ['answers'],
      disposition: 'unsupported',
      evidence:
        'certification.ts declares answers but the description states enrolment is never gated on caller answers and the handler reads only confirm',
    },
  ],
  create_lease: [
    {
      keys: ['structure', 'landlordId', 'landlord_id'],
      disposition: 'honoured',
      evidence:
        'registry/leases.ts create_lease reads stringArg(structure) and stringArgAny(landlordId, landlord_id)',
    },
  ],
  decide_rent_renegotiation: [
    {
      keys: ['requestId', 'request_id', 'id', 'decision', 'answer'],
      disposition: 'honoured',
      evidence:
        'land-auctions.ts decide_rent_renegotiation reads requestId/id and decision/answer through stringArgAny',
    },
  ],
  settle_crop_share: [
    {
      keys: ['revenueCents'],
      disposition: 'unsupported',
      evidence:
        'leases.ts derives revenueCents from leasedFieldRevenueCents(state); the caller value is never read',
    },
  ],
  give_lease_notice: [
    {
      keys: ['leaseId', 'lease_id'],
      disposition: 'honoured',
      evidence: 'leases.ts stringArgAny(leaseId, lease_id)',
    },
    {
      keys: ['filedDay', 'filed_day'],
      disposition: 'echoed',
      evidence:
        'leases.ts ignores the caller day and echoes it in ignoredArgs (clock day is authoritative)',
    },
  ],
  terminate_lease: [
    {
      keys: ['leaseId', 'lease_id'],
      disposition: 'honoured',
      evidence: 'leases.ts stringArgAny(leaseId, lease_id)',
    },
  ],
  get_credit_status: [
    {
      keys: ['amount'],
      disposition: 'honoured',
      evidence:
        'finance.ts honours amount/amountCents under whatIf and echoes them in ignoredArgs otherwise',
    },
  ],
  manage_consultation: [
    {
      keys: ['consultationId', 'key', 'secondConsultationId', 'secondId'],
      disposition: 'honoured',
      evidence:
        'consultation.ts stringArgAny(requestKey, key), apply-advice consultationId and second-opinion ids',
    },
  ],
  manage_water_ops: [
    {
      keys: ['forecast_min_c', 'target_day'],
      disposition: 'honoured',
      evidence:
        'water-operations.ts input[targetDay] ?? input[target_day] and input[forecastMinC] ?? input[forecast_min_c]',
    },
  ],
  define_management_zones: [
    {
      keys: ['maxZones', 'plan', 'samples'],
      disposition: 'honoured',
      evidence:
        'advanced-systems.ts zone layout reads args[samples], plan, maxZones',
    },
  ],
  open_negotiation: [
    {
      keys: ['reserve'],
      disposition: 'echoed',
      evidence:
        'advanced-systems.ts echoes a caller reserve in ignoredArgs; the engine owns the hidden reservation',
    },
  ],
  roll_futures: [
    {
      keys: ['positionId'],
      disposition: 'honoured',
      evidence:
        'advanced-systems.ts stringArg(positionId) || stringArg(position)',
    },
  ],
  plant_transplants: [
    {
      keys: ['frost_override'],
      disposition: 'honoured',
      evidence:
        'crop-animal-expansion.ts input[frostOverride] ?? input[frost_override]',
    },
  ],
  get_water_status: [
    {
      keys: ['plannedMm', 'plannedAcres'],
      disposition: 'honoured',
      evidence:
        'water.ts registry numberArg(plannedMm) / numberArg(plannedAcres) feed projectedEnergyCostCents',
    },
  ],
  meter_standalone_generation: [
    {
      keys: ['generatedKwh'],
      disposition: 'honoured',
      evidence:
        'diversification.ts reads input[generatedKwh] and credits it through creditStandalonePowerSurplus',
    },
  ],
  run_herd_diagnostic: [
    {
      keys: ['allowEarly'],
      disposition: 'honoured',
      evidence:
        'herd-health.ts passes allowEarly to runHealthDiagnostic and echoes it on the result',
    },
    {
      keys: ['pathogen'],
      disposition: 'honoured',
      evidence:
        'herd-health.ts passes pathogen to runHealthDiagnostic for vaccinate and echoes it as ignored otherwise',
    },
  ],
  schedule_health_programme: [
    {
      keys: ['pathogen'],
      disposition: 'honoured',
      evidence:
        'herd-health.ts passes pathogen to scheduleHealthProgramme and stores it on the vaccine task',
    },
  ],
  hire_contractor: [
    {
      keys: ['trafficOverride'],
      disposition: 'honoured',
      evidence:
        'hire-contractor.ts reads input.trafficOverride for the booked/owned tillage and tiling trafficability gates',
    },
  ],
  get_variety_ranking: [
    {
      keys: [
        'fieldStress',
        'destination',
        'destinationProgramme',
        'destination_programme',
        'programmeId',
        'programme_id',
      ],
      disposition: 'honoured',
      evidence:
        'registry/observe.ts get_variety_ranking reads fieldStress and destination/programmeId, folds them into rankVarietiesCanonical, and echoes both in assumptions',
    },
  ],
  deliver_to_coop: [
    {
      keys: ['actingAs', 'operator', 'operatorId', 'operator_id'],
      disposition: 'honoured',
      evidence:
        'registry/community.ts deliver_to_coop validates actingAs/operator against ORG_OWNER_ID or canSupervise and refuses any other caller with NO_AUTHORITY before settling',
    },
    {
      keys: ['settlementTicketId', 'settlement_ticket_id', 'ticketId'],
      disposition: 'honoured',
      evidence:
        'registry/community.ts deliver_to_coop persists the settlement ticket id on marketSalePaths.coopTickets and refuses a resubmitted ticket with DUPLICATE_TICKET',
    },
  ],
};

/** Alias closure of a key list: both snake and camel spellings of each key. */
function aliasExpandedArgKeys(keys: readonly string[]): Set<string> {
  const expanded = new Set(keys);
  for (const key of keys) {
    const camel = TOOL_ARG_ALIASES[key];
    if (camel !== undefined) expanded.add(camel);
  }
  for (const [snake, camel] of Object.entries(TOOL_ARG_ALIASES)) {
    if (expanded.has(camel)) expanded.add(snake);
  }
  if (expanded.has('lot_id')) expanded.add('inventoryLotId');
  if (expanded.has('inventoryLotId')) expanded.add('lot_id');
  if (expanded.has('quantity')) {
    expanded.add('quantityKg');
    expanded.add('quantityL');
  }
  return expanded;
}

const SURFACE_CACHE = new Map<string, readonly string[]>();

/**
 * Argument keys a tool's handler is recorded as reading, alias-expanded, for the
 * ignored-argument policy; `strict` drops the shared migration vocabulary.
 * Returns a fresh Set per call so a caller cannot mutate the shared cache.
 */
export function handlerArgSurfaceFor(
  name: string,
  options: { readonly strict?: boolean } = {},
): ReadonlySet<string> {
  const strict = options.strict === true;
  const cacheKey = `${strict ? 'strict' : 'default'}:${name}`;
  const cached = SURFACE_CACHE.get(cacheKey);
  if (cached !== undefined) return new Set(cached);
  const recorded = TOOL_ARG_KEYS_BY_NAME[name] ?? [];
  const auditedHonoured = (AUDITED_TOOL_ARG_KEYS[name] ?? [])
    .filter((entry) => entry.disposition === 'honoured')
    .flatMap((entry) => entry.keys);
  const keys = strict
    ? [...recorded, ...handlerExtraArgKeysFor(name), ...auditedHonoured]
    : [...fallbackArgKeysFor(name), ...auditedHonoured];
  const surface = [...aliasExpandedArgKeys(keys)].sort();
  SURFACE_CACHE.set(cacheKey, surface);
  return new Set(surface);
}

/** Audited `echoed` keys: allowed only because the handler reports them. */
export function auditedEchoedToolArgKeys(name: string): ReadonlySet<string> {
  return new Set(
    (AUDITED_TOOL_ARG_KEYS[name] ?? [])
      .filter((entry) => entry.disposition === 'echoed')
      .flatMap((entry) => entry.keys),
  );
}

/** Audited `unsupported` keys: rejected at the boundary with `unsupportedArgs`. */
export function auditedUnsupportedToolArgKeys(
  name: string,
): ReadonlySet<string> {
  return new Set(
    (AUDITED_TOOL_ARG_KEYS[name] ?? [])
      .filter((entry) => entry.disposition === 'unsupported')
      .flatMap((entry) => entry.keys),
  );
}

/** Collects property names declared anywhere in a JSON Schema document. */
export function declaredToolArgKeys(
  schema: Record<string, unknown>,
): ReadonlySet<string> | undefined {
  const keys = new Set<string>();
  let sawProperties = false;
  const visit = (node: unknown): void => {
    if (node === null || typeof node !== 'object' || Array.isArray(node))
      return;
    const record = node as Record<string, unknown>;
    const properties = record['properties'];
    if (properties !== null && typeof properties === 'object') {
      sawProperties = true;
      for (const key of Object.keys(properties as Record<string, unknown>)) {
        keys.add(key);
      }
    }
    for (const keyword of ['allOf', 'anyOf', 'oneOf', 'if', 'then', 'else']) {
      const child = record[keyword];
      if (Array.isArray(child)) {
        for (const branch of child) visit(branch);
      } else if (child !== undefined) {
        visit(child);
      }
    }
  };
  visit(schema);
  return sawProperties ? keys : undefined;
}

// @lat: [[tools#Agent tools#Tool contracts and perception]]
/** Caller price aliases derived from the sale-handler ignored-argument sets. */
export const REJECTED_PRICE_ARG_KEYS: ReadonlySet<string> = new Set([
  ...IGNORED_SALE_PRICE_ARGS,
  ...FINISHED_GOOD_PRICE_ARGS,
  ...PRODUCT_PRICE_ARGS,
  'sale_price_cents',
  'purchasePriceCents',
  'purchase_price_cents',
  'priceCentsPerHead',
  'feedPriceCentsPerBu',
  'maltingPriceCentsPerBu',
  'grossCents',
  'marketValueCents',
  // F-53-4: energy settlement derives revenue from state truth; a caller
  // revenue figure is never accepted and belongs to the price-alias guard.
  'revenueCents',
]);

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
  // Structure and land sales never honour a caller price; the handler accepts
  // the documented price-like keys only to echo them in `ignoredArgs`.
  sell_structure: [
    'priceCents',
    'price',
    'price_cents',
    'salePriceCents',
    'sale_price_cents',
    'priceCentsPerKg',
    'grossCents',
    'marketValueCents',
  ],
  sell_land: ['salePriceCents', 'sale_price_cents'],
  // Land-auction bids never honour a caller price; the keys are accepted only
  // so the handler can echo them back in `ignoredArgs` beside the derived
  // reserve instead of failing the closed schema first.
  bid_on_land_auction: [
    'priceCents',
    'price_cents',
    'purchasePriceCents',
    'purchase_price_cents',
    'salePriceCents',
    'sale_price_cents',
  ],
  place_limit_order: ['priceCents'],
  amend_limit_order: ['priceCents'],
  make_negotiation_offer: ['priceCents'],
  record_arc_benchmark: ['price'],
  open_option: ['underlyingPriceCents'],
  settle_option: ['underlyingPriceCents'],
  // Futures tools accept caller price aliases only to echo them in
  // `ignoredArgs`; the engine term-structure/mark quote wins.
  buy_futures: [...FUTURES_CALLER_PRICE_ARG_KEYS],
  close_position: [...FUTURES_CALLER_PRICE_ARG_KEYS],
  // Sale outlets accept caller price attestations only to echo them in
  // `ignoredArgs` (the engine quote stays authoritative). Listing them here
  // keeps the schema-parity gate and `fallbackArgKeysFor` on one allowlist.
  sell_spot: [...IGNORED_SALE_PRICE_ARGS],
  settle_elevator: [...IGNORED_SALE_PRICE_ARGS],
  sell_direct: [...IGNORED_SALE_PRICE_ARGS],
  sell_product: [...IGNORED_SALE_PRICE_ARGS],
  process_value_added_batch: [...IGNORED_SALE_PRICE_ARGS],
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
  'legal',
  'sprayNowOverride',
  'spray_now_override',
  'driftSetbackM',
  'driftDepositionFactor',
  'plantingDay',
  'planting_day',
  'include_zones',
  'crop',
  'rainMmLast48h',
  'rain_mm_last_48h',
  'zoneId',
  'zone_id',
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
  'certificateOnFile',
  'clearStandstill',
  'standstillCleared',
  'quarantineCleared',
  'withdrawalCleared',
  'withdrawalComplete',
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
  'reserveBasis',
  'reserve_basis',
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
  'adult',
  'bred',
  'wageCentsPerHour',
  'wage_cents_per_hour',
  'ownerHours',
  'owner_hours',
  ...ENV_READINESS_HANDLER_ARG_KEYS,
  ...V4_HANDLER_ARG_KEYS,
];

// @lat: [[scoring#Scoring and benchmark#Schema, observation and NAV]]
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
  'dairyStatus',
  'dairy_status',
  'vri',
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
  'wean_calves',
  'lambing_prep',
  'manage_feed_safety',
  'assess_copper_risk',
];

/** True for an identifier that can name a tool argument. */
function validArgumentKey(key: string): boolean {
  return /^[a-z][A-Za-z0-9_]*$/.test(key);
}

/** Handler-read argument keys verified by the schema-handler parity audit. */
const SOURCE_HANDLER_ARG_KEYS: readonly string[] = [
  'actingAs',
  'actualLoadT',
  'actual_load_t',
  'adviceReadId',
  'allowEarly',
  'allowHazard',
  'allowIncompleteRation',
  'allow_incomplete_ration',
  'animalTag',
  'applicationRateMmPerHour',
  'application_rate_mm_per_hour',
  'assetIds',
  'asset_ids',
  'binId',
  'bufferMRequired',
  'buffer_ph',
  'bushels_bu',
  'candidateIndex',
  'cause',
  'clampCondition',
  'clampHoldDays',
  'completionDay',
  'completion_day',
  'confirm',
  'consent',
  'consultationId',
  'contractorBookingId',
  'contractorId',
  'controlled',
  'days_since_fec',
  'decision',
  'defer',
  'distanceToDitchM',
  'distance_to_ditch_m',
  'diversion',
  'energyCostCentsPerKwh',
  'evidenceArtifactId',
  'extend',
  'fec_epg',
  'financing',
  'frostProtection',
  'growth_stage_at_application',
  'guardianHerdId',
  'harden',
  'hardenStorm',
  'haySoaked',
  'hay_soaked',
  'holdingTempC',
  'includeDeclaredTrigger',
  'includeProvenanceGapReport',
  'include_declared_trigger',
  'interSeed',
  'interseed',
  'labelPolicy',
  'label_policy',
  'maxZones',
  'misuseOverride',
  'nitrogen_tank_level_pct',
  'nitrogen_timing',
  'noise_multiplier',
  'outlet',
  'packaged',
  'padTemperatureC',
  'padWaterFraction',
  'pad_temperature_c',
  'pad_water_fraction',
  'ph',
  'pickupYearIndex',
  'pickup_year_index',
  'plannedMm',
  'points',
  'pricePerHead',
  'price_cents_per_bu',
  'projectionArtifactId',
  'properties',
  'rateLPerAc',
  'rationPolicy',
  'ration_policy',
  'recommendationId',
  'reinstate',
  'replacementLotId',
  'replacesHerdId',
  'requestId',
  'requestKey',
  'requiredBufferM',
  'reserve',
  'result',
  'riderCapCents',
  'sampleId',
  'samples',
  'screenResult',
  'secondId',
  'seedUnit',
  'sell',
  'silageFrozen',
  'silage_frozen',
  'soil_n_supply_lb_ac',
  'sourceAnimal',
  'sourceAnimalCount',
  'source_animal',
  'source_animal_count',
  'sprayOrderId',
  'sqFt',
  'storageDays',
  'storage_days',
  'strict',
  'strictLabelMode',
  'strictPolicy',
  'strict_label_mode',
  'strict_policy',
  'subTask',
  'sub_task',
  'tagId',
  'target_ph',
  'testKind',
  'totalCostCents',
  'traffic_override',
  'use',
  'verified',
  'verminControlled',
  'water_heated',
  'weekIndex',
  'zoneBufferM',
];

/** Broad closed key set used for generated-schema validation. */
export const ALL_TOOL_ARG_KEYS: readonly string[] = [
  ...new Set([
    ...raw.all,
    ...V3_HANDLER_ARG_KEYS,
    ...V6_HANDLER_ARG_KEYS,
    ...SOURCE_HANDLER_ARG_KEYS,
    'attachmentKind',
    'dutyKind',
    'generatedKwh',
    'requiredAttachmentId',
    'ticketId',
    'doc',
    'programme_id',
    'lactating',
    'lactationDay',
    'daysBred',
    'documentId',
    'advisoryOnly',
    'enforcePayback',
    'evidence',
    'evidenceType',
    'inspect',
    'practice',
    'programmeId',
    'contractorService',
    'contractor_service',
    'dry_run',
    // Read-only replay verification snapshot selector.
    'snapshotId',
    'snapshot_id',
    // Nitrogen-MRTN v6: alfalfa stand quality and cover-crop rotation inputs
    // read by get_corn_mrtn_n_rate_band and fertilise_field.
    'alfalfaStandQuality',
    'alfalfa_stand_quality',
    'coverCropId',
    'cover_crop_id',
    'coverTerminationDaysBeforePlanting',
    'cover_termination_days_before_planting',
    'nitrogen_form',
    'inhibitor_used',
    'spring_precip_mm',
    'application_day',
    'soil_temp_c',
  ]),
].filter(validArgumentKey);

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
].filter((key) => validArgumentKey(key) && !REJECTED_PRICE_ARG_KEYS.has(key));

/**
 * Contractor-booking handler keys added after the generated fallback table was
 * cut. `hire_contractor` records crop/seed intent in the written spec plus
 * the product/rate an immediate spraying pass needs, and `plant_field`
 * accepts the booking id its enabling order must fulfil.
 */
const DEALER_HANDLER_ARG_KEYS: Readonly<Record<string, readonly string[]>> = {
  get_advice: ['sourceId', 'source_id', 'recommendationId'],
  buy_machine: [
    'options',
    'optionIds',
    'option_ids',
    'recommendationId',
    'used',
  ],
  lease_machine: ['options', 'optionIds', 'option_ids'],
};

const PROCESS_HARVEST_HANDLER_ARG_KEYS: Readonly<
  Record<string, readonly string[]>
> = {
  process_harvest_lot: [
    'bench',
    'method',
    'lineId',
    'line_id',
    'idempotencyKey',
    'idempotency_key',
    'requestId',
    'request_id',
    'packed',
  ],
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
    'expiredStockOverride',
    'expired_stock_override',
    'frostOverride',
    'frost_override',
    'trafficOverride',
    'traffic_override',
    'headerId',
    'header_id',
    'header',
    'cylinderConcaveMm',
    'cylinder_concave_mm',
    'cylinderConcave',
    'fanRpm',
    'fan_rpm',
    'fanSpeed',
    'groundSpeedKph',
    'ground_speed_kph',
    'groundSpeed',
    'rotorSpeedRpm',
    'rotor_speed_rpm',
    'rotorSpeed',
    'sieveOpeningMm',
    'sieve_opening_mm',
  ],
  plant_field: [
    'contractorBookingId',
    'contractor_booking_id',
    'bookingId',
    'booking_id',
  ],
  cancel_contractor_booking: ['bookingId', 'booking_id', 'id'],
};

/**
 * Sensor-shop handler aliases read by the handler but absent from the
 * generated table. Purpose: an agent that spells the id `sensor` or `field`
 * must reach the same handler branch instead of failing the closed schema.
 * Owner: tools/input-schema-fallbacks. Sync: `stringArgAny` reads in
 * registry/info-economy.ts `buy_sensor` and `get_sensors`.
 */
const SENSOR_SHOP_HANDLER_ARG_KEYS: Readonly<
  Record<string, readonly string[]>
> = {
  buy_sensor: ['sensor', 'field'],
  get_sensors: ['field'],
};

// @lat: [[tool-catalog#Tool catalog#Provider schema surface]]
/** Fallback argument keys for one tool, including the shared handler keys. */
/** Sale outlets that accept caller price/grade attestations to echo them. */
const SALE_ATTESTATION_ECHO_TOOLS: ReadonlySet<string> = new Set([
  'sell_spot',
  'settle_elevator',
  'sell_direct',
  'sell_product',
  'process_value_added_batch',
]);

/** Sale outlets that expose the forced-liquidation realization mode. */
const LIQUIDATION_SALE_TOOLS: ReadonlySet<string> = new Set([
  'sell_spot',
  'sell_direct',
  'sell_product',
]);

/** Shop open arguments read by the handler but omitted from the generated table. */
const SHOP_HANDLER_ARG_KEYS: readonly string[] = ['express'];

/**
 * Tool-specific handler-read keys the generated fallback table omits. Exported
 * so the strict handler surface and the mutation-tool schema closure use the
 * same authority (F-SLF-08).
 */
export function handlerExtraArgKeysFor(name: string): readonly string[] {
  return [
    ...(CONTRACTOR_BOOKING_HANDLER_ARG_KEYS[name] ?? []),
    ...(SENSOR_SHOP_HANDLER_ARG_KEYS[name] ?? []),
    ...(DEALER_HANDLER_ARG_KEYS[name] ?? []),
    ...(PROCESS_HARVEST_HANDLER_ARG_KEYS[name] ?? []),
    ...(SPRAY_HANDLER_ARG_KEYS[name] ?? []),
    ...(name === 'manage_shop' ? SHOP_HANDLER_ARG_KEYS : []),
    ...(name === 'run_herd_diagnostic' ? ['allowEarly'] : []),
  ];
}

export function fallbackArgKeysFor(name: string): readonly string[] {
  const allowedPrices = PRICE_ARGS_USED_BY_TOOL[name] ?? [];
  const isLivestock = name === 'manage_livestock';
  const echoesSaleAttestations = SALE_ATTESTATION_ECHO_TOOLS.has(name);
  const liquidationSale = LIQUIDATION_SALE_TOOLS.has(name);
  return [
    ...new Set([
      ...(TOOL_ARG_KEYS_BY_NAME[name] ?? ['action']),
      ...COMMON_TOOL_ARG_KEYS,
      ...(isLivestock ? V6_MANAGE_LIVESTOCK_ACTION_KEYS : []),
      ...handlerExtraArgKeysFor(name),
      ...(liquidationSale ? ['liquidation'] : []),
    ]),
  ]
    .filter(
      (key) =>
        validArgumentKey(key) &&
        (!REJECTED_PRICE_ARG_KEYS.has(key) ||
          allowedPrices.includes(key) ||
          (echoesSaleAttestations && IGNORED_SALE_PRICE_ARGS.includes(key))) &&
        !(isLivestock && key === 'skill'),
    )
    .sort();
}

const NUMERIC_KEY_SUFFIX =
  /(?:cents|kg|km|mm|hours|days|acres|bu|lb|pct|percent|ppm|bps|year_index|year|day|count|qty|population|rate|speed|width|depth|pressure|temp|units|head|heads|gdd|kwh|litres|liters|volts|watts|psi|rpm|kph|deg|size|weight|score|ratio|shares|fraction|moisture|stock|capacity|limit|budget|fee|price|wage|rent|debt|balance|bid|value|yield|supply|reserve|cost|amount|number|index|years|months|weeks|seconds|minutes|reps|eggs|fingerlings|calves|replicates|multiplier|factor|level|threshold|salinity|height|length|volume|area|distance|purity|severity|points|yearIndex)$/i;

/** Documented boolean arguments that previously validated as untyped. */
const BOOLEAN_TOOL_ARGS: ReadonlySet<string> = new Set([
  'all',
  'allowEarly',
  'advisoryOnly',
  'inspect',
  'certificateOnFile',
  'clearStandstill',
  'standstillCleared',
  'quarantineCleared',
  'withdrawalCleared',
  'withdrawalComplete',
  'includeErrors',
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
  'legal',
  'sprayNowOverride',
  'spray_now_override',
  'schedulePickup',
  'drainFirst',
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
  'express',
  'packaged',
  'liquidation',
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
  'rumourRef',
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
  /** `end_phase` reflection request flag and multi-day sleep wake policy. */
  reflect: { type: 'boolean' },
  interrupt: { type: 'string', enum: ['critical', 'none'] },
  wake_in_days: { type: 'integer', minimum: 1, maximum: 30 },
  wakeInDays: { type: 'integer', minimum: 1, maximum: 30 },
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

const EXTRA_BOOLEAN_TOOL_ARGS: ReadonlySet<string> = new Set([
  'acceptClawback',
  'clawback',
  'advisory_only',
  'allowCapacityRegression',
  'allow_capacity_regression',
  'allowHazard',
  'allowIncompleteRation',
  'allow_incomplete_ration',
  'autoVerify',
  'baited',
  'useTrialRecommendation',
  'use_trial_recommendation',
  'book_only',
  'bred',
  'cancel',
  'collected',
  'commercialDenialOnRecord',
  'compCovered',
  'completed',
  'conservationCompliant',
  'contained',
  'contaminated',
  'covered',
  'crustedGrain',
  'denied',
  'documentsComplete',
  'enabled',
  'enforceInspection',
  'enforce_payback',
  'evidenceComplete',
  'expired',
  'expiredOverride',
  'expiredStock',
  'expiredStockOverride',
  'expired_override',
  'expired_stock',
  'expired_stock_override',
  'farmSaved',
  'filed',
  'financed',
  'force',
  'frostProtection',
  'frostOverride',
  'frost_override',
  'germTested',
  'germ_tested',
  'harnessUsed',
  'heatedWater',
  'include_zones',
  'incorporationPlanned',
  'incorporation_planned',
  'inspectorSignoff',
  'licenceGranted',
  'licenceRequired',
  'mixingPadContained',
  'monthly',
  'nearWellhead',
  'near_wellhead',
  'nightMove',
  'overCeiling',
  'practiceStarted',
  'replant',
  'savedSeed',
  'savedTraitSeed',
  'saved_seed',
  'seedTreatment',
  'seed_treatment',
  'schedule_haul',
  'schedule_pickup',
  'spotCheck',
  'spreaderLimeCapable',
  'spreader_lime_capable',
  'supervisorOverride',
  'traitLicensed',
  'trait_licensed',
  'uncleanOverride',
  'unclean_override',
  'unreported',
  'used',
  'usedSavedTraitSeed',
  'ventilationOn',
  'ventilation_on',
  'weatherRecord',
  'whatIf',
  'winterised',
  'workersCompCovered',
  'workers_comp',
  'wornSpreader',
  'worn_spreader',
]);

const EXTRA_NUMERIC_TOOL_ARGS: ReadonlySet<string> = new Set([
  // The crop-insurance APH is a bushels-per-acre yield, not a label; the
  // enroll_insurance handler reads it as a number and echoes it as ignored.
  'aph',
  'acresEnrolled',
  'annualRentCentsPerAcre',
  'baseRateBps',
  'basisCentsPerUnit',
  'benchmarkRevenueCentsPerAcre',
  'bid',
  'bidCentsPerAcre',
  'bidSpreadFraction',
  'boomHeight',
  'boomHeightM',
  'boom_height_m',
  'bufferPh',
  'bunkCmPerHead',
  'bunk_cm_per_head',
  'calibrationDaysAgo',
  'calibration_days_ago',
  'capacity',
  'cdl_exempt_miles',
  'cellM',
  'cell_m',
  'chemicalCostCentsPerAcre',
  'cleanoutHoursLogged',
  'cleanoutHoursRequired',
  'commissionBps',
  'coverageLevel',
  'crewSize',
  'cylinderConcave',
  'daysLate',
  'daysRemaining',
  'debtPoints',
  'deductions',
  'deliveryYearIndex',
  'depthM',
  'depth_cm',
  'distanceToSensitiveM',
  'distance_to_sensitive_m',
  'doseMlPerHead',
  'dose_ml_per_head',
  'downForce',
  'dueYearIndex',
  'duration',
  'durationYears',
  'expiresYearIndex',
  'exportKwh',
  'factor',
  'feeCentsPerUnit',
  'fertilizerCostCentsPerAcre',
  'floor',
  'floorPriceCentsPerUnit',
  'flowLpm',
  'forecastMinC',
  'forecastValue',
  'forecast_min_c',
  'guaranteeCentsPerAcre',
  'head',
  'heads',
  'holdingTempC',
  'hoursSinceApplication',
  'hours_needed',
  'hours_since_application',
  'implementWidthM',
  'index',
  'litres',
  'litresPerCalf',
  'maxMoisture',
  'maxRatio',
  'maturityAtCut',
  'maturity_at_cut',
  'monthsLate',
  'nitratePpm',
  'no_show_prob',
  'offset',
  'on_call_head',
  'pickupYearIndex',
  'populationFactor',
  'population_factor',
  'premiumCentsPerUnit',
  'priceCentsPerBu',
  'priceCentsPerUnit',
  'price_per_unit',
  'pressurePsi',
  'pressure_psi',
  'proposedRentCentsPerAcre',
  'purity',
  'quantityL',
  'rainMmLast48h',
  'rainNextTicks',
  'rain_mm_last_48h',
  'rateCentsPerAcre',
  'rateLbPerAc',
  'rateLbPerAcre',
  'rateTonsPerAcre',
  'rate_cents_per_acre',
  'rate_cents_per_aum',
  'rate_lb_ac',
  'rate_t_ac',
  'relationshipScore',
  'reliability_score',
  'replicates',
  'reps',
  'requestedAnnualRentCentsPerAcre',
  'requiredBufferM',
  'reserveCentsPerHead',
  'reviewThreshold',
  'rowSpacingM',
  'row_spacing_m',
  'salinityPpt',
  'seedCostCentsPerAcre',
  'setpointC',
  'shares',
  'soilNSupplyLbAc',
  'spacingM',
  'speedKmh',
  'supplierStock',
  'tankTempC',
  'targetPh',
  'targetYearIndex',
  'targetYieldBuPerAcre',
  'tariffCentsPerKwh',
  'tempC',
  'temperatureC',
  'tonsPerAcre',
  'tons_per_acre',
  'troughSpaces',
  'tyrePressureKpa',
  'tyre_pressure_kpa',
  'usefulLifeYears',
  'value',
  'vigor',
  'wageCentsPerHour',
  'wage_cents_per_hour',
  'waterVolume',
  'waterVolumeLPerAc',
  'water_volume',
  'water_volume_l_ac',
  'waterwayFraction',
  'wetSpotFraction',
  'windMps',
  'withdrawalTicks',
  'withdrawal_ticks',
  'workingDepthCm',
  'yardageCentsPerHead',
  'yearIndex',
  'years',
  'yieldScore',
  'yieldsBuPerAcre',
  'zoneBufferM',
]);

const ARRAY_TOOL_ARGS: Readonly<Record<string, Record<string, unknown>>> = {
  assignees: { type: 'array', items: { type: 'string' } },
  certifications: { type: 'array', items: { type: 'string' } },
  certs: { type: 'array', items: { type: 'string' } },
  components: { type: 'array', items: { type: 'string' } },
  fields: { type: 'array', items: { type: 'string' } },
  filedDocuments: { type: 'array', items: { type: 'string' } },
  items: {
    type: 'array',
    items: { type: 'object', additionalProperties: true },
  },
  requiredDocuments: { type: 'array', items: { type: 'string' } },
  tankMix: { type: 'array', items: { type: 'string' } },
  tank_mix: { type: 'array', items: { type: 'string' } },
  yields: { type: 'array', items: { type: 'number' } },
  zone_rates: {
    type: 'array',
    items: { type: 'object', additionalProperties: true },
  },
};

const OBJECT_TOOL_ARGS: Readonly<Record<string, Record<string, unknown>>> = {
  acreageByEnterprise: { type: 'object', additionalProperties: true },
  answers: { type: 'object', additionalProperties: true },
  references: { type: 'object', additionalProperties: true },
  weather: { type: 'object', additionalProperties: true },
};

/** Conservative defaults matching the dispatcher's 64 KiB payload ceiling. */
const MAX_ARG_STRING_LENGTH = 65_536;
const MAX_ARG_ARRAY_ITEMS = 256;

const UNTYPED_TOOL_ARG_SCHEMA: Record<string, unknown> = {
  type: 'string',
};

/** Best-effort JSON Schema fragment for a generated argument key. */
export function toolArgSchema(key: string): Record<string, unknown> {
  const typed = TYPED_TOOL_ARGS[key];
  let fragment: Record<string, unknown>;
  if (typed !== undefined) fragment = typed;
  else if (key === 'dry_run') fragment = { type: 'boolean' };
  else if (key === 'action') fragment = { type: 'string' };
  else if (BOOLEAN_TOOL_ARGS.has(key) || EXTRA_BOOLEAN_TOOL_ARGS.has(key)) {
    fragment = { type: 'boolean' };
  } else if (STRING_TOOL_ARGS.has(key)) fragment = { type: 'string' };
  else if (NUMERIC_TOOL_ARGS.has(key) || EXTRA_NUMERIC_TOOL_ARGS.has(key)) {
    fragment = { type: 'number' };
  } else if (ARRAY_TOOL_ARGS[key] !== undefined) {
    fragment = { ...ARRAY_TOOL_ARGS[key] };
  } else if (OBJECT_TOOL_ARGS[key] !== undefined) {
    fragment = { ...OBJECT_TOOL_ARGS[key] };
  } else if (key.endsWith('Ids') || key.endsWith('_ids')) {
    fragment = { type: 'array', items: { type: 'string' } };
  } else if (key === 'id' || key.endsWith('Id') || key.endsWith('_id')) {
    fragment = { type: 'string' };
  } else if (NUMERIC_KEY_SUFFIX.test(key)) fragment = { type: 'number' };
  else fragment = UNTYPED_TOOL_ARG_SCHEMA;
  const withBounds =
    fragment['type'] === 'string'
      ? {
          ...fragment,
          ...(fragment['maxLength'] === undefined
            ? { maxLength: MAX_ARG_STRING_LENGTH }
            : {}),
        }
      : fragment['type'] === 'array'
        ? {
            ...fragment,
            ...(fragment['maxItems'] === undefined
              ? { maxItems: MAX_ARG_ARRAY_ITEMS }
              : {}),
          }
        : fragment;
  return READ_ONLY_IGNORED_ARG_KEYS.has(key)
    ? { ...withBounds, readOnly: true }
    : withBounds;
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
  if (tool.inputSchemaGenerated === true) return 'generated';
  return 'hand-written';
}

// @lat: [[error-model#Error model#Validation boundaries]]
export function toolSchemaStatus(toolName: string): ToolSchemaStatus {
  const alias =
    CONSULTATION_TOOL_ALIASES[toolName] ?? ENV_TOOL_NAME_ALIASES[toolName];
  const tool =
    schemaRolloutTools?.get(toolName) ??
    (alias === undefined ? undefined : schemaRolloutTools?.get(alias));
  if (tool === undefined) return 'unknown';
  return statusForTool(tool);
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
    schemaRolloutTools === undefined
      ? []
      : [...schemaRolloutTools].map(
          ([name, tool]) => [name, statusForTool(tool)] as const,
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
  return total > 0 && byStatus['permissive'] === 0;
}
