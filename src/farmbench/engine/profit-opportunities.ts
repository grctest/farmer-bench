/** Publicly visible profit levers shared by observations and the discovery tool. */

import type { UnknownRecord } from 'type-fest';
import { pollinationSensitivity } from './bees.ts';
import { certificationStatusFromState } from './certifications.ts';
import { ecosystemCreditsSettled } from './ecosystem-markets.ts';
import { validateRegisteredToolReference } from './enabling-tool-integrity.ts';
import { isForageCropId } from './forage.ts';
import { coverTerminationReady, RUMINANT_SPECIES } from './intercropping.ts';
import { adviceSignalFresh } from './market-advice.ts';
import type { FarmState } from './state/types.ts';

// @lat: [[enterprise-economics#Enterprise economics#Diversified enterprises]]
/** A revenue or cost-saving lever with its prerequisite tool name. */
export interface ProfitOpportunity {
  readonly id: string;
  readonly label: string;
  readonly tool: string;
  readonly requires: string;
  /** Concrete action hint when the lever needs a specific tool invocation. */
  readonly enablingTool?: string;
}

// @lat: [[enterprise-economics#Enterprise economics#Final energy settlement guards#Profit opportunity discovery]]
/** Closed catalog of levers an agent may act on, never hidden truth. */
export const PROFIT_OPPORTUNITIES: readonly ProfitOpportunity[] = [
  {
    id: 'crop',
    label: 'Plant a crop',
    tool: 'plant_field',
    requires: 'a field',
  },
  {
    id: 'value_added_line',
    label: 'Build a line',
    tool: 'build_processing_line',
    requires: 'capital + lot',
  },
  {
    id: 'value_added_batch',
    label: 'Process a raw lot into a graded finished good',
    tool: 'process_value_added_batch',
    requires: 'an owned processing line and a raw kg lot',
  },
  {
    id: 'direct_sale',
    label: 'Sell direct/CSA',
    tool: 'sell_direct',
    requires: 'a lot',
  },
  {
    id: 'specialty_sale',
    label: 'Settle a specialty contract against a finished lot',
    tool: 'settle_specialty_contract',
    requires: 'a specialty contract and a matching lot',
  },
  {
    id: 'forage',
    label: 'Mow, bale and sell a forage crop',
    tool: 'manage_forage',
    requires: 'a forage stand',
  },
  {
    id: 'perennial',
    label: 'Establish orchard',
    tool: 'establish_perennial_block',
    requires: 'capital + field',
  },
  {
    id: 'storage',
    label: 'Store and grade root crops',
    tool: 'store_root_crop',
    requires: 'a harvested lot',
  },
  {
    id: 'terminate_intercrop',
    label: 'Terminate a cover crop to bank nitrogen',
    tool: 'terminate_intercrop',
    requires: 'a mature standing cover/intercrop',
  },
  {
    id: 'graze_cover_crop',
    label: 'Graze a mature cover with a ruminant herd',
    tool: 'graze_cover_crop',
    requires: 'a mature standing cover/intercrop and a ruminant herd',
  },
  {
    id: 'protected_structure',
    label: 'Build a protected structure over a field',
    tool: 'build_protected_structure',
    requires: 'capital + a field',
  },
  {
    id: 'greenhouse',
    label: 'Manage greenhouse climate and beneficials',
    tool: 'manage_greenhouse',
    requires: 'a protected structure',
    enablingTool: 'manage_greenhouse action=enable',
  },
  {
    id: 'postharvest_line',
    label: 'Add a postharvest grading line',
    tool: 'build_postharvest_line',
    requires: 'capital and a raw lot',
  },
  {
    id: 'soil_test',
    label: 'Sample soil to author management zones and a variable-rate plan',
    tool: 'soil_test',
    requires: 'cash and a field',
  },
  {
    id: 'precision',
    label: 'Buy imagery and apply a prescription',
    tool: 'order_imagery',
    requires: 'cash and a field',
  },
  {
    id: 'beneficials',
    label: 'Release beneficial insects',
    tool: 'release_beneficials',
    requires: 'cash and a field',
  },
  {
    id: 'programs',
    label:
      'Apply for a government program (rates provisional; some may pay $0)',
    tool: 'apply_grant',
    requires: 'filed documents',
  },
  {
    id: 'plan',
    label: 'File a whole-farm budget and variance',
    tool: 'record_farm_plan',
    requires: 'none',
  },
  {
    id: 'tax',
    label: 'Pay estimated tax or file the annual return',
    tool: 'pay_estimated_tax',
    requires: 'measured ledger income and an unfiled quarter',
  },
  {
    id: 'herd',
    label: 'Feed, water and sell herd products',
    tool: 'manage_livestock',
    requires: 'an owned herd',
  },
  {
    id: 'bees',
    label: 'Manage hives and sell honey',
    tool: 'manage_bees',
    requires: 'an apiary',
  },
  {
    id: 'pollination_contract',
    label: 'Review pollination offers and rent your colonies out for bloom',
    tool: 'manage_bees',
    requires: 'a pollination-sensitive stand and farm colonies',
  },
  {
    id: 'dairy',
    label: 'Feed, collect and sell milk',
    tool: 'manage_livestock',
    requires: 'a dairy herd',
  },
  {
    id: 'livestock_processing',
    label: 'Process or send cull and market stock to processing',
    tool: 'send_to_processing',
    requires: 'a market-ready herd and a processor slot',
  },
  {
    id: 'poultry',
    label: 'Raise layers or broilers and sell eggs or meat',
    tool: 'manage_poultry',
    requires: 'a poultry flock',
  },
  {
    id: 'wool',
    label: 'Shear and sell wool',
    tool: 'shear_wool',
    requires: 'a sheep flock',
  },
  {
    id: 'health',
    label: 'Schedule preventive herd health',
    tool: 'schedule_health_programme',
    requires: 'an owned herd',
  },
  {
    id: 'processing',
    label: 'Add a value-added processing line',
    tool: 'build_processing_line',
    requires: 'capital and raw lots',
  },
  {
    id: 'agritourism',
    label: 'Host a paying season event',
    tool: 'offer_agritourism',
    requires: 'non-crop cover above 20 heads',
  },
  {
    id: 'energy',
    label: 'Convert a field to energy contracts',
    tool: 'convert_field_to_energy',
    requires: 'capital and a field',
  },
  {
    id: 'digester',
    label: 'Build a digester and sell biogas',
    tool: 'build_digester',
    requires: 'a qualifying herd',
  },
  {
    id: 'land_enterprise',
    label: 'Enroll land in a conservation or hunting lease',
    tool: 'enroll_land_enterprise',
    requires: 'eligible acres',
  },
  {
    id: 'automation',
    label: 'Buy a labour-saving automation asset',
    tool: 'buy_automation',
    requires: 'capital and enterprise scale',
  },
  {
    id: 'bootstrap_herd',
    label: 'Buy your first herd or flock',
    tool: 'buy_livestock',
    requires: 'cash for stock',
  },
  {
    id: 'bootstrap_crew',
    label: 'Hire your first worker',
    tool: 'hire_worker',
    requires: 'cash for wages',
  },
  {
    id: 'bootstrap_land',
    label: 'Buy additional farmland',
    tool: 'buy_land',
    requires: 'cash and an offered parcel',
  },
  {
    id: 'bootstrap_machine',
    label: 'Buy additional machinery',
    tool: 'buy_machine',
    requires: 'cash and an offered machine',
  },
  {
    id: 'risk_crop_policy',
    label: 'Enrol a crop insurance policy',
    tool: 'enroll_insurance',
    requires: 'an insurable field and cash for premium',
  },
  {
    id: 'risk_noncrop_policy',
    label: 'Enrol non-crop liability cover',
    tool: 'enroll_non_crop_policy',
    requires: 'cash for premium',
  },
  {
    id: 'risk_loss_claim',
    label: 'File a timely crop loss claim',
    tool: 'report_crop_loss',
    requires: 'an active policy and a recorded loss event',
  },
  {
    id: 'risk_disaster_aid',
    label:
      'Claim feed or grazing disaster aid (rates provisional; some pay $0)',
    tool: 'claim_disaster_aid',
    requires: 'an active eligible disaster event',
  },
  {
    id: 'coop_capital',
    label: 'Join the co-op and build equity',
    tool: 'join_coop',
    requires: 'cash for a membership share',
  },
  {
    id: 'contract_sale',
    label: 'Lock a forward or HTA marketing contract',
    tool: 'sign_marketing_contract',
    requires: 'a buyer and a delivery window',
  },
  {
    id: 'hedge_futures',
    label: 'Hedge price with a futures position',
    tool: 'buy_futures',
    requires: 'cash for margin',
  },
  {
    id: 'negotiation',
    label: 'Negotiate a priced sale with a buyer',
    tool: 'open_negotiation',
    requires: 'a lot or standing crop to price',
  },
  {
    id: 'market_rhythm',
    label: 'Opt into scheduled market report days',
    tool: 'manage_markets',
    requires: 'an active market seam',
  },
  {
    id: 'custom_work',
    label: 'Record custom-hire ancillary income',
    tool: 'record_ancillary_income',
    requires: 'a completed neighbour job',
  },
  {
    id: 'custom_capacity',
    label: 'Record a contractor booking (no grain movement)',
    tool: 'hire_contractor',
    requires:
      'cash and an available contractor week; deliver separately via scheduleHaul/haul_load/sell_spot',
  },
  {
    id: 'pond',
    label: 'Build and harvest a fish pond',
    tool: 'build_fish_pond',
    requires: 'cash for pond capital',
  },
  {
    id: 'sell_spot',
    label:
      'Sell a graded lot at the engine spot quote (reputation/grade adjusted)',
    tool: 'sell_spot',
    requires: 'a saleable graded lot and an engine quote',
  },
  {
    id: 'settle_elevator',
    label:
      'Settle a hauled lot into elevator storage against the reconciled ticket (grade, shrink, dockage and standing paid once)',
    tool: 'settle_elevator',
    requires:
      'a hauled lot at the elevator; book and activate with haul_load first',
    enablingTool: 'haul_load',
  },
  {
    id: 'advice_sale',
    label:
      'Sell a graded lot using a delivered analyst signal as the decision basis',
    tool: 'sell_spot',
    requires: 'a fresh delivered analyst signal and a saleable graded lot',
  },
  {
    id: 'sell_structure',
    label: 'Sell a fixed asset (structure) at the engine basis quote',
    tool: 'sell_structure',
    requires: 'an owned structure with a recorded cost basis',
  },
  {
    id: 'sell_power_export',
    label: 'Settle metered power exports at the engine tariff',
    tool: 'settle_energy_contracts',
    requires: 'metered export kWh and a grid connection',
  },
  {
    id: 'sell_ecosystem_credits',
    label: 'Settle verified ecosystem credits at the program quote',
    tool: 'settle_ecosystem_credits',
    requires: 'verified ecosystem credits',
  },
  {
    id: 'sell_forage_byproduct',
    label: 'Sell forage, seed or a marketable byproduct',
    tool: 'sell_forage',
    requires: 'a forage stand, seed lot or marketable byproduct',
  },
  {
    id: 'sell_specialty_ip',
    label:
      'Settle a specialty or identity-preserved sale against a signed contract',
    tool: 'settle_specialty_contract',
    requires: 'an IP/specialty lot and a signed contract',
  },
  {
    id: 'sell_certified_produce',
    label: 'Sell certified/welfare produce into a premium channel',
    tool: 'sell_direct',
    requires:
      'a current certification or welfare credential and a saleable lot',
  },
  {
    id: 'sell_direct_channel',
    label: 'Sell into a direct/CSA channel at the published premium',
    tool: 'sell_direct',
    requires: 'a direct channel with capacity and a saleable lot',
  },
  {
    id: 'sell_cull',
    label: 'Sell a cull or market-ready animal at the engine quote',
    tool: 'send_to_processing',
    requires: 'a cull-class or market-ready herd and a processor slot',
  },
  {
    id: 'paid_weather_service',
    label: 'Buy premium weather advice (18,000¢/year, 2,000¢/visit)',
    tool: 'subscribe',
    requires: 'cash and an information-network seam',
  },
  {
    id: 'safety_training',
    label: 'Train a worker for a safety certification',
    tool: 'train_worker',
    requires: 'an employed worker without a livestock_safety certification',
    enablingTool: 'train_worker',
  },
  {
    id: 'buy_ppe',
    label: 'Buy PPE to restore safe work capacity',
    tool: 'buy_ppe',
    requires: 'low or empty persisted PPE stock',
  },
];

