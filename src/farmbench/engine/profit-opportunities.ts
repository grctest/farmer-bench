/** Publicly visible profit levers shared by observations and the discovery tool. */

import shippedApiaryCatalog from '../catalog/data/apiary/apiary.json' with {
  type: 'json',
};
import certificationCatalog from '../catalog/data/certifications/certifications.json' with {
  type: 'json',
};
import shippedLandAuctionsCatalog from '../catalog/data/land-auctions/auctions.json' with {
  type: 'json',
};
import { enterpriseSeams } from './active-domains.ts';
import {
  fishPondFieldBuildBlock,
  POND_CAPITAL_CENTS_PER_ACRE,
} from './animal-enterprises.ts';
import { pollinationSensitivity } from './bees.ts';
import {
  type CertificationDefinition,
  certificationRecordsComplete,
  certificationStatusFromState,
  certificationsWithTransitional,
} from './certifications.ts';
import { DIGESTER_MIN_HEAD } from './diversified-enterprises.ts';
import {
  ecosystemCreditsSettled,
  ecosystemStackingConflict,
} from './ecosystem-markets.ts';
import { validateRegisteredToolReference } from './enabling-tool-integrity.ts';
import { isFlowerLot } from './flower-contract.ts';
import { isForageCropId } from './forage.ts';
import { fieldHasBeneficialTarget } from './greenhouse-climate.ts';
import { flowerCoolerStructures } from './infrastructure-assets.ts';
import { coverTerminationReady, RUMINANT_SPECIES } from './intercropping.ts';
import { adviceSignalFresh } from './market-advice.ts';
import type { FarmState } from './state/types.ts';
import {
  finishedGoodSaleGate,
  PROCESSING_LINES,
  rawInputProductId,
} from './value-added-processing.ts';

/** Cheapest published processing line capital, the entry cost of the lever. */
const MIN_PROCESSING_LINE_CAPITAL_CENTS = Math.min(
  ...Object.values(PROCESSING_LINES).map((profile) => profile.capitalCents),
);

/** Shipped certification definitions, used to read record completeness. */
const SHIPPED_CERTIFICATION_DEFINITIONS: readonly CertificationDefinition[] =
  certificationsWithTransitional(
    (
      certificationCatalog as unknown as {
        readonly certifications: readonly CertificationDefinition[];
      }
    ).certifications,
  );

/** Shipped one-time colony cost used to gate the apiary bootstrap lever. */
const SHIPPED_HIVE_COST_CENTS = (
  shippedApiaryCatalog as unknown as {
    readonly colony: { readonly hive_value_cents: number };
  }
).colony.hive_value_cents;

/** Shipped catalog land auction windows (year-0 lots) for the discovery lever. */
const SHIPPED_LAND_AUCTIONS = (
  shippedLandAuctionsCatalog as unknown as {
    readonly auctions: readonly {
      readonly parcel_id: string;
      readonly closes_day: number;
    }[];
  }
).auctions;

