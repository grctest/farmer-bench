import type { BatchCall, ToolView, TurnContext } from '@/api/types.ts';
import { buildEntityOptions } from './entity-options.ts';
import type {
  GameActionDefinition,
  GameActionPlan,
  GameActionView,
  GameChoice,
  GameInput,
  GameOption,
  GameTarget,
} from './types.ts';

function asRecord(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null
    ? (value as Record<string, unknown>)
    : {};
}

function pickString(
  record: Record<string, unknown>,
  keys: readonly string[],
): string | undefined {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === 'string' && value.length > 0) return value;
  }
  return undefined;
}

function camelCase(key: string): string {
  return key.replace(/_([a-z])/g, (_, letter: string) => letter.toUpperCase());
}

function humanize(key: string): string {
  const text = key
    .replace(/_/g, ' ')
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .toLowerCase();
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/**
 * Routine husbandry procedures as guided care verbs. One table row becomes one
 * catalogue verb over `manage_livestock`, so the Animals care wizard offers a
 * procedure with its preview, skill gate and follow-up instead of a raw action
 * name. The engine owns the allowed species, cost and complication band.
 */
const ROUTINE_PROCEDURE_VERBS = [
  {
    id: 'tag-animals',
    label: 'Tag animals',
    procedure: 'tag_id',
    description: 'Apply ear ID tags for traceability.',
  },
  {
    id: 'dehorn',
    label: 'Dehorn or disbud',
    procedure: 'dehorn',
    description: 'Remove horn buds under a skilled operator.',
  },
  {
    id: 'castrate',
    label: 'Castrate',
    procedure: 'castrate',
    description: 'Record a castration with its welfare and complication band.',
  },
  {
    id: 'trim-hooves',
    label: 'Trim hooves',
    procedure: 'hoof_trim',
    description: 'Trim hooves and record the procedure.',
  },
  {
    id: 'dental-check',
    label: 'Dental check',
    procedure: 'dental',
    description: 'Check teeth under a skilled operator.',
  },
  {
    id: 'clean-feedlot-pen',
    label: 'Clean a feedlot pen',
    procedure: 'pen_cleaning',
    description: 'Clean a feedlot pen to keep welfare up.',
  },
] as const;

const DEFINITIONS: readonly GameActionDefinition[] = [
  {
    id: 'plant',
    verb: 'crops',
    label: 'Plant a crop',
    description: 'Put a crop in the ground.',
    toolName: 'plant_field',
    targetArg: 'field_id',
    targetEntity: 'field',
    extraInputs: [
      'machine_id',
      'operator',
      'crop_id',
      'seed_units',
      'variety',
      'seedLotId',
      'populationFactor',
      'planterDepthIn',
    ],
  },
  {
    id: 'till',
    verb: 'crops',
    label: 'Prep a field (till)',
    description: 'Create a seedbed before planting.',
    toolName: 'start_work_order',
    targetArg: 'field_id',
    targetEntity: 'field',
    fixedArgs: { operation: 'till' },
    extraInputs: ['machine_id', 'operator', 'depthCm', 'passes'],
  },
  {
    id: 'stone-pick',
    verb: 'crops',
    label: 'Pick stones',
    description: 'Run the stone picker when the load is above tolerance.',
    toolName: 'start_work_order',
    targetArg: 'field_id',
    targetEntity: 'field',
    fixedArgs: { operation: 'stone_pick' },
    extraInputs: ['machine_id', 'operator'],
  },
  {
    id: 'roll',
    verb: 'crops',
    label: 'Roll a field',
    description:
      'Firm the seedbed before sowing or press stones after. Rolling earns its establishment bonus only inside the post-sowing window.',
    toolName: 'start_work_order',
    targetArg: 'field_id',
    targetEntity: 'field',
    fixedArgs: { operation: 'roll' },
    extraInputs: ['machine_id', 'operator'],
  },
  {
    id: 'weed-weeder',
    verb: 'crops',
    label: 'Mechanical weed pass',
    description: 'Run the mechanical weeder in the weed window.',
    toolName: 'start_work_order',
    targetArg: 'field_id',
    targetEntity: 'field',
    fixedArgs: { operation: 'weed', tool: 'mechanical_weeder' },
    extraInputs: ['machine_id', 'operator'],
  },
  {
    id: 'weed-hoe',
    verb: 'crops',
    label: 'Row-hoe pass',
    description: 'Hoe between rows when spacing and canopy allow.',
    toolName: 'start_work_order',
    targetArg: 'field_id',
    targetEntity: 'field',
    fixedArgs: { operation: 'weed', tool: 'row_hoe' },
    extraInputs: ['machine_id', 'operator'],
  },
  {
    id: 'fertilize',
    verb: 'crops',
    label: 'Fertilize a field',
    description: 'Apply nutrients to a growing crop.',
    toolName: 'fertilise_field',
    targetArg: 'field_id',
    targetEntity: 'field',
    // Product, rate and stage are the whole decision; the split-pass lesson
    // needs the stage, and the rate needs a unit on the control.
    extraInputs: [
      'product_id',
      'rate_lb_ac',
      'growthStageAtApplication',
      'incorporation_planned',
    ],
  },
  {
    id: 'spray',
    verb: 'crops',
    label: 'Spray a field',
    description: 'Apply crop protection.',
    toolName: 'spray_field',
    targetArg: 'field_id',
    targetEntity: 'field',
    extraInputs: [
      'machine_id',
      'operator',
      'product_id',
      'rate_l_ac',
      'waterVolumeLPerAc',
      'nozzleId',
    ],
  },
  {
    id: 'scout',
    verb: 'crops',
    label: 'Scout a field',
    description: 'Look for pests, weeds, and disease.',
    toolName: 'scout_field',
    targetArg: 'field_id',
    targetEntity: 'field',
  },
  {
    id: 'irrigate',
    verb: 'crops',
    label: 'Irrigate a field',
    description: 'Apply water to a field.',
    toolName: 'irrigate_field',
    targetArg: 'field_id',
    targetEntity: 'field',
    extraInputs: ['machine_id', 'operator', 'mm'],
  },
  {
    id: 'harvest',
    verb: 'crops',
    label: 'Harvest a field',
    description: 'Bring the crop in.',
    toolName: 'harvest_field',
    targetArg: 'field_id',
    targetEntity: 'field',
    extraInputs: ['machine_id', 'operator'],
  },
  {
    id: 'terminate',
    verb: 'crops',
    label: 'Terminate a crop',
    description: 'End a stand early.',
    toolName: 'terminate_crop',
    targetArg: 'field_id',
    targetEntity: 'field',
  },
  {
    id: 'mow-forage',
    verb: 'forage',
    label: 'Mow forage',
    description:
      'Cut alfalfa or a cover mix into a curing windrow; the cutter handles only those crops.',
    toolName: 'start_work_order',
    targetArg: 'field_id',
    targetEntity: 'field',
    fixedArgs: { operation: 'mow_forage' },
    extraInputs: ['machine_id', 'operator', 'cropId', 'acres'],
  },
  {
    id: 'rake-forage',
    verb: 'forage',
    label: 'Rake forage',
    description: 'Turn or merge a curing windrow to speed drying.',
    toolName: 'start_work_order',
    targetArg: 'field_id',
    targetEntity: 'field',
    fixedArgs: { operation: 'rake_forage' },
    extraInputs: ['machine_id', 'operator'],
  },
  {
    id: 'bale-forage',
    verb: 'forage',
    label: 'Bale forage',
    description:
      'Bale a ready windrow into a graded lot; wet or unfinished windrows are refused.',
    toolName: 'start_work_order',
    targetArg: 'field_id',
    targetEntity: 'field',
    fixedArgs: { operation: 'bale_forage' },
    extraInputs: ['machine_id', 'operator'],
  },
  {
    id: 'field-status',
    verb: 'crops',
    label: 'Check a field',
    description: 'Read crop, soil, and field status.',
    toolName: 'get_field_status',
    targetArg: 'field_id',
    targetEntity: 'field',
  },
  {
    id: 'soil-test',
    verb: 'crops',
    label: 'Soil test a field',
    description: 'Sample soil before amending.',
    toolName: 'soil_test',
    targetArg: 'field_id',
    targetEntity: 'field',
  },
  {
    id: 'lime',
    verb: 'crops',
    label: 'Apply lime',
    description: 'Correct soil acidity on a field.',
    toolName: 'apply_lime',
    targetArg: 'field_id',
    targetEntity: 'field',
    // The rate and spreader are the whole decision; without them the form
    // only accepts a bare field and the real inputs hide in the JSON editor.
    extraInputs: ['tonsPerAcre', 'spreaderId'],
  },
  {
    id: 'amend',
    verb: 'crops',
    label: 'Apply soil amendment',
    description: 'Add a soil amendment to a field.',
    toolName: 'apply_soil_amendment',
    targetArg: 'field_id',
    targetEntity: 'field',
    extraInputs: ['amendmentId'],
  },
  {
    id: 'tillage',
    verb: 'crops',
    label: 'Set tillage system',
    description: 'Choose how a field is worked.',
    toolName: 'set_tillage_system',
    targetArg: 'field_id',
    targetEntity: 'field',
  },
  {
    id: 'pasture',
    verb: 'crops',
    label: 'Manage pasture',
    description: 'Assign or release pasture ground.',
    toolName: 'manage_pasture',
    targetArg: 'field_id',
    targetEntity: 'field',
  },
  {
    id: 'buy-livestock',
    verb: 'animals',
    label: 'Buy animals',
    description: 'Purchase livestock into the farm.',
    toolName: 'buy_livestock',
  },
  {
    id: 'feed',
    verb: 'animals',
    label: 'Feed a herd',
    description: 'Deliver feed to a herd.',
    toolName: 'manage_livestock',
    targetArg: 'herd_id',
    targetEntity: 'herd',
    fixedArgs: { action: 'feed' },
  },
  {
    id: 'water',
    verb: 'animals',
    label: 'Water a herd',
    description: 'Fill or thaw herd water.',
    toolName: 'manage_livestock',
    targetArg: 'herd_id',
    targetEntity: 'herd',
    fixedArgs: { action: 'water' },
  },
  {
    id: 'treat',
    verb: 'animals',
    label: 'Treat a herd',
    description: 'Give a treatment and record withdrawal.',
    toolName: 'manage_livestock',
    targetArg: 'herd_id',
    targetEntity: 'herd',
    fixedArgs: { action: 'treat' },
  },
  {
    id: 'collect',
    verb: 'animals',
    label: 'Collect products',
    description: 'Collect eggs, milk, or other herd output.',
    toolName: 'manage_livestock',
    targetArg: 'herd_id',
    targetEntity: 'herd',
    fixedArgs: { action: 'collect' },
  },
  {
    id: 'herd-status',
    verb: 'animals',
    label: 'Check a herd',
    description: 'Read condition, feed, water, and alerts.',
    toolName: 'get_herd_status',
    targetArg: 'herd_id',
    targetEntity: 'herd',
  },
  {
    id: 'quarantine',
    verb: 'animals',
    label: 'Quarantine a herd',
    description: 'Hold a bought-in herd before mixing it.',
    toolName: 'quarantine_herd',
    targetArg: 'herd_id',
    targetEntity: 'herd',
  },
  {
    id: 'breed',
    verb: 'animals',
    label: 'Breed a herd',
    description: 'Start a breeding cycle.',
    toolName: 'manage_livestock',
    targetArg: 'herd_id',
    targetEntity: 'herd',
    fixedArgs: { action: 'breed' },
  },
  {
    id: 'colostrum',
    verb: 'animals',
    label: 'Feed colostrum',
    description: 'Give newborns the first milk inside their window.',
    toolName: 'manage_livestock',
    targetArg: 'herd_id',
    targetEntity: 'herd',
    fixedArgs: { action: 'colostrum' },
    extraInputs: ['calves', 'litres'],
  },
  {
    id: 'assist-birth',
    verb: 'animals',
    label: 'Assist a birth',
    description: 'Attend a calving or lambing inside the assist window.',
    toolName: 'manage_livestock',
    targetArg: 'herd_id',
    targetEntity: 'herd',
    fixedArgs: { action: 'assist_birth' },
    extraInputs: ['method', 'operatorId'],
  },
  ...ROUTINE_PROCEDURE_VERBS.map((entry) => ({
    id: entry.id,
    verb: 'animals' as const,
    label: entry.label,
    description: entry.description,
    toolName: 'manage_livestock',
    targetArg: 'herd_id',
    targetEntity: 'herd' as const,
    fixedArgs: { action: entry.procedure },
    extraInputs: ['operatorId'],
  })),
  {
    id: 'sync-protocol',
    verb: 'animals',
    label: 'Schedule a sync protocol',
    description: 'Time AI with an ovsynch, presynch or cosynch protocol.',
    toolName: 'schedule_sync_protocol',
    targetArg: 'herdId',
    targetEntity: 'herd',
    extraInputs: ['protocolId'],
  },
  {
    id: 'embryo-transfer',
    verb: 'animals',
    label: 'Transfer an embryo',
    description: 'Flush a donor herd and transfer into a recipient herd.',
    toolName: 'transfer_embryo',
    targetArg: 'recipientHerdId',
    targetEntity: 'herd',
    extraInputs: ['donorHerdId'],
  },
  {
    id: 'sell-livestock',
    verb: 'animals',
    label: 'Sell livestock',
    description: 'Sell animals from a herd.',
    toolName: 'manage_livestock',
    targetArg: 'herd_id',
    targetEntity: 'herd',
    fixedArgs: { action: 'sell' },
  },
  {
    id: 'herd-diagnostic',
    verb: 'animals',
    label: 'Run a herd diagnostic',
    description: 'Run a paid diagnostic on a herd.',
    toolName: 'run_herd_diagnostic',
    targetArg: 'herd_id',
    targetEntity: 'herd',
  },
  {
    id: 'assess-copper',
    verb: 'animals',
    label: 'Assess copper risk',
    description:
      'Read the copper band for a dose before committing it. Consumes no lot.',
    toolName: 'assess_copper_risk',
    targetArg: 'herdId',
    targetEntity: 'herd',
    extraInputs: ['productId', 'quantityKg'],
  },
  {
    id: 'dairy-bind-tank',
    verb: 'animals',
    label: 'Bind a bulk tank',
    description:
      'Attach a serviceable bulk tank to a dairy herd as its cooler.',
    toolName: 'manage_dairy',
    targetArg: 'herd_id',
    targetEntity: 'herd',
    fixedArgs: { action: 'bind_tank' },
    extraInputs: ['machine_id'],
  },
  {
    id: 'dairy-cool-tank',
    verb: 'animals',
    label: 'Emergency cool the tank',
    description: 'Paid cool-down when milk is warming too fast.',
    toolName: 'manage_dairy',
    targetArg: 'herd_id',
    targetEntity: 'herd',
    fixedArgs: { action: 'cool_tank' },
  },
  {
    id: 'dairy-service-cooler',
    verb: 'animals',
    label: 'Service the bulk-tank cooler',
    description: 'Paid cooler service sized to the day’s ambient heat.',
    toolName: 'manage_dairy',
    targetArg: 'herd_id',
    targetEntity: 'herd',
    fixedArgs: { action: 'service_cooler' },
  },
  {
    id: 'dairy-treat-mastitis',
    verb: 'animals',
    label: 'Treat mastitis',
    description: 'One paid antibiotic course; posts a milk withdrawal.',
    toolName: 'manage_dairy',
    targetArg: 'herd_id',
    targetEntity: 'herd',
    fixedArgs: { action: 'treat_mastitis' },
  },
  {
    id: 'dairy-status',
    verb: 'animals',
    label: 'Check the dairy',
    description: 'Tank temperature, cooler capacity, dump share and mastitis.',
    toolName: 'manage_dairy',
    targetArg: 'herd_id',
    targetEntity: 'herd',
    fixedArgs: { action: 'get_dairy_status' },
  },
  {
    id: 'husbandry-vaccinate',
    verb: 'animals',
    label: 'Vaccinate a herd',
    description: 'Record a vaccination and its cost.',
    toolName: 'husbandry_task',
    targetArg: 'herd_id',
    targetEntity: 'herd',
    fixedArgs: { task: 'vaccinate' },
  },
  {
    id: 'husbandry-deworm',
    verb: 'animals',
    label: 'Deworm a herd',
    description: 'Record a deworming and its cost.',
    toolName: 'husbandry_task',
    targetArg: 'herd_id',
    targetEntity: 'herd',
    fixedArgs: { task: 'deworm' },
  },
  {
    id: 'husbandry-shear',
    verb: 'animals',
    label: 'Shear a flock',
    description: 'Record shearing as a husbandry duty.',
    toolName: 'husbandry_task',
    targetArg: 'herd_id',
    targetEntity: 'herd',
    fixedArgs: { task: 'shear' },
  },
  {
    id: 'husbandry-bedding',
    verb: 'animals',
    label: 'Set bedding',
    description: 'Replace bedding in a herd’s housing.',
    toolName: 'husbandry_task',
    targetArg: 'herd_id',
    targetEntity: 'herd',
    fixedArgs: { task: 'bedding' },
  },
  {
    id: 'health-programme',
    verb: 'animals',
    label: 'Schedule a health programme',
    description: 'Add or reschedule a preventive-health task on a herd.',
    toolName: 'schedule_health_programme',
    targetArg: 'herd_id',
    targetEntity: 'herd',
    extraInputs: ['kind'],
  },
  {
    id: 'housing',
    verb: 'animals',
    label: 'Build housing',
    description: 'Create a new pen or barn.',
    toolName: 'create_housing',
  },
  {
    id: 'buy-machine',
    verb: 'market',
    label: 'Buy equipment',
    description: 'Purchase machinery from the dealer.',
    toolName: 'buy_machine',
  },
  {
    id: 'order-input',
    verb: 'market',
    label: 'Order supplies',
    description: 'Buy seed, feed, or other inputs.',
    toolName: 'order_input',
    // The handler refuses a missing or zero quantity, so the guided form has
    // to ask for the product and the quantity instead of submitting nothing.
    extraInputs: ['product', 'quantity'],
    suggested: () => ({ quantity: 1 }),
  },
  {
    id: 'hire-worker',
    verb: 'people',
    label: 'Hire a worker',
    description: 'Add a hand to the crew.',
    toolName: 'hire_worker',
  },
  {
    id: 'manage-workforce',
    verb: 'people',
    label: 'Manage the crew',
    description: 'Duties, specialties, roster gaps, and exams.',
    toolName: 'manage_workforce',
  },
  {
    id: 'train-worker',
    verb: 'people',
    label: 'Train a worker',
    description: 'Pay for a certification exam.',
    toolName: 'train_worker',
  },
  {
    id: 'sell',
    verb: 'market',
    label: 'Sell product',
    description: 'Sell stored product or livestock output.',
    toolName: 'sell_product',
  },
  {
    id: 'inventory',
    verb: 'market',
    label: 'Check inventory',
    description: 'Read what is in storage.',
    toolName: 'get_inventory',
  },
  {
    id: 'assign-task',
    verb: 'people',
    label: 'Assign a task',
    description: 'Give a worker a one-off chore for a number of hours.',
    toolName: 'assign_task',
  },
  {
    id: 'sell-spot',
    verb: 'market',
    label: 'Sell grain at spot',
    description: 'Sell a stored lot at the elevator spot quote.',
    toolName: 'sell_spot',
    extraInputs: ['signalRef'],
  },
  {
    id: 'schedule-delivery',
    verb: 'market',
    label: 'Book a delivery',
    description: 'Reserve an elevator delivery slot for a lot.',
    toolName: 'schedule_delivery',
  },
  {
    id: 'haul-load',
    verb: 'market',
    label: 'Haul a load',
    description: 'Truck a booked lot to the elevator.',
    toolName: 'haul_load',
  },
  {
    id: 'quote-inspection',
    verb: 'market',
    label: 'Quote an elevator inspection',
    description: 'Read the grade and dockage before hauling.',
    toolName: 'quote_elevator_inspection',
  },
  {
    id: 'settle-elevator',
    verb: 'market',
    label: 'Settle an elevator ticket',
    description: 'Settle a delivered load against its ticket.',
    toolName: 'settle_elevator',
  },
  {
    id: 'store-grain',
    verb: 'market',
    label: 'Store grain',
    description: 'Move a harvest lot into storage.',
    toolName: 'store_grain',
  },
  {
    id: 'hire-contractor',
    verb: 'specialist',
    label: 'Book a contractor',
    description: 'Reserve custom crew capacity for a field operation.',
    toolName: 'hire_contractor',
    targetArg: 'field_id',
    targetEntity: 'field',
    extraInputs: ['service', 'startDay', 'bookOnly'],
  },
  {
    id: 'repair-machine',
    verb: 'market',
    label: 'Repair equipment',
    description: 'Fix a machine at the shop or dealer.',
    toolName: 'repair_machine',
  },
  {
    id: 'sell-machine',
    verb: 'market',
    label: 'Sell equipment',
    description: 'Sell a machine or implement.',
    toolName: 'sell_machine',
  },
  {
    id: 'settle-specialty',
    verb: 'market',
    label: 'Deliver a specialty contract',
    description: 'Deliver stored product against a specialty contract.',
    toolName: 'settle_specialty_contract',
    extraInputs: ['contract_id', 'lot_id'],
  },
  {
    id: 'market-reports',
    verb: 'market',
    label: 'Market reports and bids',
    description: 'Enable or read reported market bids.',
    toolName: 'manage_markets',
    extraInputs: ['enabled'],
  },
  {
    id: 'sign-contract',
    verb: 'market',
    label: 'Sign a marketing contract',
    description: 'Lock in a price or minimum for a lot.',
    toolName: 'sign_marketing_contract',
    extraInputs: ['contract_id', 'quantity'],
  },
  {
    id: 'process-batch',
    verb: 'market',
    label: 'Run a processing batch',
    description: 'Turn a lot into a finished good.',
    toolName: 'process_value_added_batch',
    extraInputs: ['recipe_id', 'lot_id'],
  },
  {
    id: 'build-processing-line',
    verb: 'market',
    label: 'Build a processing line',
    description: 'Buy a value-added line with capital and daily capacity.',
    toolName: 'build_processing_line',
    extraInputs: ['kind'],
  },
  {
    id: 'sell-direct',
    verb: 'market',
    label: 'Sell to a direct channel',
    description: 'Sell a lot straight to a buyer.',
    toolName: 'sell_direct',
    extraInputs: ['channel_id', 'lot_id'],
  },
  {
    id: 'dispose',
    verb: 'market',
    label: 'Dispose or compost waste',
    description: 'Collect waste or start compost.',
    toolName: 'collect_waste',
    extraInputs: ['method'],
  },
  {
    id: 'dry-grain',
    verb: 'market',
    label: 'Dry stored grain',
    description: 'Bring a lot down to a safe moisture.',
    toolName: 'manage_storage',
    extraInputs: ['lot_id', 'target_moisture'],
  },
  {
    id: 'forecast',
    verb: 'market',
    label: 'Submit a price forecast',
    description: 'Record your own forecast for scoring.',
    toolName: 'submit_forecast',
  },
  {
    id: 'request-advice',
    verb: 'market',
    label: 'Request advice',
    description: 'Ask a paid advisor for a signal.',
    toolName: 'get_advice',
  },
  {
    id: 'open-futures',
    verb: 'market',
    label: 'Open a futures position',
    description: 'Hedge or speculate on a crop.',
    toolName: 'buy_futures',
  },
  {
    id: 'futures-curve',
    verb: 'market',
    label: 'Read the futures curve',
    description: 'Compare nearby and deferred prices.',
    toolName: 'get_futures_curve',
  },
  {
    id: 'open-option',
    verb: 'market',
    label: 'Open an option',
    description: 'Buy or sell a call or put.',
    toolName: 'open_option',
  },
  {
    id: 'settle-option',
    verb: 'market',
    label: 'Settle an option',
    description: 'Exercise or let an option expire.',
    toolName: 'settle_option',
    extraInputs: ['positionId'],
  },
  {
    id: 'close-futures',
    verb: 'market',
    label: 'Close a futures position',
    description: 'Settle P&L and release margin.',
    toolName: 'close_position',
    extraInputs: ['positionId'],
  },
  {
    id: 'deposit-margin',
    verb: 'market',
    label: 'Deposit futures margin',
    description: 'Cure a margin call before the liquidation deadline.',
    toolName: 'deposit_futures_margin',
    extraInputs: ['positionId', 'amountCents'],
  },
  {
    id: 'limit-order',
    verb: 'market',
    label: 'Place a limit order',
    description: 'Work an order at your price.',
    toolName: 'place_limit_order',
  },
  {
    id: 'residue-test',
    verb: 'market',
    label: 'Run a residue test',
    description: 'Check a lot for residues before sale.',
    toolName: 'run_residue_test',
  },
  {
    id: 'sample-lot',
    verb: 'market',
    label: 'Sample a lot',
    description: 'Test weight, protein and quality.',
    toolName: 'sample_lot',
  },
  {
    id: 'milk-test',
    verb: 'animals',
    label: 'Test milk',
    description: 'Read components and somatic cell count.',
    toolName: 'milk_test',
  },
  {
    id: 'poultry-register',
    verb: 'animals',
    label: 'Register a poultry flock',
    description: 'Turn on the poultry lifecycle for a flock.',
    toolName: 'manage_poultry',
    targetArg: 'herd_id',
    targetEntity: 'herd',
    fixedArgs: { action: 'register' },
  },
  {
    id: 'poultry-incubate',
    verb: 'animals',
    label: 'Set incubator eggs',
    description: 'Load eggs into the incubator for a flock.',
    toolName: 'manage_poultry',
    targetArg: 'herd_id',
    targetEntity: 'herd',
    fixedArgs: { action: 'set_eggs' },
    extraInputs: ['eggs'],
  },
  {
    id: 'poultry-place',
    verb: 'animals',
    label: 'Place hatched chicks',
    description: 'Move a hatched batch into the flock.',
    toolName: 'manage_poultry',
    targetArg: 'herd_id',
    targetEntity: 'herd',
    fixedArgs: { action: 'place' },
    extraInputs: ['batch_id'],
  },
  {
    id: 'poultry-light',
    verb: 'animals',
    label: 'Set layer lighting',
    description: 'Set the daily photoperiod for a layer flock.',
    toolName: 'manage_poultry',
    targetArg: 'herd_id',
    targetEntity: 'herd',
    fixedArgs: { action: 'light' },
    extraInputs: ['hours', 'batch_id'],
  },
  {
    id: 'poultry-molt',
    verb: 'animals',
    label: 'Force a molt',
    description: 'Start a forced molt to reset the laying cycle.',
    toolName: 'manage_poultry',
    targetArg: 'herd_id',
    targetEntity: 'herd',
    fixedArgs: { action: 'molt' },
    extraInputs: ['batch_id'],
  },
  {
    id: 'poultry-retire',
    verb: 'animals',
    label: 'Cull or retire birds',
    description: 'Remove spent or unproductive birds from a flock.',
    toolName: 'cull_livestock',
    targetArg: 'herd_id',
    targetEntity: 'herd',
    extraInputs: ['head_count'],
  },
  {
    id: 'poultry-status',
    verb: 'animals',
    label: 'Check the flock',
    description: 'Read hatchery, batch and laying status.',
    toolName: 'manage_poultry',
    targetArg: 'herd_id',
    targetEntity: 'herd',
    fixedArgs: { action: 'status' },
  },
  {
    id: 'dairy-dry-off',
    verb: 'animals',
    label: 'Dry off a cow',
    description:
      'End lactation at the dry-off decision and show milk forgone against feed saved.',
    toolName: 'manage_livestock',
    targetArg: 'herd_id',
    targetEntity: 'herd',
    fixedArgs: { action: 'dry_off' },
  },
  {
    id: 'release-beneficials',
    verb: 'animals',
    label: 'Release beneficials',
    description:
      'Release a beneficial insect on a field to suppress its target pest guilds.',
    toolName: 'release_beneficials',
    targetArg: 'field_id',
    targetEntity: 'field',
    extraInputs: ['beneficialId', 'beneficial_id', 'lotId', 'lot_id'],
  },
  {
    id: 'species-chore',
    verb: 'animals',
    label: 'Run a species chore',
    description:
      'Collect eggs, walk the guardian dogs, check a brooder or pick up mortality.',
    toolName: 'perform_species_chore',
    targetArg: 'herd_id',
    targetEntity: 'herd',
    extraInputs: ['choreId', 'operatorId'],
  },
  {
    id: 'herd-work-schedule',
    verb: 'animals',
    label: 'Book a herd-work day',
    description: 'Schedule a trim, weigh or drench session for a herd.',
    toolName: 'manage_herd_work',
    targetArg: 'herdId',
    targetEntity: 'herd',
    fixedArgs: { action: 'schedule' },
    extraInputs: ['kind', 'day'],
  },
  {
    id: 'herd-work-weigh',
    verb: 'animals',
    label: 'Run a weigh session',
    description: 'Weigh and draft the herd, then read the growth curve.',
    toolName: 'manage_herd_work',
    fixedArgs: { action: 'weigh' },
    extraInputs: ['sessionId'],
  },
  {
    id: 'herd-work-trim',
    verb: 'animals',
    label: 'Run a hoof-trim session',
    description: 'Trim hooves on a booked herd-work session.',
    toolName: 'manage_herd_work',
    fixedArgs: { action: 'hoof_trim' },
    extraInputs: ['sessionId'],
  },
  {
    id: 'herd-work-drench',
    verb: 'animals',
    label: 'Drench a herd',
    description:
      'Give a FEC-directed drench; the engine derives the egg count from the last test.',
    toolName: 'manage_herd_work',
    fixedArgs: { action: 'drench' },
    extraInputs: ['sessionId', 'product'],
  },
  {
    id: 'scout-wildlife',
    verb: 'crops',
    label: 'Scout wildlife',
    description:
      'Pay for a vertebrate-pest scouting visit; activates the damage model on the field.',
    toolName: 'scout_wildlife',
    targetArg: 'field_id',
    targetEntity: 'field',
  },
  {
    id: 'install-wildlife-control',
    verb: 'crops',
    label: 'Install wildlife control',
    description:
      'Buy a fence, netting, repellent or rodent control; below-threshold buys are refused.',
    toolName: 'install_wildlife_control',
    targetArg: 'field_id',
    targetEntity: 'field',
    extraInputs: ['control_id', 'controlId'],
  },
  {
    id: 'manage-bees',
    verb: 'animals',
    label: 'Manage bees',
    description: 'Inspect hives, queens, feed, treatments and honey.',
    toolName: 'manage_bees',
  },
  {
    id: 'fish-pond-status',
    verb: 'animals',
    label: 'Check fish ponds',
    description: 'Grow-out days, survival, oxygen and harvest readiness.',
    toolName: 'get_fish_pond_status',
  },
  {
    id: 'stock-fish-pond',
    verb: 'animals',
    label: 'Stock a fish pond',
    description: 'Buy fingerlings for a built pond.',
    toolName: 'stock_fish_pond',
    extraInputs: ['pondId', 'fingerlings'],
  },
  {
    id: 'harvest-fish-pond',
    verb: 'animals',
    label: 'Harvest a fish pond',
    description:
      'Harvest a stocked pond into a saleable fish lot against a harvest work order.',
    toolName: 'harvest_fish_pond',
    extraInputs: ['pondId', 'workOrderId', 'work_order_id'],
  },
  {
    id: 'certification',
    verb: 'market',
    label: 'Apply for certification',
    description: 'Start or renew a certification.',
    toolName: 'apply_certification',
  },
  {
    id: 'welfare',
    verb: 'animals',
    label: 'Read the welfare report',
    description: 'Audit welfare and its premium.',
    toolName: 'get_welfare_report',
  },
  {
    id: 'chain-audit',
    verb: 'market',
    label: 'Audit a supply chain',
    description: 'Record a traceability audit.',
    toolName: 'record_chain_audit',
  },
  {
    id: 'buyers',
    verb: 'market',
    label: 'Buyer directory',
    description: 'Compare standing and terms.',
    toolName: 'get_market_standing',
  },
  {
    id: 'nav',
    verb: 'specialist',
    label: 'View the balance sheet',
    description: 'Assets, liabilities and NAV.',
    toolName: 'get_nav_breakdown',
  },
  {
    id: 'rank-buyers',
    verb: 'market',
    label: 'Rank buyers',
    description: 'Compare elevator bids and capacity.',
    toolName: 'get_elevator_matrix',
  },
  {
    id: 'appeal-default',
    verb: 'market',
    label: 'Appeal a contract default',
    description: 'Challenge a default marker.',
    toolName: 'appeal_contract_default',
  },
  {
    id: 'contract-options',
    verb: 'market',
    label: 'Roll a contract',
    description: 'Roll or cancel a contract window.',
    toolName: 'roll_forward_contract',
  },
  {
    id: 'coop-deliver',
    verb: 'market',
    label: 'Deliver to the co-op',
    description: 'Deliver product for patronage.',
    toolName: 'deliver_to_coop',
  },
  {
    id: 'process-livestock',
    verb: 'animals',
    label: 'Send animals to processing',
    description: 'Book slaughter or custom processing.',
    toolName: 'send_to_processing',
  },
  {
    id: 'auction-livestock',
    verb: 'animals',
    label: 'Auction livestock',
    description: 'Send animals through the ring.',
    toolName: 'manage_livestock',
    targetArg: 'herd_id',
    targetEntity: 'herd',
  },
  {
    id: 'negotiate',
    verb: 'market',
    label: 'Settle a negotiation',
    description: 'Close a negotiated sale.',
    toolName: 'settle_negotiated_sale',
  },
  {
    id: 'cull',
    verb: 'animals',
    label: 'Cull an animal',
    description: 'Remove a low-value animal.',
    toolName: 'cull_livestock',
    targetArg: 'herd_id',
    targetEntity: 'herd',
  },
  {
    id: 'auction-machine',
    verb: 'market',
    label: 'List a machine auction',
    description: 'Auction a machine or implement.',
    toolName: 'list_machine_auction',
  },
  {
    id: 'sell-land',
    verb: 'market',
    label: 'Sell land',
    description: 'List or sell a parcel.',
    toolName: 'sell_land',
  },
  {
    id: 'bid-land',
    verb: 'market',
    label: 'Bid on a land auction',
    description: 'Bid for a parcel at auction.',
    toolName: 'bid_on_land_auction',
  },
  {
    id: 'buy-land',
    verb: 'market',
    label: 'Buy a parcel',
    description: 'Buy a parcel at the quoted price plus closing costs.',
    toolName: 'buy_land',
    extraInputs: ['parcelId'],
  },
  {
    id: 'enroll-crp',
    verb: 'market',
    label: 'Enroll a parcel in CRP',
    description: 'Put an eligible parcel into the conservation reserve.',
    toolName: 'enroll_crp',
    extraInputs: ['parcelId', 'leaseId'],
  },
  {
    id: 'energy',
    verb: 'market',
    label: 'Convert a field to energy',
    description: 'Put ground into solar or wind.',
    toolName: 'convert_field_to_energy',
    targetArg: 'field_id',
    targetEntity: 'field',
  },
  {
    id: 'sell-power',
    verb: 'market',
    label: 'Sell surplus power',
    description: 'Export power and get paid.',
    toolName: 'sell_power_export',
  },
  {
    id: 'digester',
    verb: 'market',
    label: 'Build a digester',
    description: 'Add a biogas digester.',
    toolName: 'build_digester',
  },
  {
    id: 'eco-credits',
    verb: 'market',
    label: 'Settle ecosystem credits',
    description: 'Sell verified credits.',
    toolName: 'settle_ecosystem_credits',
  },
  {
    id: 'accept-job',
    verb: 'market',
    label: 'Accept a custom job',
    description: 'Take a paid custom-work job.',
    toolName: 'accept_custom_job',
  },
  {
    id: 'sell-forage',
    verb: 'market',
    label: 'Sell forage',
    description: 'Sell hay, silage or byproduct.',
    toolName: 'sell_forage',
  },
  {
    id: 'florist',
    verb: 'market',
    label: 'Settle florist demand',
    description: 'Fill a florist order.',
    toolName: 'settle_florist_demand',
  },
  {
    id: 'agritourism',
    verb: 'market',
    label: 'Host an event',
    description: 'Offer agritourism and earn fees.',
    toolName: 'offer_agritourism',
  },
  {
    id: 'land-enterprise',
    verb: 'market',
    label: 'Enroll an easement',
    description: 'Sign a conservation or hunting easement.',
    toolName: 'enroll_land_enterprise',
  },
  {
    id: 'noncrop-claim',
    verb: 'specialist',
    label: 'File a non-crop claim',
    description: 'Claim non-crop insurance loss.',
    toolName: 'claim_non_crop_loss',
  },
  {
    id: 'pp-claim',
    verb: 'specialist',
    label: 'File a prevented-planting claim',
    description: 'Claim prevented planting indemnity.',
    toolName: 'claim_prevented_planting',
  },
  {
    id: 'enroll-insurance',
    verb: 'specialist',
    label: 'Enroll insurance',
    description: 'Sign up for revenue protection.',
    toolName: 'enroll_insurance',
  },
  {
    id: 'pledge',
    verb: 'specialist',
    label: 'Pledge collateral',
    description: 'Use a warehouse receipt as security.',
    toolName: 'pledge_collateral',
  },
  {
    id: 'release-lien',
    verb: 'market',
    label: 'Release a lien',
    description:
      'Record lender consent after payoff so pledged collateral can be sold.',
    toolName: 'release_lien',
    extraInputs: ['collateral_id'],
  },
  {
    id: 'pay-off-lien',
    verb: 'market',
    label: 'Pay off a lien',
    description:
      'Pay the operating debt in full to obtain the posted lien payoff.',
    toolName: 'pay_off_lien',
    extraInputs: ['collateral_id'],
  },
  {
    id: 'borrow',
    verb: 'market',
    label: 'Draw on the operating line',
    description: 'Borrow against the operating line when cash is short.',
    toolName: 'borrow_operating_line',
  },
  {
    id: 'repay',
    verb: 'market',
    label: 'Repay the operating line',
    description: 'Pay down borrowed operating money.',
    toolName: 'repay_operating_line',
  },
  {
    id: 'refinance',
    verb: 'market',
    label: 'Refinance a loan',
    description: 'Replace a loan with new terms.',
    toolName: 'refinance_loan',
  },
  {
    id: 'tax-election',
    verb: 'market',
    label: 'Set a tax election',
    description: 'Choose how the farm files, such as cash or accrual.',
    toolName: 'set_tax_election',
  },
  {
    id: 'lease-status',
    verb: 'market',
    label: 'Read lease status',
    description: 'See each lease, its term and the next notice date.',
    toolName: 'get_lease_status',
  },
  {
    id: 'lease-notice',
    verb: 'market',
    label: 'Give lease notice',
    description: 'Start the notice period on a lease.',
    toolName: 'give_lease_notice',
  },
  {
    id: 'lease-end',
    verb: 'market',
    label: 'Terminate a lease',
    description: 'End a lease and release the land.',
    toolName: 'terminate_lease',
  },
  {
    id: 'lease-settle',
    verb: 'market',
    label: 'Settle a lease negotiation',
    description: 'Close a negotiated lease on agreed terms.',
    toolName: 'settle_negotiated_lease',
  },
  {
    id: 'negotiation-open',
    verb: 'market',
    label: 'Open a negotiation',
    description: 'Start a negotiation round with a counterparty.',
    toolName: 'open_negotiation',
  },
  {
    id: 'negotiation-offer',
    verb: 'market',
    label: 'Make an offer',
    description: 'Counter an offer inside a negotiation.',
    toolName: 'make_negotiation_offer',
  },
  {
    id: 'negotiation-reopen',
    verb: 'market',
    label: 'Reopen a negotiation',
    description:
      'Reopen an expired, refused or withdrawn negotiation under the same session id.',
    toolName: 'reopen_negotiation',
  },
  {
    id: 'hire-market',
    verb: 'people',
    label: "Browse the hire market",
    description: 'Compare available workers, their asking wage and skills.',
    toolName: 'get_hire_market',
  },
  {
    id: 'pay-payroll',
    verb: 'people',
    label: 'Pay payroll',
    description: 'Settle wages, withholding and workers’ comp before the due day.',
    toolName: 'pay_payroll',
  },
  {
    id: 'buy-ppe',
    verb: 'people',
    label: 'Buy protective equipment',
    description: 'Stock the gear that lowers crew injury risk.',
    toolName: 'buy_ppe',
  },
  {
    id: 'file-acreage',
    verb: 'market',
    label: 'File the acreage report',
    description: 'Report planted acres for the farm program year.',
    toolName: 'file_acreage_report',
  },
  {
    id: 'refuel',
    verb: 'market',
    label: 'Refuel a machine',
    description: 'Fill a machine’s tank before it runs dry.',
    toolName: 'refuel',
  },
  {
    id: 'advance-phase',
    verb: 'advance',
    label: 'Finish this phase',
    description: 'Close the phase and move the clock.',
    toolName: 'end_phase',
  },
  {
    id: 'advance-day',
    verb: 'advance',
    label: 'Skip to tomorrow',
    description: 'Advance a whole day.',
    toolName: 'advance_one_day',
  },
];

function fieldTargets(context: TurnContext): GameTarget[] {
  return context.fields.map((field, index) => {
    const record = asRecord(field);
    const id =
      pickString(record, ['fieldId', 'field_id', 'id']) ?? `field-${index + 1}`;
    const crop = pickString(record, ['cropId', 'crop', 'cropName']);
    const stage = pickString(record, ['stage', 'growthStage', 'status']);
    return {
      id,
      label: id,
      ...(crop === undefined && stage === undefined
        ? {}
        : { detail: [crop ?? 'fallow', stage].filter(Boolean).join(' · ') }),
    };
  });
}

function herdTargets(context: TurnContext): GameTarget[] {
  return context.herds.map((herd, index) => {
    const record = asRecord(herd);
    const id =
      pickString(record, ['herdId', 'herd_id', 'id']) ?? `herd-${index + 1}`;
    const species = pickString(record, ['speciesId', 'species', 'kind']);
    const head = record['head'] ?? record['headCount'];
    return {
      id,
      label: id,
      ...(species === undefined && head === undefined
        ? {}
        : {
            detail: [
              species,
              head === undefined ? undefined : `${String(head)} head`,
            ]
              .filter(Boolean)
              .join(' · '),
          }),
    };
  });
}

function targetsFor(
  entity: GameActionDefinition['targetEntity'],
  context: TurnContext,
): GameTarget[] {
  if (entity === 'field') return fieldTargets(context);
  if (entity === 'herd') return herdTargets(context);
  return [];
}

const entityOptionsCache = new WeakMap<
  TurnContext,
  Record<string, readonly { readonly value: string; readonly label: string }[]>
>();

function entityOptions(
  context: TurnContext,
  key: string,
): GameOption[] | undefined {
  let all = entityOptionsCache.get(context);
  if (all === undefined) {
    all = buildEntityOptions(context);
    entityOptionsCache.set(context, all);
  }
  const options = all[key] ?? all[`${key}Id`] ?? all[`${key}_id`];
  if (options === undefined || options.length === 0) return undefined;
  return options.map((option) => ({
    value: option.value,
    label: option.label,
  }));
}

function resolveTargetArg(tool: ToolView, preferred: string): string {
  const properties = asRecord(tool.inputSchema['properties']);
  if (properties[preferred] !== undefined) return preferred;
  const camel = camelCase(preferred);
  return properties[camel] === undefined ? preferred : camel;
}

function missingRequiredKeys(
  schema: Record<string, unknown>,
  provided: ReadonlySet<string>,
): string[] {
  const missing = new Set<string>();
  const required = Array.isArray(schema['required'])
    ? schema['required'].filter((key): key is string => typeof key === 'string')
    : [];
  for (const key of required) {
    if (!provided.has(key)) missing.add(key);
  }
  const allOf = Array.isArray(schema['allOf']) ? schema['allOf'] : [];
  for (const clause of allOf) {
    const anyOf = Array.isArray(asRecord(clause)['anyOf'])
      ? (asRecord(clause)['anyOf'] as readonly unknown[])
      : [];
    if (anyOf.length === 0) continue;
    const satisfied = anyOf.some((alternative) => {
      const requiredAlt = asRecord(alternative)['required'];
      return (
        Array.isArray(requiredAlt) &&
        requiredAlt.every(
          (entry) => typeof entry === 'string' && provided.has(entry),
        )
      );
    });
    if (satisfied) continue;
    const first = asRecord(anyOf[0])['required'];
    const key = Array.isArray(first) ? first[0] : undefined;
    if (typeof key === 'string' && !provided.has(key)) missing.add(key);
  }
  return [...missing];
}

function inputForArg(
  context: TurnContext,
  key: string,
  property: Record<string, unknown>,
): GameInput {
  const hint =
    typeof property['description'] === 'string'
      ? property['description']
      : undefined;
  const title =
    typeof property['title'] === 'string' ? property['title'] : humanize(key);
  const options = entityOptions(context, key);
  const enumValues = Array.isArray(property['enum'])
    ? property['enum']
    : undefined;
  const enumNames = Array.isArray(property['enumNames'])
    ? property['enumNames']
    : undefined;
  if (options !== undefined && options.length > 0) {
    return {
      key,
      label: title,
      kind: 'select',
      options,
      ...(hint === undefined ? {} : { hint }),
    };
  }
  if (enumValues !== undefined) {
    return {
      key,
      label: title,
      kind: 'select',
      options: enumValues.map((value, index) => ({
        value: String(value),
        label:
          typeof enumNames?.[index] === 'string'
            ? String(enumNames[index])
            : String(value),
      })),
      ...(property['default'] === undefined
        ? {}
        : { defaultValue: property['default'] as string }),
      ...(hint === undefined ? {} : { hint }),
    };
  }
  if (property['type'] === 'boolean') {
    return {
      key,
      label: title,
      kind: 'boolean',
      defaultValue: property['default'] === true,
      ...(hint === undefined ? {} : { hint }),
    };
  }
  if (property['type'] === 'number' || property['type'] === 'integer') {
    return {
      key,
      label: title,
      kind: 'number',
      ...(typeof property['minimum'] === 'number'
        ? { min: property['minimum'] }
        : {}),
      ...(typeof property['maximum'] === 'number'
        ? { max: property['maximum'] }
        : {}),
      step: property['type'] === 'integer' ? 1 : 0.01,
      ...(typeof property['default'] === 'number'
        ? { defaultValue: property['default'] }
        : {}),
      ...(hint === undefined ? {} : { hint }),
    };
  }
  const allowEmpty = key === 'machine_id' || key === 'operator';
  return {
    key,
    label: title,
    kind: 'text',
    ...(allowEmpty ? { allowEmpty: true } : {}),
    ...(allowEmpty
      ? {
          hint:
            hint ??
            'Leave blank to let the farm bind a free capable machine and operator.',
        }
      : hint === undefined
        ? {}
        : { hint }),
    ...(typeof property['default'] === 'string'
      ? { defaultValue: property['default'] }
      : {}),
  };
}

function deriveInputs(
  tool: ToolView,
  provided: ReadonlySet<string>,
  context: TurnContext,
  extraInputs: readonly string[] = [],
  includeOptional = false,
): GameInput[] {
  const properties = asRecord(tool.inputSchema['properties']);
  const missing = missingRequiredKeys(tool.inputSchema, provided);
  const extras = extraInputs.filter(
    (key) =>
      properties[key] !== undefined &&
      !provided.has(key) &&
      !missing.includes(key),
  );
  const optional = includeOptional
    ? Object.keys(properties).filter(
        (key) =>
          key !== 'dry_run' &&
          !provided.has(key) &&
          !missing.includes(key) &&
          !extras.includes(key),
      )
    : [];
  const optionalSet = new Set(optional);
  return [...missing, ...extras, ...optional].slice(0, 24).map((key) => ({
    ...inputForArg(context, key, asRecord(properties[key])),
    ...(optionalSet.has(key) ? { optional: true } : {}),
  }));
}

export function buildGameActions(
  context: TurnContext | undefined,
): GameActionView[] {
  if (context === undefined) return [];
  const tools = new Map(context.tools.map((tool) => [tool.name, tool]));
  const mapped = DEFINITIONS.map((definition) => {
    const tool = tools.get(definition.toolName);
    const targets = targetsFor(definition.targetEntity, context);
    const targetArg =
      definition.targetArg === undefined || tool === undefined
        ? definition.targetArg
        : resolveTargetArg(tool, definition.targetArg);
    const fixedArgs = definition.fixedArgs ?? {};
    if (tool === undefined) {
      return {
        ...definition,
        fixedArgs,
        ...(targetArg === undefined ? {} : { targetArg }),
        available: false,
        propertyKeys: [],
        suggestedValues: {},
        reason: 'Not available yet',
        targets,
        inputs: [],
      };
    }
    const provided = new Set([
      ...Object.keys(fixedArgs),
      ...(targetArg === undefined ? [] : [targetArg]),
    ]);
    const suggestedValues = definition.suggested?.(context) ?? {};
    const inputs = deriveInputs(
      tool,
      provided,
      context,
      definition.extraInputs ?? [],
    );
    const needsTarget =
      definition.targetEntity !== undefined && targets.length === 0;
    const available = tool.available && !needsTarget;
    return {
      ...definition,
      fixedArgs,
      ...(targetArg === undefined ? {} : { targetArg }),
      available,
      domain: tool.domain,
      propertyKeys: Object.keys(asRecord(tool.inputSchema['properties'])),
      suggestedValues,
      ...(available
        ? {}
        : {
            reason: needsTarget
              ? `No ${definition.targetEntity ?? 'target'} to choose`
              : tool.prerequisite === undefined
                ? 'Not available in this phase'
                : `Requires ${tool.prerequisite}`,
          }),
      targets,
      inputs,
      acceptsDryRun: tool.acceptsDryRun,
    };
  });
  const covered = new Set(DEFINITIONS.map((definition) => definition.toolName));
  const specialist: GameActionView[] = context.tools
    .filter((tool) => tool.available && !covered.has(tool.name))
    .map((tool) => ({
      id: `tool:${tool.name}`,
      verb: 'specialist',
      label: humanize(tool.name),
      description: tool.description,
      toolName: tool.name,
      domain: tool.domain,
      propertyKeys: Object.keys(asRecord(tool.inputSchema['properties'])),
      available: true,
      suggestedValues: {},
      targets: [],
      inputs: deriveInputs(tool, new Set<string>(), context, [], true),
      acceptsDryRun: tool.acceptsDryRun,
    }));
  return [...mapped, ...specialist];
}

export function defaultChoice(action: GameActionView): GameChoice {
  const values: Record<string, unknown> = {};
  for (const input of action.inputs) {
    if (input.defaultValue !== undefined) {
      values[input.key] = input.defaultValue;
    } else if (input.kind === 'select' && input.options?.[0] !== undefined) {
      values[input.key] = input.options[0].value;
    } else if (input.kind === 'boolean') {
      values[input.key] = false;
    } else if (input.allowEmpty === true) {
      values[input.key] = '';
    }
  }
  for (const [key, entry] of Object.entries(action.suggestedValues)) {
    if (values[key] === undefined) values[key] = entry;
  }
  const firstTarget = action.targets[0];
  return {
    ...(firstTarget === undefined ? {} : { targetId: firstTarget.id }),
    values,
  };
}

export function planGameAction(
  action: GameActionView,
  choice: GameChoice,
): GameActionPlan {
  const raw = choice.values['__raw'];
  const rawArgs =
    typeof raw === 'object' && raw !== null && !Array.isArray(raw)
      ? (raw as Record<string, unknown>)
      : {};
  const values = { ...choice.values };
  delete values['__raw'];
  const args: Record<string, unknown> = {
    ...rawArgs,
    ...action.fixedArgs,
    ...values,
  };
  for (const [key, value] of Object.entries(args)) {
    if (value === '') delete args[key];
  }
  if (action.targetArg !== undefined && choice.targetId !== undefined) {
    args[action.targetArg] = choice.targetId;
  }
  const calls: BatchCall[] = [{ name: action.toolName, args }];
  return { action, calls, args };
}

export function suggestedInputValue(input: {
  readonly action: GameActionView;
  readonly choice: GameChoice;
  readonly context: TurnContext | undefined;
  readonly key: string;
}): number | undefined {
  if (input.key !== 'seed_units' || input.context === undefined) {
    return undefined;
  }
  const field = input.context.fields.find((entry) => {
    const record = asRecord(entry);
    return (
      pickString(record, ['fieldId', 'field_id', 'id']) ===
      input.choice.targetId
    );
  });
  const acres =
    field === undefined
      ? undefined
      : (() => {
          const record = asRecord(field);
          for (const key of ['acres', 'areaAcres', 'sizeAcres']) {
            const value = record[key];
            if (typeof value === 'number' && Number.isFinite(value)) {
              return value;
            }
          }
          return undefined;
        })();
  const crop = input.context.crops.find((entry) => {
    const record = asRecord(entry);
    return (
      pickString(record, ['cropId', 'crop_id', 'id']) ===
      String(input.choice.values['crop'] ?? '')
    );
  });
  const rate =
    crop === undefined
      ? undefined
      : (() => {
          const record = asRecord(crop);
          const value = record['seedRateQuantity'];
          return typeof value === 'number' && Number.isFinite(value)
            ? value
            : undefined;
        })();
  if (acres === undefined || rate === undefined) return undefined;
  return Math.round(acres * rate * 100) / 100;
}

export interface GameActionGroup {
  readonly verb: string;
  readonly actions: readonly GameActionView[];
}

export function gameActionsByVerb(
  actions: readonly GameActionView[],
): GameActionGroup[] {
  const groups = new Map<string, GameActionView[]>();
  for (const action of actions) {
    const list = groups.get(action.verb) ?? [];
    list.push(action);
    groups.set(action.verb, list);
  }
  return [...groups.entries()].map(([verb, entries]) => ({
    verb,
    actions: entries,
  }));
}

export function partitionActionGroups(groups: readonly GameActionGroup[]): {
  readonly visible: GameActionGroup[];
  readonly hidden: GameActionGroup[];
} {
  const visible: GameActionGroup[] = [];
  const hidden: GameActionGroup[] = [];
  for (const group of groups) {
    if (group.actions.some((action) => action.available)) visible.push(group);
    else hidden.push(group);
  }
  return { visible, hidden };
}