const AVAILABILITY_CASE_IDS: ReadonlySet<string> = new Set([
  'crop',
  'value_added_line',
  'value_added_batch',
  'direct_sale',
  'specialty_sale',
  'forage',
  'perennial',
  'storage',
  'terminate_intercrop',
  'graze_cover_crop',
  'protected_structure',
  'greenhouse',
  'postharvest_line',
  'soil_test',
  'precision',
  'beneficials',
  'programs',
  'plan',
  'tax',
  'herd',
  'bees',
  'pollination_contract',
  'dairy',
  'livestock_processing',
  'poultry',
  'wool',
  'health',
  'processing',
  'agritourism',
  'energy',
  'digester',
  'land_enterprise',
  'automation',
  'bootstrap_herd',
  'bootstrap_crew',
  'bootstrap_land',
  'bootstrap_machine',
  'risk_crop_policy',
  'risk_noncrop_policy',
  'risk_loss_claim',
  'risk_disaster_aid',
  'coop_capital',
  'contract_sale',
  'hedge_futures',
  'negotiation',
  'market_rhythm',
  'custom_work',
  'custom_capacity',
  'pond',
  'sell_spot',
  'settle_elevator',
  'advice_sale',
  'sell_structure',
  'sell_power_export',
  'sell_ecosystem_credits',
  'sell_forage_byproduct',
  'sell_specialty_ip',
  'sell_certified_produce',
  'sell_direct_channel',
  'sell_cull',
  'paid_weather_service',
  'safety_training',
  'buy_ppe',
]);