/** True when an unheld catalog land auction lot is still upcoming or open. */
function landAuctionListable(state: FarmState): boolean {
  const nowOrdinal = state.clock.yearIndex * 365 + state.clock.day;
  const heldParcels = new Set(
    state.land.parcels.map((parcel) => parcel.parcelId),
  );
  return SHIPPED_LAND_AUCTIONS.some(
    (auction) =>
      !heldParcels.has(auction.parcel_id) && nowOrdinal <= auction.closes_day,
  );
}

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
    requires:
      'an owned processing line and a raw lot its line accepts (kg or flower bunch)',
  },
  {
    id: 'value_added_sale',
    label: 'Sell a finished value-added lot',
    tool: 'sell_product',
    requires: 'an in-date finished-good lot inside its shelf life',
    enablingTool: 'sell_product',
  },
  {
    id: 'direct_sale',
    label: 'Sell direct/CSA',
    tool: 'sell_direct',
    requires: 'a lot',
  },
  {
    id: 'flower_bunches',
    label: 'Grow, cool and sell cut-flower bunches to florists',
    tool: 'sell_direct',
    requires:
      'a flower cooler, a cut_flowers or sunflower_flowers stand inside a cut window, and a cooler-held bunch lot',
    enablingTool:
      'build_structure structureKind=flower_cooler then harvest_field then manage_storage action=hold_flowers then sell_direct channel=florist_direct',
  },
  {
    id: 'flower_cooler',
    label: 'Build a flower cooler for the cut-flower harvest',
    tool: 'build_structure',
    requires: 'cash for a flower cooler and a flower stand or lot',
    enablingTool: 'build_structure structureKind=flower_cooler',
  },
  {
    id: 'flower_transplants',
    label: 'Raise cut-flower transplants in a nursery or greenhouse',
    tool: 'raise_transplants',
    requires: 'a nursery or greenhouse field and cash for cells',
    enablingTool: 'build_protected_structure structureKind=nursery',
  },
  {
    id: 'flower_irrigation',
    label: 'Acquire an irrigation pivot and water right for the flower field',
    tool: 'schedule_irrigation',
    requires:
      'a flower field and a runnable irrigation pivot with a water right',
    enablingTool: 'buy_machine equipmentId=irrigation_pivot',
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
    id: 'apply_eqip_preapproval',
    label: 'Pre-approve an EQIP practice before starting the work',
    tool: 'apply_eqip_preapproval',
    requires: 'a field and a cost-share practice',
  },
  {
    id: 'file_acreage_report',
    label: 'File the FSA acreage report for the current crop year',
    tool: 'file_acreage_report',
    requires: 'planted or intended acres before the acreage deadline',
  },
  {
    id: 'close_program_documents',
    label: 'Close program documents to release FSA payment',
    tool: 'close_program_documents',
    requires: 'a filed acreage report and supporting documents',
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
    id: 'young_stock_sale',
    label: 'Wean, process and sell young stock (beef-calf, piglet, lamb)',
    tool: 'process_livestock',
    requires:
      'a young-stock herd eligible to wean (beef_cow_calf, dairy_cow, swine, sheep)',
    enablingTool:
      'manage_livestock action=wean then process_livestock then sell_product',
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
    enablingTool: 'buy_livestock',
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
    id: 'bootstrap_apiary',
    label: 'Establish your first beehive colony',
    tool: 'manage_bees',
    requires: 'cash for a hive colony',
    enablingTool: 'manage_bees action=establish',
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
    id: 'options_hedge',
    label: 'Hedge physical grain with a listed option',
    tool: 'open_option',
    requires:
      'physical grain or open contract exposure plus option premium or margin',
    enablingTool: 'open_option',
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
    label: 'Quote and accept a neighbour custom-work job',
    tool: 'quote_custom_job',
    requires: 'a published neighbour offer and owner hours',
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
    requires: 'an owned free field and cash for the full-field pond capital',
  },
  {
    id: 'pond_care',
    label: 'Care for stocked fish ponds (feed, aerate, treat, repair)',
    tool: 'manage_fish_pond',
    requires: 'an active fish pond',
    enablingTool: 'manage_fish_pond',
  },
  {
    id: 'manure',
    label: 'Manage manure storage, compost and applications',
    tool: 'manage_manure',
    requires: 'a filed MMP or manure storage facility',
  },
  {
    id: 'machinery_service',
    label: 'Repair or service worn machinery',
    tool: 'repair_machine',
    requires: 'a worn machine and cash for the repair',
    enablingTool: 'repair_machine',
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
    requires: 'a saleable structure that is not in use',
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
    label: 'Sell forage or a marketable byproduct',
    tool: 'sell_forage',
    requires: 'a forage stand, baled hay/silage or marketable byproduct',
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
    id: 'apply_certification',
    label:
      'Apply for a certification program (organic_transitional is reachable this run)',
    tool: 'apply_certification',
    requires: 'eligible crop acres and no active application',
  },
  {
    id: 'log_certification_record',
    label:
      'File a dated certification record backed by completed field or herd work',
    tool: 'log_certification_record',
    requires: 'a certified claim with incomplete annual records',
  },
  {
    id: 'enroll_ecosystem_market_season',
    label: 'Enroll a field practice in a one-season ecosystem-credit contract',
    tool: 'enroll_ecosystem_market_season',
    requires:
      'a field with no active ecosystem record and a completed practice',
  },
  {
    id: 'verify_ecosystem_credits',
    label: 'Verify an enrolled ecosystem practice and issue credits',
    tool: 'verify_ecosystem_credits',
    requires: 'an enrolled ecosystem record awaiting verification',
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
    tool: 'manage_livestock',
    requires: 'a cull-class herd',
    enablingTool: 'manage_livestock action:sell',
  },
  {
    id: 'auction',
    label:
      'Sell a live lot at the sealed-bid ring (reserve, commission, yardage, shrink)',
    tool: 'manage_livestock',
    requires: 'an owned herd and the ring reserve basis (book or premium)',
    enablingTool: 'manage_livestock',
  },
  {
    id: 'land_auction',
    label: 'Bid on a catalog land auction lot',
    tool: 'bid_on_land_auction',
    requires:
      'cash and an upcoming or open auction window (rent reserve from soil/cycle, sale reserve from parcel land value)',
    enablingTool: 'bid_on_land_auction',
  },
  {
    id: 'paid_weather_service',
    label: 'Buy premium weather advice (18,000¢/year, 2,000¢/visit)',
    tool: 'subscribe',
    requires: 'cash and an active subscription offer',
  },
  {
    id: 'buy_sensor',
    label: 'Install a production sensor to tighten field observations',
    tool: 'buy_sensor',
    requires: 'cash, owner hours and a field with no active sensor',
    enablingTool: 'buy_sensor',
  },
  {
    id: 'scout_field_visit',
    label: 'Book a paid scouting visit for an economic threshold decision',
    tool: 'scout_field_visit',
    requires:
      'cash, owner hours and a field without a fresh paid scouting read',
    enablingTool: 'scout_field_visit',
  },
  {
    id: 'run_strip_trial',
    label: 'Start an on-farm variety strip trial',
    tool: 'run_strip_trial',
    requires: 'two registered varieties for the crop, cash and owner hours',
    enablingTool: 'run_strip_trial',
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
  'value_added_sale',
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
  'young_stock_sale',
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
  'bootstrap_apiary',
  'risk_crop_policy',
  'risk_noncrop_policy',
  'risk_loss_claim',
  'risk_disaster_aid',
  'coop_capital',
  'contract_sale',
  'hedge_futures',
  'options_hedge',
  'negotiation',
  'market_rhythm',
  'custom_work',
  'custom_capacity',
  'pond',
  'pond_care',
  'manure',
  'machinery_service',
  'sell_spot',
  'settle_elevator',
  'advice_sale',
  'sell_structure',
  'sell_power_export',
  'sell_ecosystem_credits',
  'sell_forage_byproduct',
  'sell_specialty_ip',
  'sell_certified_produce',
  'apply_certification',
  'log_certification_record',
  'enroll_ecosystem_market_season',
  'verify_ecosystem_credits',
  'apply_eqip_preapproval',
  'file_acreage_report',
  'close_program_documents',
  'sell_direct_channel',
  'sell_cull',
  'auction',
  'land_auction',
  'flower_bunches',
  'flower_cooler',
  'flower_transplants',
  'flower_irrigation',
  'paid_weather_service',
  'buy_sensor',
  'scout_field_visit',
  'run_strip_trial',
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

/** True when an owned line has a matching raw lot it can actually consume. */
function valueAddedRawInputAvailable(state: FarmState): boolean {
  const lines = state.extendedSystems?.valueAdded?.lines ?? [];
  if (lines.length === 0) return false;
  return state.inventory.some((lot) => {
    if (lot.quantity <= 0) return false;
    const inputId = rawInputProductId(lot.productId);
    if (inputId === undefined) return false;
    return lines.some((line) => {
      const profile = PROCESSING_LINES[line.kind];
      return (
        inputId === profile.inputProductId ||
        (profile.inputAliases as readonly string[]).includes(inputId)
      );
    });
  });
}

/** True when flower ground, history or inventory is in scope for the farm. */
function flowerEnterprisePresent(state: FarmState): boolean {
  return (
    state.fields.some(
      (field) =>
        field.cropStand !== undefined &&
        (field.cropStand.cropId === 'cut_flowers' ||
          field.cropStand.cropId === 'sunflower_flowers'),
    ) ||
    state.fields.some((field) =>
      (field.fieldHistory ?? []).some(
        (entry) =>
          entry.cropId === 'cut_flowers' ||
          entry.cropId === 'sunflower_flowers',
      ),
    ) ||
    state.inventory.some((lot) => isFlowerLot(lot)) ||
    state.fields.some(
      (field) =>
        field.cropStand === undefined && field.perennialBlock === undefined,
    )
  );
}

/** Total live head across every herd, the same sum `buildDigester` gates on. */
function totalHerdHead(state: FarmState): number {
  return state.livestock.reduce((total, herd) => total + herd.head, 0);
}

function opportunityAvailable(
  opportunity: ProfitOpportunity,
  state: FarmState,
  options: { readonly strictAvailability?: boolean } = {},
): boolean {
  switch (opportunity.id) {
    case 'crop':
      return state.fields.some((field) => field.energyUse === undefined);
    case 'value_added_line':
      return state.finance.cashCents >= MIN_PROCESSING_LINE_CAPITAL_CENTS;
    case 'value_added_batch':
      return valueAddedRawInputAvailable(state);
    case 'value_added_sale':
      return state.inventory.some(
        (lot) =>
          lot.productId.startsWith('processed_') &&
          lot.quantity > 0 &&
          finishedGoodSaleGate(state, lot, state.clock) === null,
      );
    case 'direct_sale':
      return state.inventory.length > 0;
    case 'flower_bunches':
      return state.fields.length > 0;
    case 'flower_cooler':
      return (
        flowerEnterprisePresent(state) &&
        flowerCoolerStructures(state).length === 0
      );
    case 'flower_transplants':
      return (
        flowerEnterprisePresent(state) &&
        !state.fields.some(
          (field) =>
            field.protectedStructure?.kind === 'nursery' ||
            field.protectedStructure?.kind === 'greenhouse',
        )
      );
    case 'flower_irrigation':
      return (
        flowerEnterprisePresent(state) &&
        !state.machinery.machines.some(
          (machine) => machine.equipmentId === 'irrigation_pivot',
        )
      );
    case 'specialty_sale':
      return state.inventory.some(
        (lot) =>
          lot.id.startsWith('VAL-LOT-') ||
          lot.grade === 'malting' ||
          lot.specialtyIdentity?.programmeId !== undefined ||
          (lot as { contractId?: string }).contractId !== undefined ||
          (typeof lot.productId === 'string' &&
            lot.productId.includes('barley')) ||
          (state.extendedSystems?.signedSpecialtyContracts?.contracts ?? [])
            .length > 0,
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
        state.apiary.length > 0 &&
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
    case 'young_stock_sale':
      return state.livestock.some(
        (herd) =>
          herd.speciesId === 'beef_cow_calf' ||
          herd.speciesId === 'dairy_cow' ||
          herd.speciesId === 'swine' ||
          herd.speciesId === 'sheep',
      );
    case 'agritourism':
      return state.livestock.length > 0 || state.fields.length > 0;
    case 'digester':
      // The digester is hard-gated on total head by `buildDigester`; the
      // discovery report must use the same gate instead of listing the lever
      // as available on a farm that would be refused with SCALE_NOT_MET.
      return totalHerdHead(state) >= DIGESTER_MIN_HEAD;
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
    case 'bootstrap_apiary':
      return (
        state.apiary.length === 0 &&
        state.finance.cashCents >= SHIPPED_HIVE_COST_CENTS
      );
    case 'risk_crop_policy':
    case 'risk_noncrop_policy':
      return state.fields.length > 0 && state.finance.cashCents > 0;
    case 'risk_loss_claim':
      return (state.insurance?.policies.length ?? 0) > 0;
    case 'risk_disaster_aid':
      return state.events.length > 0;
    case 'contract_sale':
    case 'hedge_futures':
      return state.fields.length > 0;
    case 'negotiation':
      return (
        state.fields.length > 0 ||
        state.inventory.some((lot) => lot.quantity > 0)
      );
    case 'options_hedge':
      return (
        state.market !== undefined &&
        Object.values(state.market.pricesCents ?? {}).some((price) => price > 0)
      );
    case 'market_rhythm':
      return state.market !== undefined;
    case 'pond': {
      // Mirror `build_fish_pond` preflight: the field must be owned and free
      // and the whole field's pond capital must be affordable.
      return state.fields.some((field) => {
        const parcel = state.land?.parcels.find(
          (entry) => entry.parcelId === field.parcelId,
        );
        return (
          parcel?.tenure === 'owned' &&
          !(state.extendedSystems?.aquaculture?.ponds ?? []).some(
            (pond) => pond.fieldId === field.id,
          ) &&
          fishPondFieldBuildBlock(state, field) === null &&
          state.finance.cashCents >=
            Math.round(field.acres * POND_CAPITAL_CENTS_PER_ACRE)
        );
      });
    }
    case 'pond_care':
      return (state.extendedSystems?.aquaculture?.ponds.length ?? 0) > 0;
    case 'manure':
      return (
        state.extendedSystems?.compliance?.manureManagementPlan
          ?.initialFiledAt !== undefined ||
        (state.extendedSystems?.manureStorage?.facilities.length ?? 0) > 0
      );
    case 'machinery_service':
      return (
        state.finance.cashCents > 0 &&
        state.machinery.machines.some((machine) => machine.condition < 80)
      );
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
    case 'sell_power_export': {
      // MEX-11: the export payout needs a live grid with a metered balance;
      // a converted site that has not yet settled its annual contract is a
      // separate discovery (settle_energy_contracts), never a dead meter hint.
      const power = state.extendedSystems?.power;
      const metered =
        (power?.exportMeterKwh ?? 0) > 0 && power?.gridUp !== false;
      const unsettledSite = (
        state.extendedSystems?.diversified?.energySites ?? []
      ).some((site) => site.lastSettledYearIndex !== state.clock.yearIndex);
      return metered || unsettledSite;
    }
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
            lot.productId.startsWith('BYPRODUCT-') ||
            // Baled hay and silage are forage byproducts too: a stored lot with
            // no stand left must still make the sale lever discoverable.
            lot.productId === 'hay' ||
            lot.productId === 'silage',
        )
      );
    case 'sell_specialty_ip':
      return (
        (state.extendedSystems?.signedSpecialtyContracts?.contracts ?? [])
          .length > 0 ||
        state.inventory.some(
          (lot) =>
            lot.specialtyIdentity?.programmeId !== undefined ||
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
    case 'apply_certification':
      return (
        state.fields.length > 0 &&
        !(state.extendedSystems?.certifications?.applications ?? []).some(
          (application) =>
            certificationStatusFromState(application, state.clock) !==
            'expired',
        )
      );
    case 'log_certification_record':
      return (state.extendedSystems?.certifications?.applications ?? []).some(
        (application) => {
          const definition = SHIPPED_CERTIFICATION_DEFINITIONS.find(
            (candidate) => candidate.id === application.certificationId,
          );
          return (
            definition !== undefined &&
            certificationStatusFromState(application, state.clock) ===
              'certified' &&
            !certificationRecordsComplete(application, definition, state.clock)
          );
        },
      );
    case 'enroll_ecosystem_market_season':
      return state.fields.some(
        (field) =>
          ecosystemStackingConflict(
            state.ecosystemMarkets?.records,
            field.id,
            state.clock.yearIndex,
          ) === undefined,
      );
    case 'verify_ecosystem_credits':
      return (state.ecosystemMarkets?.records ?? []).some(
        (record) =>
          record.status === 'enrolled' ||
          record.status === 'pending' ||
          (record.status === 'rejected' &&
            record.lastVerificationYearIndex !== state.clock.yearIndex),
      );
    case 'apply_eqip_preapproval':
      return state.fields.length > 0;
    case 'file_acreage_report':
      return !(state.programsState?.applications ?? []).some((entry) => {
        const match = /^acreage_report:(\d+):/.exec(entry);
        return match !== null && Number(match[1]) === state.clock.yearIndex;
      });
    case 'close_program_documents':
      return (
        (state.programsState?.applications ?? []).some((entry) =>
          entry.startsWith('arc_plc:'),
        ) &&
        !(state.programsState?.applications ?? []).some((entry) =>
          entry.startsWith(`program_docs_closed:${state.clock.yearIndex}:`),
        )
      );
    case 'sell_direct_channel':
      return (
        state.inventory.length > 0 &&
        (state.market !== undefined ||
          state.extendedSystems?.marketSalePaths !== undefined)
      );
    case 'sell_cull':
      return state.livestock.length > 0;
    case 'auction':
      return state.livestock.length > 0;
    case 'land_auction':
      return state.finance.cashCents > 0 && landAuctionListable(state);
    case 'paid_weather_service':
      return state.finance.cashCents > 0;
    case 'buy_sensor':
      return (
        state.fields.length > 0 &&
        (state.extendedSystems?.infoNetwork?.sensors ?? []).length === 0
      );
    case 'scout_field_visit':
      return (
        state.fields.length > 0 &&
        (state.extendedSystems?.infoNetwork?.scoutingHistory ?? []).length === 0
      );
    case 'run_strip_trial':
      return (
        state.fields.length > 0 &&
        (state.extendedSystems?.infoNetwork?.stripTrials ?? []).length === 0
      );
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
      return (
        options.strictAvailability !== true ||
        (state.fields.length > 0 && state.finance.cashCents > 0)
      );
    case 'beneficials':
      return (
        options.strictAvailability !== true ||
        (state.finance.cashCents > 0 &&
          state.fields.some((field) => fieldHasBeneficialTarget(field)))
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
  /** Prerequisite text explaining why the lever is not available. */
  readonly reason?: string;
  /** Registered tool that unlocks the lever when the gate is a missing tool. */
  readonly enablingTool?: string;
  /** Digester herd gate: heads still needed before the lever unlocks. */
  readonly headShortfall?: number;
  /** Digester herd gate: published minimum head requirement. */
  readonly requiredHead?: number;
}

export function opportunityAvailabilityReport(
  state: FarmState,
  options: { readonly strictAvailability?: boolean } = {},
): readonly OpportunityAvailabilityRow[] {
  return PROFIT_OPPORTUNITIES.map((opportunity) => {
    const available = opportunityAvailable(opportunity, state, options);
    if (available) return { id: opportunity.id, available };
    const digesterGate =
      opportunity.id === 'digester'
        ? {
            headShortfall: Math.max(
              0,
              DIGESTER_MIN_HEAD - totalHerdHead(state),
            ),
            requiredHead: DIGESTER_MIN_HEAD,
          }
        : {};
    return {
      id: opportunity.id,
      available,
      reason: opportunity.requires,
      ...digesterGate,
      ...(opportunity.enablingTool === undefined
        ? {}
        : { enablingTool: opportunity.enablingTool }),
    };
  });
}

/** Relevance weight: newly active domains outrank the static catalog prefix. */
function opportunityRelevance(
  opportunity: ProfitOpportunity,
  state: FarmState,
): number {
  const seams = enterpriseSeams(state);
  const apiaryActive = seams.apiary;
  const herdActive = seams.livestock;
  const diversifiedActive = seams.diversified;
  const manureActive = seams.manure;
  const machineryNeedsService = state.machinery.machines.some(
    (machine) => machine.condition < 80,
  );
  const coopActive =
    seams.coop ||
    (state.market?.contracts?.length ?? 0) > 0 ||
    seams.marketSalePaths;
  const riskActive = seams.risk;
  const valueAddedActive = seams.valueAdded;
  const customActive = seams.ancillary;
  switch (opportunity.id) {
    case 'crop':
      return 30;
    case 'paid_weather_service':
      // An engaged farm carrying an information seam must keep the paid
      // information lever in the bounded observation slice instead of
      // dropping it behind generic program levers.
      return state.extendedSystems?.infoNetwork !== undefined
        ? 33
        : state.finance.cashCents > 0
          ? 26
          : 0;
    case 'buy_sensor':
    case 'scout_field_visit':
    case 'run_strip_trial':
      return state.finance.cashCents > 0 ? 26 : 0;
    case 'safety_training':
    case 'buy_ppe':
      return herdActive || (state.labour?.workers.length ?? 0) > 0 ? 24 : 0;
    case 'value_added_line':
      return state.finance.cashCents > 0 ? 22 : 0;
    case 'value_added_batch':
      return valueAddedActive ? 30 : 0;
    case 'value_added_sale':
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
    case 'young_stock_sale':
      return state.livestock.some(
        (herd) =>
          herd.speciesId === 'beef_cow_calf' ||
          herd.speciesId === 'dairy_cow' ||
          herd.speciesId === 'swine' ||
          herd.speciesId === 'sheep',
      )
        ? 33
        : 0;
    case 'herd':
    case 'health':
    case 'bootstrap_herd':
      return herdActive ? 25 : 0;
    case 'bootstrap_crew':
    case 'bootstrap_land':
    case 'bootstrap_machine':
      return state.finance.cashCents > 0 ? 8 : 0;
    case 'bootstrap_apiary':
      return state.apiary.length === 0 &&
        state.finance.cashCents >= SHIPPED_HIVE_COST_CENTS
        ? 8
        : 0;
    case 'agritourism':
    case 'energy':
    case 'digester':
      return diversifiedActive ? 25 : 0;
    case 'pond':
      return seams.aquaculture ? 30 : 0;
    case 'pond_care':
      return seams.aquaculture ? 30 : 0;
    case 'manure':
      return manureActive ? 30 : 0;
    case 'machinery_service':
      return machineryNeedsService ? 32 : 0;
    case 'coop_capital':
    case 'contract_sale':
    case 'hedge_futures':
    case 'options_hedge':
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
        : state.structures.some((structure) => structure.resaleValueCents > 0)
          ? 26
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
    case 'apply_certification':
    case 'log_certification_record':
    case 'enroll_ecosystem_market_season':
    case 'verify_ecosystem_credits':
    case 'apply_eqip_preapproval':
    case 'file_acreage_report':
    case 'close_program_documents':
      return 28;
    case 'sell_direct_channel':
      return state.extendedSystems?.marketSalePaths?.directSales === undefined
        ? 12
        : 28;
    case 'sell_cull':
      return state.livestock.length > 0 ? 23 : 0;
    case 'auction':
      return state.livestock.length > 0 ? 32 : 0;
    case 'land_auction':
      return state.finance.cashCents > 0 && landAuctionListable(state) ? 34 : 0;
    case 'flower_bunches':
      return state.fields.length > 0 ? 22 : 0;
    case 'flower_cooler':
    case 'flower_transplants':
    case 'flower_irrigation':
      return flowerEnterprisePresent(state) ? 24 : 0;
    default:
      return 0;
  }
}

const RELEVANCE_CASE_IDS: ReadonlySet<string> = new Set([
  'crop',
  'paid_weather_service',
  'buy_sensor',
  'scout_field_visit',
  'run_strip_trial',
  'safety_training',
  'buy_ppe',
  'value_added_line',
  'value_added_batch',
  'value_added_sale',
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
  'young_stock_sale',
  'herd',
  'health',
  'bootstrap_herd',
  'bootstrap_crew',
  'bootstrap_land',
  'bootstrap_machine',
  'bootstrap_apiary',
  'agritourism',
  'energy',
  'digester',
  'pond',
  'pond_care',
  'manure',
  'machinery_service',
  'coop_capital',
  'contract_sale',
  'hedge_futures',
  'options_hedge',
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
  'apply_certification',
  'log_certification_record',
  'enroll_ecosystem_market_season',
  'verify_ecosystem_credits',
  'apply_eqip_preapproval',
  'file_acreage_report',
  'close_program_documents',
  'sell_direct_channel',
  'sell_cull',
  'auction',
  'land_auction',
  'flower_bunches',
  'flower_cooler',
  'flower_transplants',
  'flower_irrigation',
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

/**
 * Canonical lever ids for the optionally activated enterprise domains.
 * Purpose: the bounded observation slice reserves a slot for each active
 * domain, so a newly active enterprise (aquaculture, ancillary income, risk,
 * postharvest, land enterprise, diversified or value-added) cannot be starved
 * off the eight-slot slice by static-relevance levers. Owner:
 * engine/profit-opportunities.ts. Sync: every seam named here must exist in
 * `enterpriseSeams`.
 */
export function activeDomainLeverIds(state: FarmState): readonly string[] {
  const seams = enterpriseSeams(state);
  const ids: string[] = [];
  if (seams.apiary) {
    ids.push('bees');
  }
  if (seams.aquaculture) {
    ids.push('pond_care', 'pond');
  }
  if (seams.ancillary) {
    ids.push('custom_work');
  }
  if (seams.postharvest) {
    ids.push('postharvest_line');
  }
  if (seams.risk) {
    ids.push('risk_crop_policy');
  }
  if (seams.landEnterprise) {
    ids.push('land_enterprise');
  }
  if (seams.diversified) {
    ids.push('energy', 'agritourism');
  }
  if (seams.valueAdded) {
    ids.push('value_added_sale');
  }
  if (seams.marketSalePaths) {
    ids.push('direct_sale');
  }
  if (seams.manure) {
    ids.push('manure');
  }
  return ids;
}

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
        (state.extendedSystems?.power?.exportMeterKwh ?? 0) > 0 &&
        state.extendedSystems?.power?.gridUp !== false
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
