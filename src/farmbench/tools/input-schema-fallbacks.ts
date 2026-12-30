/** Generated closed fallback argument keys per registered tool (B-03 bridge).
 *
 * The large data lives in the adjacent minified JSON so the TypeScript module
 * stays small and reviewable. Regenerate both together with the tool-schema
 * migration script; explicit hand-written schemas remain the typed contract.
 */
import { IGNORED_SALE_PRICE_ARGS } from '../engine/markets.ts';
import raw from './input-schema-fallbacks.json' with { type: 'json' };
import { PRODUCT_PRICE_ARGS } from './livestock/registry-livestock-sales.ts';
import { CONSULTATION_TOOL_ALIASES } from './registry/consultation.ts';
import { FINISHED_GOOD_PRICE_ARGS } from './registry/markets.ts';
import type { ToolDefinition } from './registry-types.ts';
import { TOOL_ARG_ALIASES } from './registry-types.ts';

// @lat: [[tool-domains#Tool domains#Schema fallbacks]]
export const ENV_TOOL_NAME_ALIASES: Readonly<Record<string, string>> = {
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
 * Handler aliases that provider-facing closed schemas must admit even though the
 * generated table recorded only one spelling; every key is read by a handler.
 */
const CROSSFIX_HANDLER_ARG_KEYS: Readonly<Record<string, readonly string[]>> = {
  manage_livestock: ['herdId', 'method'],
  buy_water_right: ['sourceId', 'source_id', 'source'],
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
  ],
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
  roll_forward_contract: ['positionId', 'position', 'side'],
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
  dispose_expired_finished_good: ['lotId', 'lot_id'],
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

/** Automation arguments read by the set_automation handler. */
const AUTOMATION_HANDLER_ARG_KEYS: Readonly<Record<string, readonly string[]>> =
  {
    set_automation: ['assetId'],
  };

/** Sale arguments read by the direct and florist-demand handlers. */
const SALE_HANDLER_ARG_KEYS: Readonly<Record<string, readonly string[]>> = {
  sell_direct: ['crop', 'quantity', 'qty', 'lotId'],
  settle_florist_demand: ['cropId', 'quantity'],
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
  ],
  send_to_processing: ['pickupYearIndex', 'pickup_year_index'],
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

/** Observed closed argument surface per tool. */
export const TOOL_ARG_KEYS_BY_NAME: Readonly<
  Record<string, readonly string[]>
> = {
  ...raw.tools,
  // `configure_root_store` reads the holding-temperature alias, which the
  // generated description vocabulary does not name.
  configure_root_store: ['holdingTempC', 'temperatureC'],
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
          ...WATER_ACTION_ARG_KEYS,
        ]),
      ],
    ]),
  ),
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
      keys: ['header'],
      disposition: 'honoured',
      evidence:
        'registry-work-order-harvest.ts stringArgAny(headerId, header_id, header)',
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
      disposition: 'honoured',
      evidence: 'quotes.ts numberArg(avgWeightKg)',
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
      keys: ['testKind', 'sampleId'],
      disposition: 'honoured',
      evidence: 'food-safety-residue-lab.ts stringArg(testKind) / sampleId',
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
  open_option: [
    {
      keys: ['floorPriceCentsPerUnit'],
      disposition: 'echoed',
      evidence:
        'advanced-systems.ts echoes a plain option floor in ignoredArgs; only structured marketing products use it',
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

const SURFACE_CACHE = new Map<string, ReadonlySet<string>>();

/**
 * Argument keys a tool's handler is recorded as reading, alias-expanded, for the
 * ignored-argument policy; `strict` drops the shared migration vocabulary.
 */
export function handlerArgSurfaceFor(
  name: string,
  options: { readonly strict?: boolean } = {},
): ReadonlySet<string> {
  const strict = options.strict === true;
  const cacheKey = `${strict ? 'strict' : 'default'}:${name}`;
  const cached = SURFACE_CACHE.get(cacheKey);
  if (cached !== undefined) return cached;
  const recorded = TOOL_ARG_KEYS_BY_NAME[name] ?? [];
  const auditedHonoured = (AUDITED_TOOL_ARG_KEYS[name] ?? [])
    .filter((entry) => entry.disposition === 'honoured')
    .flatMap((entry) => entry.keys);
  const keys = strict
    ? [...recorded, ...auditedHonoured]
    : [...fallbackArgKeysFor(name), ...auditedHonoured];
  const surface = new Set(aliasExpandedArgKeys(keys));
  SURFACE_CACHE.set(cacheKey, surface);
  return surface;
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
  'priceCentsPerHead',
  'feedPriceCentsPerBu',
  'maltingPriceCentsPerBu',
  'grossCents',
  'marketValueCents',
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
  place_limit_order: ['priceCents'],
  amend_limit_order: ['priceCents'],
  make_negotiation_offer: ['priceCents'],
  record_arc_benchmark: ['price'],
  open_option: ['underlyingPriceCents'],
  settle_option: ['underlyingPriceCents'],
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
  buy_machine: [
    'options',
    'optionIds',
    'option_ids',
    'recommendationId',
    'used',
  ],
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

// @lat: [[tool-catalog#Tool catalog#Provider schema surface]]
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