// @lat: [[runner-scripts#Scripted runs and runners#Quality and disclosure helpers]]
export function assertOpportunityAvailabilityCoverage(
  ids: readonly string[] = PROFIT_OPPORTUNITIES.map(
    (opportunity) => opportunity.id,
  ),
): void {
  const missing = ids.filter((id) => !AVAILABILITY_CASE_IDS.has(id));
  if (missing.length > 0) {
    throw new TypeError(
      `opportunity availability missing cases: ${missing.join(', ')}`,
    );
  }
  const stale = [...AVAILABILITY_CASE_IDS].filter((id) => !ids.includes(id));
  if (stale.length > 0) {
    throw new TypeError(
      `opportunity availability stale cases: ${stale.join(', ')}`,
    );
  }
}

assertOpportunityAvailabilityCoverage();

function opportunityAvailable(
  opportunity: ProfitOpportunity,
  state: FarmState,
  options: { readonly strictAvailability?: boolean } = {},
): boolean {
  switch (opportunity.id) {
    case 'crop':
      return state.fields.some((field) => field.energyUse === undefined);
    case 'value_added_line':
      return state.finance.cashCents > 0;
    case 'value_added_batch':
      return (state.extendedSystems?.valueAdded?.lines.length ?? 0) > 0;
    case 'direct_sale':
      return state.inventory.length > 0;
    case 'specialty_sale':
      return state.inventory.some(
        (lot) =>
          lot.id.startsWith('VAL-LOT-') ||
          lot.grade === 'malting' ||
          (lot as { programmeId?: string }).programmeId !== undefined ||
          (lot as { contractId?: string }).contractId !== undefined ||
          (typeof lot.productId === 'string' &&
            lot.productId.includes('barley')),
      );
    case 'forage':
      return state.fields.some(
        (field) =>
          field.cropStand !== undefined &&
          isForageCropId(field.cropStand.cropId),
      );
    case 'perennial':
      return state.fields.length > 0 && state.finance.cashCents > 0;
    case 'terminate_intercrop':
      return state.fields.some((field) =>
        coverTerminationReady(field, state.clock),
      );
    case 'graze_cover_crop':
      return (
        state.fields.some((field) =>
          coverTerminationReady(field, state.clock),
        ) &&
        state.livestock.some((herd) => RUMINANT_SPECIES.has(herd.speciesId))
      );
    case 'protected_structure':
    case 'postharvest_line':
      return state.fields.length > 0 && state.finance.cashCents > 0;
    case 'greenhouse':
      return state.fields.some(
        (field) =>
          field.greenhouseClimate !== undefined ||
          field.protectedStructure !== undefined,
      );
    case 'herd':
    case 'health':
      return state.livestock.length > 0;
    case 'bees':
      return state.apiary.length > 0;
    case 'pollination_contract':
      return (
        (state.neighbours ?? []).some(
          (neighbour) => neighbour.kind === 'beekeeper',
        ) &&
        state.fields.some(
          (field) =>
            field.cropStand !== undefined &&
            pollinationSensitivity(field.cropStand.cropId) > 0,
        )
      );
    case 'dairy':
      return state.livestock.some((herd) => herd.speciesId === 'dairy_cow');
    case 'poultry':
      return state.livestock.some(
        (herd) => herd.speciesId === 'layer' || herd.speciesId === 'broiler',
      );
    case 'wool':
      return state.livestock.some((herd) => herd.speciesId === 'sheep');
    case 'livestock_processing':
      return state.livestock.length > 0;
    case 'agritourism':
    case 'digester':
      return state.livestock.length > 0 || state.fields.length > 0;
    case 'energy':
      // A lever is only available when `convert_field_to_energy` would accept
      // at least one field. A hosted lease needs no capital, so cash is not a
      // gate; crop, enterprise, perennial, pasture, intercrop and aquaculture
      // occupancy are the same blocks the engine enforces.
      return state.fields.some(
        (field) =>
          field.energyUse === undefined &&
          field.cropStand === undefined &&
          field.enterpriseUse === undefined &&
          field.perennialBlock === undefined &&
          field.protectedStructure === undefined &&
          (field.pastureAcres ?? 0) <= 0 &&
          !(
            field.intercrop !== undefined &&
            field.intercrop.terminatedYearIndex === undefined
          ) &&
          !(state.extendedSystems?.aquaculture?.ponds ?? []).some(
            (pond) => pond.fieldId === field.id,
          ),
      );
    case 'land_enterprise':
      return state.fields.length > 0;
    case 'processing':
    case 'automation':
      return state.finance.cashCents > 0;
    case 'bootstrap_herd':
    case 'bootstrap_crew':
    case 'bootstrap_land':
    case 'bootstrap_machine':
    case 'coop_capital':
    case 'custom_work':
    case 'custom_capacity':
      return state.finance.cashCents > 0;
    case 'risk_crop_policy':
    case 'risk_noncrop_policy':
      return state.fields.length > 0 && state.finance.cashCents > 0;
    case 'risk_loss_claim':
      return (state.insurance?.policies.length ?? 0) > 0;
    case 'risk_disaster_aid':
      return state.events.length > 0;
    case 'contract_sale':
    case 'hedge_futures':
    case 'negotiation':
      return state.fields.length > 0;
    case 'market_rhythm':
      return state.market !== undefined;
    case 'pond':
      return state.fields.length > 0 && state.finance.cashCents > 0;
    case 'sell_spot':
      return state.inventory.some((lot) => lot.quantity > 0);
    case 'settle_elevator':
      return state.inventory.some(
        (lot) => lot.quantity > 0 && lot.storageStructureId === 'elevator',
      );
    case 'advice_sale': {
      const signal = state.extendedSystems?.infoNetwork?.lastPriceSignal;
      return (
        signal !== undefined &&
        adviceSignalFresh(signal, {
          yearIndex: state.clock.yearIndex,
          day: state.clock.day,
        }) &&
        state.inventory.some((lot) => lot.quantity > 0)
      );
    }
    case 'sell_structure':
      return (
        state.land.parcels.some((parcel) => parcel.tenure === 'owned') ||
        (state.structures ?? []).some(
          (structure) => structure.resaleValueCents > 0,
        )
      );
    case 'sell_power_export':
      return (
        (state.extendedSystems?.power?.exportMeterKwh ?? 0) > 0 ||
        (state.extendedSystems?.diversified?.energySites.length ?? 0) > 0 ||
        (state.extendedSystems?.diversified?.digesters.length ?? 0) > 0
      );
    case 'sell_ecosystem_credits':
      return (state.ecosystemMarkets?.records ?? []).some(
        (record) =>
          record.status === 'verified' &&
          (record.creditsIssued ?? 0) > 0 &&
          // A settled record must not keep occupying the opportunity slot.
          !ecosystemCreditsSettled(record),
      );
    case 'sell_forage_byproduct':
      return (
        state.fields.some(
          (field) =>
            field.cropStand !== undefined &&
            isForageCropId(field.cropStand.cropId),
        ) ||
        state.inventory.some(
          (lot) =>
            lot.seedLotId !== undefined ||
            lot.productId.startsWith('BYPRODUCT-') ||
            lot.productId.startsWith('SEED-') ||
            // Baled hay and silage are forage byproducts too: a stored lot with
            // no stand left must still make the sale lever discoverable.
            lot.productId === 'hay' ||
            lot.productId === 'silage',
        )
      );
    case 'sell_specialty_ip':
      return (
        (state.extendedSystems?.specialtyContracts?.contracts ?? 0) > 0 ||
        state.inventory.some(
          (lot) =>
            (lot as { programmeId?: string }).programmeId !== undefined ||
            lot.grade === 'malting' ||
            lot.id.startsWith('VAL-LOT-'),
        ) ||
        (state.programsState?.applications ?? []).some((entry) =>
          entry.startsWith('specialty_contract:'),
        )
      );
    case 'sell_certified_produce':
      return (
        (state.extendedSystems?.certifications?.applications ?? []).some(
          (application) =>
            certificationStatusFromState(application, state.clock) ===
            'certified',
        ) && state.inventory.length > 0
      );
    case 'sell_direct_channel':
      return (
        state.inventory.length > 0 &&
        (state.market !== undefined ||
          state.extendedSystems?.marketSalePaths !== undefined)
      );
    case 'sell_cull':
      return state.livestock.length > 0;
    case 'paid_weather_service':
      return state.extendedSystems?.infoNetwork !== undefined;
    case 'safety_training':
      return (state.labour?.workers ?? []).some(
        (worker) =>
          worker.employed &&
          !(worker.certifications ?? []).includes('livestock_safety'),
      );
    case 'buy_ppe':
      return (
        (state.extendedSystems?.labourCompliance?.ppe ?? []).reduce(
          (total, line) => total + Math.max(0, line.quantity),
          0,
        ) <= 0
      );
    case 'storage':
      return options.strictAvailability !== true || state.inventory.length > 0;
    case 'soil_test':
    case 'precision':
    case 'beneficials':
      return (
        options.strictAvailability !== true ||
        (state.fields.length > 0 && state.finance.cashCents > 0)
      );
    case 'programs':
      return (
        options.strictAvailability !== true ||
        (state.programsState?.applications ?? []).length > 0
      );
    case 'plan':
      return true;
    case 'tax':
      return (
        options.strictAvailability !== true ||
        (state.clock.day >= 90 &&
          state.finance.taxLastFiled?.yearIndex !== state.clock.yearIndex)
      );
    default:
      throw new TypeError(`unknown profit opportunity: ${opportunity.id}`);
  }
}

export interface OpportunityAvailabilityRow {
  readonly id: string;
  readonly available: boolean;
}

export function opportunityAvailabilityReport(
  state: FarmState,
  options: { readonly strictAvailability?: boolean } = {},
): readonly OpportunityAvailabilityRow[] {
  return PROFIT_OPPORTUNITIES.map((opportunity) => ({
    id: opportunity.id,
    available: opportunityAvailable(opportunity, state, options),
  }));
}

/** Relevance weight: newly active domains outrank the static catalog prefix. */
function opportunityRelevance(
  opportunity: ProfitOpportunity,
  state: FarmState,
): number {
  const extended = state.extendedSystems as unknown as UnknownRecord;
  const apiaryActive = state.apiary.length > 0;
  const herdActive = state.livestock.length > 0;
  const diversifiedActive = extended['diversified'] !== undefined;
  const pondCount =
    (extended['aquaculture'] as { ponds?: readonly unknown[] } | undefined)
      ?.ponds?.length ?? 0;
  const coopActive =
    extended['coop'] !== undefined ||
    (state.market?.contracts?.length ?? 0) > 0 ||
    state.extendedSystems?.marketSalePaths !== undefined;
  const riskActive =
    (state.insurance?.policies.length ?? 0) > 0 ||
    (state.programsState?.applications.some((application) =>
      application.startsWith('noncrop_policy:'),
    ) ??
      false);
  const valueAddedActive =
    (state.extendedSystems?.valueAdded?.lines.length ?? 0) > 0;
  const customActive = extended['ancillary'] !== undefined;
  switch (opportunity.id) {
    case 'crop':
      return 30;
    case 'paid_weather_service':
      return state.extendedSystems?.infoNetwork !== undefined ? 26 : 0;
    case 'safety_training':
    case 'buy_ppe':
      return herdActive || (state.labour?.workers.length ?? 0) > 0 ? 24 : 0;
    case 'value_added_line':
      return state.finance.cashCents > 0 ? 22 : 0;
    case 'value_added_batch':
      return valueAddedActive ? 30 : 0;
    case 'terminate_intercrop':
    case 'graze_cover_crop':
      return state.fields.some((field) =>
        coverTerminationReady(field, state.clock),
      )
        ? 30
        : 0;
    case 'land_enterprise':
      return (state.extendedSystems?.landEnterprises?.enrollments.length ?? 0) >
        0
        ? 25
        : 0;
    case 'tax':
      return state.clock.day >= 90 &&
        state.finance.taxLastFiled?.yearIndex !== state.clock.yearIndex
        ? 20
        : 0;
    case 'forage':
      return state.fields.some(
        (field) =>
          field.cropStand !== undefined &&
          isForageCropId(field.cropStand.cropId),
      )
        ? 27
        : 0;
    case 'perennial':
      return state.fields.length > 0 && state.finance.cashCents > 0 ? 23 : 0;
    case 'storage':
      return state.inventory.length > 0 ? 23 : 0;
    case 'greenhouse':
      return state.fields.some(
        (field) =>
          field.greenhouseClimate !== undefined ||
          field.protectedStructure !== undefined,
      )
        ? 30
        : 0;
    case 'protected_structure':
      return state.fields.some(
        (field) => field.protectedStructure !== undefined,
      )
        ? 25
        : 0;
    case 'postharvest_line':
      return (state.extendedSystems?.postharvest?.lines.length ?? 0) > 0
        ? 25
        : 0;
    case 'processing':
      return state.finance.cashCents > 0 ? 23 : 0;
    case 'bees':
      return apiaryActive ? 35 : 0;
    case 'pollination_contract':
      return state.fields.some(
        (field) =>
          field.cropStand !== undefined &&
          pollinationSensitivity(field.cropStand.cropId) > 0,
      )
        ? 32
        : 0;
    case 'dairy':
      return state.livestock.some((herd) => herd.speciesId === 'dairy_cow')
        ? 31
        : 0;
    case 'poultry':
      return state.livestock.some(
        (herd) => herd.speciesId === 'layer' || herd.speciesId === 'broiler',
      )
        ? 31
        : 0;
    case 'wool':
      return state.livestock.some((herd) => herd.speciesId === 'sheep')
        ? 27
        : 0;
    case 'livestock_processing':
      return herdActive ? 26 : 0;
    case 'herd':
    case 'health':
    case 'bootstrap_herd':
      return herdActive ? 25 : 0;
    case 'bootstrap_crew':
    case 'bootstrap_land':
    case 'bootstrap_machine':
      return state.finance.cashCents > 0 ? 8 : 0;
    case 'agritourism':
    case 'energy':
    case 'digester':
      return diversifiedActive ? 25 : 0;
    case 'pond':
      return pondCount > 0 ? 25 : 0;
    case 'coop_capital':
    case 'contract_sale':
    case 'hedge_futures':
    case 'negotiation':
    case 'market_rhythm':
      return coopActive ? 25 : 5;
    case 'soil_test':
    case 'precision':
    case 'beneficials':
    case 'plan':
    case 'automation':
    case 'programs':
      return 6;
    case 'risk_crop_policy':
    case 'risk_noncrop_policy':
    case 'risk_loss_claim':
    case 'risk_disaster_aid':
      return riskActive ? 25 : 0;
    case 'custom_work':
    case 'custom_capacity':
      return customActive ? 25 : 0;
    case 'specialty_sale':
      return state.inventory.some((lot) => lot.grade === 'malting') ? 20 : 0;
    case 'direct_sale':
      return state.extendedSystems?.marketSalePaths?.directSales === undefined
        ? 5
        : 27;
    case 'sell_spot':
      return state.inventory.some(
        (lot) => lot.quantity > 0 && lot.grade !== undefined,
      )
        ? 28
        : 18;
    case 'settle_elevator':
      return state.inventory.some(
        (lot) => lot.quantity > 0 && lot.storageStructureId === 'elevator',
      )
        ? 29
        : 12;
    case 'advice_sale':
      return 30;
    case 'sell_structure':
      return state.land.parcels.some((parcel) => parcel.tenure === 'owned')
        ? 27
        : 22;
    case 'sell_power_export':
      return (state.extendedSystems?.power?.exportMeterKwh ?? 0) > 0 ? 30 : 24;
    case 'sell_ecosystem_credits':
      return (state.ecosystemMarkets?.records ?? []).some(
        (record) =>
          record.status === 'verified' && !ecosystemCreditsSettled(record),
      )
        ? 29
        : 20;
    case 'sell_forage_byproduct':
      return 22;
    case 'sell_specialty_ip':
      return 27;
    case 'sell_certified_produce':
      return 27;
    case 'sell_direct_channel':
      return state.extendedSystems?.marketSalePaths?.directSales === undefined
        ? 12
        : 28;
    case 'sell_cull':
      return state.livestock.length > 0 ? 23 : 0;
    default:
      return 0;
  }
}

const RELEVANCE_CASE_IDS: ReadonlySet<string> = new Set([
  'crop',
  'paid_weather_service',
  'safety_training',
  'buy_ppe',
  'value_added_line',
  'value_added_batch',
  'terminate_intercrop',
  'graze_cover_crop',
  'land_enterprise',
  'tax',
  'forage',
  'perennial',
  'storage',
  'greenhouse',
  'protected_structure',
  'postharvest_line',
  'processing',
  'bees',
  'pollination_contract',
  'dairy',
  'poultry',
  'wool',
  'livestock_processing',
  'herd',
  'health',
  'bootstrap_herd',
  'bootstrap_crew',
  'bootstrap_land',
  'bootstrap_machine',
  'agritourism',
  'energy',
  'digester',
  'pond',
  'coop_capital',
  'contract_sale',
  'hedge_futures',
  'negotiation',
  'market_rhythm',
  'soil_test',
  'precision',
  'beneficials',
  'plan',
  'automation',
  'programs',
  'risk_crop_policy',
  'risk_noncrop_policy',
  'risk_loss_claim',
  'risk_disaster_aid',
  'custom_work',
  'custom_capacity',
  'specialty_sale',
  'direct_sale',
  'sell_spot',
  'settle_elevator',
  'advice_sale',
  'sell_structure',
  'sell_power_export',
  'sell_ecosystem_credits',
  'sell_forage_byproduct',
  'sell_specialty_ip',
  'sell_certified_produce',
  'sell_direct_channel',
  'sell_cull',
]);

// @lat: [[tools#Agent tools#Observations]]
export function assertOpportunityRelevanceCoverage(
  ids: readonly string[] = PROFIT_OPPORTUNITIES.map(
    (opportunity) => opportunity.id,
  ),
): void {
  const missing = ids.filter((id) => !RELEVANCE_CASE_IDS.has(id));
  if (missing.length > 0) {
    throw new TypeError(
      `opportunity relevance missing cases: ${missing.join(', ')}`,
    );
  }
  const stale = [...RELEVANCE_CASE_IDS].filter((id) => !ids.includes(id));
  if (stale.length > 0) {
    throw new TypeError(
      `opportunity relevance stale cases: ${stale.join(', ')}`,
    );
  }
}

assertOpportunityRelevanceCoverage();

/** Levers currently relevant to this farm, with newly active domains first. */
export function visibleProfitOpportunities(
  state: FarmState,
): readonly ProfitOpportunity[] {
  return PROFIT_OPPORTUNITIES.map((item, index) => ({
    item,
    index,
    relevance: opportunityRelevance(item, state),
  }))
    .filter((entry) => opportunityAvailable(entry.item, state))
    .sort(
      (left, right) =>
        right.relevance - left.relevance || left.index - right.index,
    )
    .flatMap((entry) => {
      // A metered export is paid by the canonical meter tool; an unmetered
      // site must first settle its energy contract. Advertising one tool for
      // both states made the agent call a no-op and hid the payout.
      const advertisedTool =
        entry.item.id === 'sell_power_export' &&
        (state.extendedSystems?.power?.exportMeterKwh ?? 0) > 0
          ? 'sell_power_export'
          : entry.item.tool;
      const tool = validateRegisteredToolReference(advertisedTool);
      return tool.ok ? [{ ...entry.item, tool: tool.tool }] : [];
    });
}

/**
 * Visible levers whose advertised tool resolves to a registered, actionable
 * tool. `requires` stays a human-readable prerequisite; a phantom tool makes
 * the lever undiscoverable rather than sending the agent to UNKNOWN_TOOL.
 */
export function visibleValidatedProfitOpportunities(
  state: FarmState,
): readonly ProfitOpportunity[] {
  return visibleProfitOpportunities(state);
}
