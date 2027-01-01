import { groupBy, isDefined, isString, partition } from 'remeda';
import { match } from 'ts-pattern';
import type { UnknownRecord } from 'type-fest';
import type { BatchCall, ToolView, TurnContext } from '@/api/types.ts';
import { money } from '@/lib/format';
import {
  argFamily,
  entityKindFor,
  extraFieldsFor,
  fieldHintFor,
  looksIntegerKey,
  looksNumericKey,
  PRODUCT_CATEGORIES_BY_TOOL,
} from './action-fields.ts';
import { buildEntityOptions } from './entity-options.ts';
import { adviceSourceRows } from './sensor-plan.ts';
import type {
  ActionRisk,
  GameActionDefinition,
  GameActionPlan,
  GameActionView,
  GameChoice,
  GameInput,
  GameOption,
  GameTarget,
} from './types.ts';

// @lat: [[web-client#Web client#Game logic#Guided action catalog]]
function asRecord(value: unknown): UnknownRecord {
  return typeof value === 'object' && value !== null
    ? (value as UnknownRecord)
    : {};
}

function pickString(
  record: UnknownRecord,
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

/** Human label without the trailing "id" noise: product_id -> Product. */
function friendlyLabel(key: string): string {
  return key
    .split('.')
    .map((part) => humanize(part).replace(/\s+ids?$/i, ''))
    .filter((part) => part.length > 0)
    .join(' · ');
}

/** Last segment of a dotted nested key: stopRule.windKphMax -> windKphMax. */
function leafKey(key: string): string {
  return key.includes('.') ? key.slice(key.lastIndexOf('.') + 1) : key;
}

/** Lower is friendlier: a bare name beats an Id suffix beats a plural. */
function familyRank(key: string): number {
  if (/Ids$|_ids$/.test(key)) return 4;
  if (/_id$/.test(key)) return 3;
  if (/Id$/.test(key)) return 2;
  return 1;
}

function preferredFamilyKey(keys: readonly string[]): string | undefined {
  return [...keys].sort(
    (left, right) =>
      familyRank(left) - familyRank(right) ||
      left.length - right.length ||
      left.localeCompare(right),
  )[0];
}

const UNIT_PATTERNS: readonly (readonly [RegExp, string])[] = [
  [/_l_ac$|LPerAc$/, 'L/ac'],
  [/_lb_ac$|LbPerAc$/, 'lb/ac'],
  [/_t_ac$|TonsPerAcre$/, 't/ac'],
  [/_mm$|^mm$/, 'mm'],
  [/_cm$|^cm$/, 'cm'],
  [/Kg$|_kg$/, 'kg'],
  [/Bushels$|_bu$/, 'bu'],
  [/Litres$|_litres$/, 'L'],
  [/Acres$|_acres$/, 'acres'],
  [/Days$|_days$/, 'days'],
  [/Hours$|_hours$/, 'hours'],
  [/Pct$|_pct$/, '%'],
  [/(DepthIn|_in)$/, 'in'],
  [/Cents$/, 'cents'],
];

function unitFor(key: string): string | undefined {
  for (const [pattern, unit] of UNIT_PATTERNS) {
    if (pattern.test(key)) return unit;
  }
  return undefined;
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

/**
 * Planted acres summed over the fields that carry a crop. Used to prefill the
 * program acreage report instead of making the player retype the total.
 */
function plantedAcres(context: TurnContext): number | undefined {
  let total = 0;
  for (const raw of context.fields) {
    const record = raw as Record<string, unknown>;
    const crop = record['cropId'] ?? record['crop'];
    const acres = record['acres'];
    if (
      typeof crop === 'string' &&
      crop.length > 0 &&
      typeof acres === 'number' &&
      Number.isFinite(acres) &&
      acres > 0
    ) {
      total += acres;
    }
  }
  return total > 0 ? Math.round(total * 10) / 10 : undefined;
}

const DEFINITIONS: readonly GameActionDefinition[] = [
  {
    id: 'plant',
    verb: 'crops',
    label: 'Plant a crop',
    description: 'Put a crop in the ground.',
    toolName: 'plant_field',
    targetArg: 'field_id',
    targetEntity: 'field',
    extraInputs: ['machine_id', 'operator'],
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
    extraInputs: [
      'machine_id',
      'operator',
      'depthCm',
      'passes',
      'deepDepthCm',
      'shankSpacingCm',
    ],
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
    extraInputs: ['product_id', 'rate_lb_ac'],
  },
  {
    id: 'spray',
    verb: 'crops',
    label: 'Spray a field',
    description: 'Apply crop protection.',
    toolName: 'spray_field',
    targetArg: 'field_id',
    targetEntity: 'field',
    extraInputs: ['machine_id', 'operator', 'product_id', 'rate_l_ac'],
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
    // Header scope, mismatch acknowledgement and the combine settings are the
    // decision the pass turns on; without them they hide under More arguments.
    extraInputs: [
      'machine_id',
      'operator',
      'headerId',
      'mismatchOverride',
      'cylinderConcaveMm',
      'fanRpm',
      'groundSpeedKph',
      'rotorSpeedRpm',
      'sieveOpeningMm',
      'frostOverride',
      'trafficOverride',
    ],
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
    extraInputs: ['machine_id', 'operator'],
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
    extraInputs: ['tonsPerAcre'],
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
    id: 'establish-perennial-block',
    verb: 'crops',
    label: 'Establish a perennial block',
    description:
      'Plant a priced orchard or vine block and choose its training system.',
    toolName: 'establish_perennial_block',
    targetArg: 'field_id',
    targetEntity: 'field',
    extraInputs: ['cropId', 'trainingSystem'],
  },
  {
    id: 'tillage',
    verb: 'crops',
    label: 'Set tillage system',
    description: 'Choose how a field is worked.',
    toolName: 'set_tillage_system',
    targetArg: 'field_id',
    targetEntity: 'field',
    extraInputs: ['tillageSystem'],
  },
  {
    id: 'pasture',
    verb: 'animals',
    label: 'Manage pasture',
    description: 'Assign or release pasture ground.',
    toolName: 'manage_pasture',
    targetArg: 'field_id',
    targetEntity: 'field',
  },
  {
    id: 'pasture-rotate',
    verb: 'animals',
    label: 'Rotate paddocks',
    description: 'Move the herd to the next paddock.',
    toolName: 'rotate_pasture',
  },
  {
    id: 'pasture-graze',
    verb: 'animals',
    label: 'Graze a paddock',
    description: 'Turn the herd into a paddock.',
    toolName: 'graze_paddock',
  },
  {
    id: 'pasture-rotation-check',
    verb: 'animals',
    label: 'Check the rotation',
    description: 'Read paddock rest, cover and the next move.',
    toolName: 'check_rotation',
  },
  {
    id: 'pasture-fence-check',
    verb: 'animals',
    label: 'Check fences',
    description: 'Inspect paddock fencing before a move.',
    toolName: 'fence_check',
  },
  {
    id: 'pasture-heat-water',
    verb: 'animals',
    label: 'Heat paddock water',
    description: 'Keep trough water open on a freezing day.',
    toolName: 'heat_paddock_water',
  },
  {
    id: 'lease-pasture',
    verb: 'animals',
    label: 'Lease pasture',
    description:
      'Rent grazing acres by acre or by AUM; the rent basis, conversion and annual cost are on the animals desk lease sheet.',
    toolName: 'lease_pasture',
    extraInputs: [],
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
    extraInputs: [
      'inventoryLotId',
      'quantityKg',
      'rationId',
      'bunkCmPerHead',
      'transitionDays',
      'moldRisk',
    ],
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
    id: 'move-herd',
    verb: 'animals',
    label: 'Move a herd',
    description:
      'Move a herd into a housing entry (capacity and fence gates apply).',
    toolName: 'move_herd',
    targetArg: 'herd_id',
    targetEntity: 'herd',
    extraInputs: ['housingId', 'paddockId'],
  },
  {
    id: 'set-milking-routine',
    verb: 'animals',
    label: 'Set milking routine',
    description:
      'Choose 2x or 3x milking; 3x lifts yield about 15% and raises mastitis pressure.',
    toolName: 'manage_livestock',
    targetArg: 'herd_id',
    targetEntity: 'herd',
    fixedArgs: { action: 'set_milking' },
    extraInputs: ['timesPerDay'],
  },
  {
    id: 'minerals',
    verb: 'animals',
    label: 'Supplement minerals',
    description:
      'Dose a herd from a mineral lot; sheep need the sheep bag, not the cattle mix.',
    toolName: 'manage_livestock',
    targetArg: 'herd_id',
    targetEntity: 'herd',
    fixedArgs: { action: 'minerals' },
    extraInputs: ['inventoryLotId', 'quantityKg'],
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
    extraInputs: ['head'],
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
    id: 'shear-wool',
    verb: 'animals',
    label: 'Shear wool',
    description: 'Take the fleece and grade it from the pre-shear herd.',
    toolName: 'shear_wool',
    targetArg: 'herd_id',
    targetEntity: 'herd',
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
    id: 'respond-complaint',
    verb: 'people',
    label: 'Respond to a complaint',
    description:
      'Answer a neighbour complaint, pay the priced mitigation and restore standing.',
    toolName: 'respond_to_complaint',
    extraInputs: ['complaintId'],
  },
  {
    id: 'sell-spot',
    verb: 'market',
    label: 'Sell grain at spot',
    description: 'Sell a stored lot at the elevator spot quote.',
    toolName: 'sell_spot',
  },
  {
    id: 'sell-perennial-fruit',
    verb: 'market',
    label: 'Sell fruit lot',
    description:
      'Settle a harvested fruit lot at its recorded quality-adjusted value.',
    toolName: 'sell_perennial_fruit',
    extraInputs: ['lotId'],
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
    extraInputs: ['fieldId'],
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
    extraInputs: ['service'],
  },
  {
    id: 'repair-machine',
    verb: 'market',
    label: 'Repair equipment',
    description: 'Fix a machine at the shop or dealer.',
    toolName: 'repair_machine',
  },
  {
    id: 'inspect-infrastructure',
    verb: 'crops',
    label: 'Inspect an infrastructure asset',
    description:
      'Inspect a pump, gate, fence, lane or ditch; overdue assets can fail.',
    toolName: 'inspect_infrastructure_asset',
    extraInputs: ['assetId'],
  },
  {
    id: 'repair-infrastructure',
    verb: 'crops',
    label: 'Repair an infrastructure asset',
    description:
      'Restore a failed or worn asset to 100% and post the repair cost.',
    toolName: 'repair_infrastructure_asset',
    extraInputs: ['assetId', 'work_order_id'],
  },
  {
    id: 'dispose-infrastructure',
    verb: 'crops',
    label: 'Dispose of an infrastructure asset',
    description: 'Retire a registered asset that has no structure-sale outlet.',
    toolName: 'dispose_infrastructure_asset',
    extraInputs: ['assetId'],
  },
  {
    id: 'sell-machine',
    verb: 'market',
    label: 'Sell equipment',
    description: 'Sell a machine or implement.',
    toolName: 'sell_machine',
  },
  {
    id: 'settle-machine-auction',
    verb: 'market',
    label: 'Settle a machine auction',
    description: 'Close an open auction listing at the hammer price.',
    toolName: 'settle_machine_auction',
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
    extraInputs: ['lineId', 'lotId'],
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
    label: 'Collect waste',
    description:
      'Collect waste from the farm. Composting and deadstock disposal use their own entries.',
    toolName: 'collect_waste',
  },
  {
    id: 'dry-grain',
    verb: 'market',
    label: 'Dry stored grain',
    description: 'Bring a lot down to a safe moisture.',
    toolName: 'manage_storage',
    fixedArgs: { action: 'dry_batch' },
  },
  {
    id: 'hold-produce',
    verb: 'market',
    label: 'Record produce holding',
    description:
      'Record the temperature and humidity of a fresh-produce holding lot; the cool window prices loss at Night.',
    toolName: 'hold_produce',
  },
  {
    id: 'hold-flowers',
    verb: 'market',
    label: 'Hold cut flowers',
    description:
      'Move a bunch lot into cooler holding and record its target temperature.',
    toolName: 'manage_storage',
    fixedArgs: { action: 'hold_flowers' },
    extraInputs: ['lotId', 'temperatureC'],
  },
  {
    id: 'forecast',
    verb: 'market',
    label: 'Submit a forecast',
    description: 'Record your own weather or price forecast for scoring.',
    toolName: 'submit_forecast',
    extraInputs: [
      'subjectId',
      'variable',
      'value',
      'p10',
      'p90',
      'targetDay',
      'horizonDays',
    ],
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
    extraInputs: ['lotId', 'testKind', 'sampleId'],
  },
  {
    id: 'sample-lot',
    verb: 'market',
    label: 'Sample a lot',
    description:
      'Record a lot sample for its identity evidence and quality gates.',
    toolName: 'sample_lot',
  },
  {
    id: 'milk-test',
    verb: 'animals',
    label: 'Test milk',
    description: 'Read components and somatic cell count.',
    toolName: 'milk_test',
    targetArg: 'herd_id',
    targetEntity: 'herd',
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
    extraInputs: ['beneficialId'],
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
    extraInputs: ['control_id', 'controlId', 'advisoryOnly'],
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
    id: 'fish-pond-care',
    verb: 'animals',
    label: 'Care for a fish pond',
    description: 'Feed, aerate or treat a stocked pond.',
    toolName: 'manage_fish_pond',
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
    fixedArgs: { action: 'auction' },
    extraInputs: ['headCount'],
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
    extraInputs: ['auctionId', 'bidCents', 'bidCentsPerAcre'],
  },
  {
    id: 'buy-land',
    verb: 'market',
    label: 'Buy a parcel',
    description: 'Buy a parcel at the quoted price plus closing costs.',
    toolName: 'buy_land',
    extraInputs: ['parcelId', 'financed', 'amountCents'],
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
    id: 'settle-biogas-revenue',
    verb: 'market',
    label: 'Collect biogas revenue',
    description:
      'Collect one year of contract revenue from the installed digester.',
    toolName: 'settle_biogas_revenue',
  },
  {
    id: 'apply-digestate',
    verb: 'crops',
    label: 'Apply digestate',
    description:
      'Spread digester digestate on a field for nitrogen and organic residue.',
    toolName: 'apply_digestate',
    targetArg: 'field_id',
    targetEntity: 'field',
  },
  {
    id: 'eco-credits',
    verb: 'market',
    label: 'Settle ecosystem credits',
    description: 'Sell verified credits.',
    toolName: 'settle_ecosystem_credits',
  },
  {
    id: 'quote-job',
    verb: 'market',
    label: 'Quote a custom job',
    description:
      'See each neighbour custom-work offer with its rate, units, deadline and licence terms before accepting.',
    toolName: 'quote_custom_job',
    extraInputs: ['offerId'],
  },
  {
    id: 'accept-job',
    verb: 'market',
    label: 'Accept a custom job',
    description: 'Take a paid custom-work job.',
    toolName: 'accept_custom_job',
    extraInputs: ['offerId'],
  },
  {
    id: 'record-side-income',
    verb: 'market',
    label: 'Record side income',
    description:
      'Take an off-farm wage shift or settle a posted custom-work offer. The published owner-hour budget, phase cap and season cap apply.',
    toolName: 'record_ancillary_income',
    extraInputs: ['offFarmHours', 'wageCentsPerHour'],
  },
  {
    id: 'sell-forage',
    verb: 'market',
    label: 'Sell forage',
    description: 'Sell hay or silage.',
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
    label: 'Enroll an easement or hunting lease',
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
    id: 'warehouse-receipt',
    verb: 'market',
    label: 'Record a warehouse receipt',
    description:
      'File stored grain as collateral with its warehouse receipt.',
    toolName: 'record_warehouse_receipt',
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
    id: 'record-farm-plan',
    verb: 'market',
    label: 'Record the farm plan',
    description:
      'File this year’s whole-farm plan with revenue, expense and capital intent. Use amend to re-baseline after a pivot; the old plan stays as a version.',
    toolName: 'record_farm_plan',
  },
  {
    id: 'farm-plan-variance',
    verb: 'market',
    label: 'Compare plan with actuals',
    description:
      'Read the filed plan against realised revenue, expenses, obligations and equity.',
    toolName: 'get_farm_plan_variance',
    extraInputs: ['planId'],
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
    id: 'lease-renegotiate',
    verb: 'market',
    label: 'Renegotiate rent',
    description:
      'Ask the landlord for a new lease rent and wait for the decision deadline.',
    toolName: 'request_rent_renegotiation',
    extraInputs: ['leaseId', 'managerId', 'proposedRentCents'],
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
    id: 'negotiation-status',
    verb: 'market',
    label: 'Read a negotiation',
    description:
      'Show the rounds, offers, engine mark band and agreed price; the walk-away price stays hidden.',
    toolName: 'get_negotiation_status',
  },
  {
    id: 'negotiation-withdraw',
    verb: 'market',
    label: 'Walk away from a negotiation',
    description:
      'End a negotiation without settling; the buyer stays available to reopen.',
    toolName: 'withdraw_negotiation',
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
    label: 'Browse the hire market',
    description: 'Compare available workers, their asking wage and skills.',
    toolName: 'get_hire_market',
  },
  {
    id: 'pay-payroll',
    verb: 'people',
    label: 'Pay payroll',
    description:
      'Settle wages, withholding and workers’ comp before the due day.',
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
    suggested: (context) => {
      const planted = plantedAcres(context);
      return planted === undefined ? {} : { filedAcres: planted };
    },
  },
  {
    id: 'refuel',
    verb: 'market',
    label: 'Refuel a machine',
    description: 'Fill a machine’s tank before it runs dry.',
    toolName: 'refuel',
  },
  {
    id: 'respond-incident',
    verb: 'specialist',
    label: 'Respond to an incident',
    description:
      'Perform one playbook action on an open incident, at the engine’s cost.',
    toolName: 'respond_to_incident',
    targetArg: 'incidentId',
    targetEntity: 'incident',
    extraInputs: ['action'],
  },
  {
    id: 'protect-flood-assets',
    verb: 'specialist',
    label: 'Protect assets from a flood',
    description:
      'Move a machine to high ground or sandbag a structure for the flood window.',
    toolName: 'protect_flood_assets',
    extraInputs: ['assetId', 'payForSandbags'],
  },
  {
    id: 'raise-transplants',
    verb: 'crops',
    label: 'Raise transplants',
    description: 'Raise a batch of seedlings in a nursery or greenhouse.',
    toolName: 'raise_transplants',
    targetArg: 'fieldId',
    targetEntity: 'field',
    extraInputs: ['cropId', 'cells'],
  },
  {
    id: 'plant-transplants',
    verb: 'crops',
    label: 'Plant transplants',
    description:
      'Plant a ready nursery batch, banking its establishment bonus through the planting settlement.',
    toolName: 'plant_transplants',
    targetArg: 'fieldId',
    targetEntity: 'field',
    extraInputs: ['batchId', 'frostOverride'],
  },
  {
    id: 'build-fish-pond',
    verb: 'animals',
    label: 'Build a fish pond',
    description: 'Build a pond on an owned, unoccupied field.',
    toolName: 'build_fish_pond',
    targetArg: 'field_id',
    targetEntity: 'field',
    extraInputs: ['acres'],
  },
  {
    id: 'plant-intercrop',
    verb: 'crops',
    label: 'Plant an intercrop companion',
    description: 'Interseed a companion into a standing crop.',
    toolName: 'plant_intercrop',
    targetArg: 'field_id',
    targetEntity: 'field',
    extraInputs: ['companionId'],
  },
  {
    id: 'terminate-intercrop',
    verb: 'crops',
    label: 'Terminate an intercrop companion',
    description: 'End a companion crop and bank its nitrogen credit.',
    toolName: 'terminate_intercrop',
    targetArg: 'field_id',
    targetEntity: 'field',
  },
  {
    id: 'donate',
    verb: 'market',
    label: 'Donate to the food bank or town',
    description: 'Give cash or product; the intake cap and standing rules apply.',
    toolName: 'donate',
    extraInputs: ['neighbourId', 'product', 'lotId', 'quantity'],
  },
  {
    id: 'consult',
    verb: 'specialist',
    label: 'Consult a specialist',
    description: 'Request, read or follow up a paid specialist consultation.',
    toolName: 'manage_consultation',
    extraInputs: ['specialistId', 'topic', 'brief'],
  },
  {
    id: 'mix-tmr',
    verb: 'animals',
    label: 'Mix a TMR ration',
    description: 'Mix hay, silage, grain, protein and mineral lots into a TMR.',
    toolName: 'mix_tmr',
    extraInputs: [
      'machineId',
      'herdId',
      'hayLotId',
      'hayKg',
      'silageLotId',
      'silageKg',
      'grainLotId',
      'grainKg',
      'proteinLotId',
      'proteinKg',
      'mineralLotId',
      'mineralKg',
      'padWaterFraction',
      'padTemperatureC',
      'silageFrozen',
      'haySoaked',
      'trafficOverride',
    ],
  },
  {
    id: 'roll-futures',
    verb: 'market',
    label: 'Roll a futures position',
    description: 'Move an open futures position to a later delivery day.',
    toolName: 'roll_futures',
    extraInputs: ['positionId', 'deliveryDay'],
  },
  {
    id: 'farm-plan-status',
    verb: 'market',
    label: 'Read the farm plan',
    description: 'See the filed plan and its current status.',
    toolName: 'get_farm_plan_status',
    extraInputs: ['planId'],
  },
  {
    id: 'predation',
    verb: 'animals',
    label: 'Manage predation and hygiene',
    description:
      'Register a herd, install controls, assign a guardian, dispose of deadstock or run a hygiene round.',
    toolName: 'manage_predation',
    targetArg: 'herd_id',
    targetEntity: 'herd',
    extraInputs: [
      'action',
      'guardianHerdId',
      'controlId',
      'permit',
      'disposalMethod',
    ],
  },
  {
    id: 'hta-price',
    verb: 'market',
    label: 'Price an HTA contract',
    description: 'Lock the delivery reference price on an open HTA contract.',
    toolName: 'price_hta',
    extraInputs: ['contractId', 'signalRef'],
  },
  {
    id: 'process-animals',
    verb: 'animals',
    label: 'Process animals into product',
    description: 'Consume cull or processing head and mint a catalog-priced lot.',
    toolName: 'process_livestock',
    targetArg: 'herd_id',
    targetEntity: 'herd',
    extraInputs: ['headCount', 'product'],
  },
  {
    id: 'husbandry-dispose',
    verb: 'animals',
    label: 'Dispose of deadstock',
    description: 'Record deadstock disposal with its method and fee.',
    toolName: 'husbandry_task',
    targetArg: 'herd_id',
    targetEntity: 'herd',
    fixedArgs: { task: 'dispose' },
  },
  {
    id: 'walk-guardian-dogs',
    verb: 'animals',
    label: 'Walk the guardian dogs',
    description: 'Run the daily guardian patrol to keep protection fresh.',
    toolName: 'perform_species_chore',
    targetArg: 'herd_id',
    targetEntity: 'herd',
    fixedArgs: { choreId: 'walk_guardian_dogs' },
    extraInputs: ['operatorId'],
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
  {
    id: 'aerate-grain',
    verb: 'market',
    label: 'Aerate stored grain',
    description:
      'Run the bin fan to cool or dry a lot using today’s air; the engine prices the fan hours.',
    toolName: 'manage_storage',
    fixedArgs: { action: 'aerate' },
    extraInputs: ['lotId', 'airflowHours'],
  },
  {
    id: 'water-ops-status',
    verb: 'animals',
    label: 'Read water operations',
    description:
      'Frost protection, stock water, heaters, pivots, outlets and winterisation in one read.',
    toolName: 'manage_water_ops',
    fixedArgs: { action: 'status' },
  },
  {
    id: 'frost-protect',
    verb: 'crops',
    label: 'Arm frost protection',
    description: 'Arm frost protection for the next night on a field.',
    toolName: 'manage_water_ops',
    targetArg: 'field_id',
    targetEntity: 'field',
    fixedArgs: { action: 'frost' },
  },
  {
    id: 'stock-water-check',
    verb: 'animals',
    label: 'Check stock water',
    description: 'Check a herd’s stock water and trough.',
    toolName: 'manage_water_ops',
    targetArg: 'herd_id',
    targetEntity: 'herd',
    fixedArgs: { action: 'trough' },
  },
  {
    id: 'trough-heater',
    verb: 'animals',
    label: 'Install a trough heater',
    description: 'Heat a herd’s trough so it does not freeze.',
    toolName: 'manage_water_ops',
    targetArg: 'herd_id',
    targetEntity: 'herd',
    fixedArgs: { action: 'heater' },
  },
  {
    id: 'pivot-service',
    verb: 'crops',
    label: 'Service a pivot',
    description:
      'Service pivot uniformity; service does not winterise the system.',
    toolName: 'manage_water_ops',
    targetArg: 'field_id',
    targetEntity: 'field',
    fixedArgs: { action: 'pivot' },
  },
  {
    id: 'winterise-water',
    verb: 'crops',
    label: 'Winterise irrigation',
    description: 'Close out an irrigated field before the hard-freeze deadline.',
    toolName: 'manage_water_ops',
    targetArg: 'field_id',
    targetEntity: 'field',
    fixedArgs: { action: 'winterise' },
  },
  {
    id: 'drainage-outlet',
    verb: 'crops',
    label: 'Set the drainage outlet',
    description: 'Choose free or controlled drainage for a field.',
    toolName: 'manage_water_ops',
    targetArg: 'field_id',
    targetEntity: 'field',
    fixedArgs: { action: 'outlet' },
    extraInputs: ['mode'],
  },
  {
    id: 'drainage-block',
    verb: 'crops',
    label: 'Block a tile outlet',
    description: 'Hold water back by blocking the tile outlet.',
    toolName: 'manage_water_ops',
    targetArg: 'field_id',
    targetEntity: 'field',
    fixedArgs: { action: 'block' },
  },
  {
    id: 'drainage-unblock',
    verb: 'crops',
    label: 'Unblock a tile outlet',
    description: 'Reopen a blocked tile outlet so the field drains.',
    toolName: 'manage_water_ops',
    targetArg: 'field_id',
    targetEntity: 'field',
    fixedArgs: { action: 'unblock' },
  },
  {
    id: 'manage-forage',
    verb: 'forage',
    label: 'Manage forage',
    description:
      'Move, store or test forage; the lab test returns RFV for a lot.',
    toolName: 'manage_forage',
    extraInputs: [
      'action',
      'operation',
      'lotId',
      'storageId',
      'fieldId',
      'cropId',
      'targetHeadDays',
      'note',
      'budget',
    ],
  },
  {
    id: 'force-majeure',
    verb: 'market',
    label: 'Read force majeure',
    description: 'See the force-majeure gate inputs and its status.',
    toolName: 'get_force_majeure',
  },
  {
    id: 'forecast-calibration',
    verb: 'market',
    label: 'Read forecast calibration',
    description: 'How your past forecasts resolved: count, resolved and spread.',
    toolName: 'get_forecast_calibration',
  },
  {
    id: 'lease-create',
    verb: 'market',
    label: 'Lease a parcel',
    description:
      'Lease a catalog parcel for cash rent; the rent defaults to the local cash-rent band.',
    toolName: 'create_lease',
    extraInputs: ['parcelId', 'acres', 'landlordId'],
  },
  {
    id: 'crop-share-settle',
    verb: 'market',
    label: 'Settle a crop-share lease',
    description:
      'Schedule a crop-share or flex settlement; the Night pass posts the landlord share.',
    toolName: 'settle_crop_share',
    extraInputs: [
      'leaseId',
      'structure',
      'bushels',
      'priceCentsPerUnit',
      'landlordSharePct',
    ],
  },
  {
    id: 'delegate-order',
    verb: 'people',
    label: 'Delegate a work order',
    description: 'Hand a queued order to a qualified hired hand.',
    toolName: 'delegate_work_order',
    extraInputs: ['workOrderId', 'workerId', 'managerId'],
  },
  {
    id: 'reinstruct-task',
    verb: 'people',
    label: 'Re-instruct a task',
    description:
      'Rewrite a refused or blocked task; the instruction is scored again.',
    toolName: 'reinstruct_task',
    extraInputs: ['taskId', 'instructionText', 'managerId'],
  },
  {
    id: 'org-chart',
    verb: 'people',
    label: 'Read the org chart',
    description: 'Who supervises whom, with each hand’s direct reports.',
    toolName: 'get_org_chart',
  },
  {
    id: 'task-queue',
    verb: 'people',
    label: 'Read the task queue',
    description: 'Delegated task state, progress and review outcome.',
    toolName: 'get_task_queue',
    extraInputs: ['status'],
  },
  {
    id: 'delegation-status',
    verb: 'people',
    label: 'Read delegation records',
    description: 'Persisted manager-to-worker delegations and their status.',
    toolName: 'get_delegation_status',
    extraInputs: ['workerId', 'status'],
  },
  {
    id: 'configure-machine',
    verb: 'market',
    label: 'Configure a machine',
    description:
      'Attach an implement or header to a power unit, or preview the pairing.',
    toolName: 'configure_machine',
    extraInputs: [
      'machineId',
      'attachmentId',
      'headerId',
      'cropId',
      'operation',
    ],
  },
  {
    id: 'buy-automation',
    verb: 'market',
    label: 'Buy automation',
    description:
      'Purchase a capital automation asset after its scale gate; small farms are refused.',
    toolName: 'buy_automation',
    extraInputs: ['assetKind', 'linkedId'],
  },
  {
    id: 'install-tile',
    verb: 'crops',
    label: 'Install tile drainage',
    description:
      'Install subsurface drainage on a field at catalog cost; the drained field reopens sooner.',
    toolName: 'install_tile',
    targetArg: 'field_id',
    targetEntity: 'field',
    extraInputs: ['waterwayFraction', 'wetSpotFraction'],
  },
  {
    id: 'repair-tile',
    verb: 'crops',
    label: 'Repair a tile blowout',
    description: 'Repair a blown tile run and restore drainage capacity.',
    toolName: 'repair_tile',
    targetArg: 'field_id',
    targetEntity: 'field',
  },
  {
    id: 'test-well',
    verb: 'animals',
    label: 'Test a well',
    description: 'Test a well or pump and record the service fee.',
    toolName: 'test_well',
    targetArg: 'field_id',
    targetEntity: 'field',
    extraInputs: ['wellId'],
  },
  {
    id: 'pause-work-order',
    verb: 'people',
    label: 'Pause a work order',
    description: 'Hold an active work order and record why.',
    toolName: 'pause_work_order',
    extraInputs: ['reason'],
  },
  {
    id: 'assign-report',
    verb: 'people',
    label: 'Assign a reporting line',
    description: 'Place a hand under a foreman or back under the owner.',
    toolName: 'assign_report',
  },
  {
    id: 'emergency-micro',
    verb: 'market',
    label: 'Draw an emergency micro-loan',
    description:
      'Draw against the capped emergency line; the Night pass accrues its charge.',
    toolName: 'request_emergency_micro',
  },
  {
    id: 'clear-honey-residue',
    verb: 'animals',
    label: 'Clear a honey residue block',
    description:
      'Clear a honey chemical-residue violation after disposing of the honey or re-sampling.',
    toolName: 'clear_honey_residue',
    extraInputs: ['colonyId', 'verified'],
  },
  {
    id: 'unload-grain',
    verb: 'market',
    label: 'Unload a combine tank',
    description:
      'Move grain from a combine tank into a bushel bin and clear the tank-full gate.',
    toolName: 'unload_grain',
    extraInputs: ['machineId', 'structureId', 'bushels'],
  },
  {
    id: 'verify-field',
    verb: 'crops',
    label: 'Verify field work',
    description:
      'Run a behind-the-machine check on a prior field order and record rework.',
    toolName: 'verify_field',
    extraInputs: ['workOrderId', 'checkKind', 'zoneId'],
  },
  {
    id: 'verification-status',
    verb: 'crops',
    label: 'Read verification status',
    description:
      'Accumulated check outcomes, rework and whether the clean-audit credit gate is met.',
    toolName: 'get_verification_status',
  },
  {
    id: 'insurance-status',
    verb: 'market',
    label: 'Check insurance status',
    description:
      'Read active policies, adjuster terms, deductible, premium and claim state.',
    toolName: 'get_insurance_status',
  },
  {
    id: 'residue-status',
    verb: 'crops',
    label: 'Check residue status',
    description:
      'Read a lot’s test status, residue band and plant-back window.',
    toolName: 'get_residue_status',
  },
  {
    id: 'log-certification',
    verb: 'crops',
    label: 'Log a certification record',
    description:
      'File a dated certification record for the current programme.',
    toolName: 'log_certification_record',
  },
  {
    id: 'refuel-generator',
    verb: 'market',
    label: 'Refuel generator',
    description:
      'Refuel the standby automatic-transfer generator from the yard diesel supply.',
    toolName: 'refuel_generator',
    extraInputs: ['litres'],
  },
  {
    id: 'report-grid-outage',
    verb: 'market',
    label: 'Report a grid outage',
    description:
      'Report an outage so the backup generator carries the farm load.',
    toolName: 'report_grid_outage',
  },
  {
    id: 'certifications',
    verb: 'crops',
    label: 'Check certifications',
    description:
      'Read certification programmes, record requirements and current status.',
    toolName: 'get_certifications',
  },
  {
    id: 'livestock-movements',
    verb: 'animals',
    label: 'Read livestock movements',
    description:
      'Review recorded herd movements, certificates and premovement status.',
    toolName: 'get_livestock_movements',
  },
  {
    id: 'disaster-aid-status',
    verb: 'market',
    label: 'Check disaster aid status',
    description:
      'Read disaster-aid programme status, eligibility and pending claims.',
    toolName: 'get_disaster_aid_status',
  },
  {
    id: 'report-crop-loss',
    verb: 'market',
    label: 'Report crop loss',
    description:
      'File a crop-loss claim for an insured field or livestock loss.',
    toolName: 'report_crop_loss',
  },
  {
    id: 'appeal-insurance-denial',
    verb: 'market',
    label: 'Appeal an insurance denial',
    description:
      'Appeal a denied claim with the supporting evidence the adjuster needs.',
    toolName: 'appeal_insurance_denial',
  },
  {
    id: 'option-contracts',
    verb: 'market',
    label: 'Read option contracts',
    description:
      'Review listed option strikes, premiums and open positions.',
    toolName: 'get_option_contracts',
  },
  {
    id: 'contract-terms',
    verb: 'market',
    label: 'Read contract terms',
    description:
      'Read the contract fee bands, roll and cancellation terms.',
    toolName: 'get_contract_terms',
  },
  {
    id: 'waste-status',
    verb: 'animals',
    label: 'Read waste status',
    description:
      'Read pending waste pickup days, facility capacity and collection state.',
    toolName: 'get_waste_status',
  },
  {
    id: 'ecosystem-markets',
    verb: 'market',
    label: 'Read ecosystem markets',
    description:
      'Review ecosystem-market programmes, rates, eligibility and clawbacks.',
    toolName: 'get_ecosystem_markets',
  },
  {
    id: 'sensors',
    verb: 'crops',
    label: 'Read field sensors',
    description:
      'Read installed field sensor readings, freshness and coverage.',
    toolName: 'get_sensors',
  },
  {
    id: 'lot-provenance',
    verb: 'market',
    label: 'Trace lot provenance',
    description:
      'Trace a finished lot back through batches to its source lots.',
    toolName: 'get_lot_provenance',
  },
  {
    id: 'sell-structure',
    verb: 'market',
    label: 'Sell a structure',
    description:
      'Sell a farm structure and recover its current resale value.',
    toolName: 'sell_structure',
  },
  {
    id: 'build-structure',
    verb: 'market',
    label: 'Build a structure',
    description:
      'Build a new structure and post its capital cost.',
    toolName: 'build_structure',
  },
  {
    id: 'retire-enterprise',
    verb: 'market',
    label: 'Retire an enterprise',
    description:
      'Wind down an enterprise, sell its assets and settle any remaining obligations.',
    toolName: 'retire_enterprise',
  },
  {
    id: 'apply-manure',
    verb: 'crops',
    label: 'Apply manure',
    description:
      'Apply accumulated herd manure to a field and record the nutrient update.',
    toolName: 'apply_manure',
  },
  {
    id: 'build-root-storage',
    verb: 'market',
    label: 'Build root storage',
    description:
      'Build a ventilated root-storage structure for potato and sugar-beet lots.',
    toolName: 'build_root_storage',
  },
  {
    id: 'cancel-work-order',
    verb: 'people',
    label: 'Cancel a work order',
    description:
      'Cancel an active work order and release its crew and machine slots.',
    toolName: 'cancel_work_order',
  },
  {
    id: 'manage-greenhouse',
    verb: 'crops',
    label: 'Manage greenhouse',
    description:
      'Set the protected-cultivation climate loop and record greenhouse care.',
    toolName: 'manage_greenhouse',
  },
  {
    id: 'set-autonomy-policy',
    verb: 'people',
    label: 'Set autonomy policy',
    description:
      'Set the foreman review floor and whether a manager may self-review at night.',
    toolName: 'set_autonomy_policy',
  },
  {
    id: 'subscribe',
    verb: 'market',
    label: 'Subscribe to information',
    description:
      'Prepay for a year of market, weather, agronomy or advisory information.',
    toolName: 'subscribe',
  },
  {
    id: 'bee-treatment-guard',
    verb: 'animals',
    label: 'Check bee treatment guard',
    description:
      'Report live mite load, honey on the hive, withdrawal status and whether treatment is safe.',
    toolName: 'get_bee_treatment_guard',
  },
  {
    id: 'issue-vet-script',
    verb: 'animals',
    label: 'Issue a vet script',
    description:
      'Pay the published vet-visit fee to file a vet script for a herd procedure.',
    toolName: 'issue_vet_script',
  },
  {
    id: 'aquaculture-preview',
    verb: 'animals',
    label: 'Preview pond growth',
    description:
      'Read tomorrow pond growth without mutating state.',
    toolName: 'advance_aquaculture_night',
  },
  {
    id: 'sell-fish',
    verb: 'market',
    label: 'Sell fish lots',
    description:
      'Sell fish lots at the published provisional price.',
    toolName: 'sell_fish',
  },
  {
    id: 'herd-health-status',
    verb: 'animals',
    label: 'Read herd health status',
    description:
      'Read one herd’s health, disease, withdrawal and treatment status.',
    toolName: 'get_herd_health_status',
  },
  {
    id: 'drift-risk',
    verb: 'crops',
    label: 'Check drift risk',
    description:
      'Read the continuous drift-complaint risk for neighbouring fields.',
    toolName: 'get_drift_risk',
  },
  {
    id: 'return-equipment',
    verb: 'market',
    label: 'Return shared equipment',
    description:
      'Return a machine lent to or received from a neighbour and close the loan.',
    toolName: 'return_equipment',
  },
  {
    id: 'share-equipment',
    verb: 'market',
    label: 'Share equipment',
    description:
      'Lend an owned machine to a neighbour or borrow one under a due day.',
    toolName: 'share_equipment',
  },
  {
    id: 'claim-disaster-aid',
    verb: 'market',
    label: 'Claim disaster aid',
    description:
      'Claim feed or grazing disaster aid linked to an active catalog event.',
    toolName: 'claim_disaster_aid',
  },
  {
    id: 'settle-power-export',
    verb: 'market',
    label: 'Settle power export',
    description:
      'Settle the state-metered grid export balance at the engine tariff.',
    toolName: 'settle_power_export',
  },
  {
    id: 'install-security-control',
    verb: 'market',
    label: 'Install a security control',
    description:
      'Buy a lighting, alarm, lock or GPS tracker control at a farm site.',
    toolName: 'install_security_control',
  },
  {
    id: 'record-crop-plan',
    verb: 'crops',
    label: 'Record a crop plan',
    description:
      'Record an authored crop plan and enterprise budget for a field.',
    toolName: 'record_crop_plan',
  },
  {
    id: 'fsa-payment',
    verb: 'market',
    label: 'Estimate FSA payment',
    description:
      'Read a non-payable FSA estimate for base or ARC/PLC enrolment.',
    toolName: 'get_fsa_payment',
  },
  {
    id: 'lender-status',
    verb: 'market',
    label: 'Check lender status',
    description:
      'Read borrowing base, covenant status and hypothetical lender overrides.',
    toolName: 'get_lender_status',
  },
  {
    id: 'post-custom-offer',
    verb: 'market',
    label: 'Post a custom-work offer',
    description:
      'List a custom-work offer with a published rate and available units.',
    toolName: 'post_custom_offer',
  },
  {
    id: 'chain-audit-report',
    verb: 'market',
    label: 'Run a chain audit',
    description:
      'Read lifecycle-chain duty completion and missing-record audit rows.',
    toolName: 'get_chain_audit',
  },
  {
    id: 'repair-structure',
    verb: 'market',
    label: 'Repair a structure',
    description:
      'Repair a farm structure and restore its condition and service.',
    toolName: 'repair_structure',
  },
  {
    id: 'processor-queue',
    verb: 'market',
    label: 'Read processor queue',
    description:
      'Read processor delivery queue and remaining daily slot capacity.',
    toolName: 'get_processor_queue',
  },
  {
    id: 'programs',
    verb: 'market',
    label: 'Read programs',
    description:
      'Read program applications, funds, eligibility and dated deadlines.',
    toolName: 'get_programs',
  },
  {
    id: 'variety-ranking',
    verb: 'crops',
    label: 'Rank seed varieties',
    description:
      'Rank registered and catalog seed varieties by maturity and frost risk.',
    toolName: 'get_variety_ranking',
  },
  {
    id: 'power-status',
    verb: 'market',
    label: 'Check power status',
    description:
      'Read grid availability, generator fuel, transfer switch and outage state.',
    toolName: 'get_power_status',
  },
  {
    id: 'set-automation',
    verb: 'people',
    label: 'Set automation',
    description:
      'Configure an automation rule or asset for the farm.',
    toolName: 'set_automation',
  },
  {
    id: 'cancel-ecosystem-enrollment',
    verb: 'market',
    label: 'Cancel ecosystem enrollment',
    description:
      'Cancel an ecosystem enrollment and account for permanence clawbacks.',
    toolName: 'cancel_ecosystem_enrollment',
  },
  {
    id: 'wildlife-status',
    verb: 'crops',
    label: 'Read wildlife status',
    description:
      'Read wildlife pressure, installed controls and remaining efficacy.',
    toolName: 'get_wildlife_status',
  },
];

/**
 * Inputs for tools whose handler reads a key the provider schema does not
 * declare. Every key below is read by the named handler, so the form never
 * invents an argument the engine would ignore.
 */
const SYNTHETIC_INPUTS: Readonly<Record<string, readonly GameInput[]>> = {
  'aerate-grain': [
    {
      key: 'airflowHours',
      label: 'Fan hours',
      kind: 'number',
      min: 1,
      max: 24,
      step: 1,
      integer: true,
      unit: 'hours',
      defaultValue: 24,
      hint: 'The daily fan cap is 24 hours; the engine trims to what the bin has left.',
    },
  ],
  'hold-produce': [
    {
      key: 'lotId',
      label: 'Produce lot',
      kind: 'text',
      hint: 'A fresh-produce lot currently in storage.',
    },
    {
      key: 'temperatureC',
      label: 'Holding temperature',
      kind: 'number',
      min: -30,
      max: 50,
      step: 0.5,
      unit: '°C',
      hint: 'The measured air temperature around the lot.',
    },
    {
      key: 'relativeHumidityPct',
      label: 'Relative humidity',
      kind: 'number',
      min: 0,
      max: 100,
      step: 1,
      unit: '%',
      hint: 'The measured humidity around the lot.',
    },
  ],
  'fish-pond-care': [
    {
      key: 'pondId',
      label: 'Pond',
      kind: 'text',
      hint: 'The stocked pond to work.',
    },
    {
      key: 'action',
      label: 'Pond action',
      kind: 'select',
      options: [
        { value: 'care', label: 'Care (feed, water, inspect)' },
        { value: 'aerate', label: 'Aerate (paid)' },
        { value: 'treat', label: 'Treat disease pressure (paid)' },
        { value: 'repair', label: 'Repair structure (paid per point)' },
      ],
      defaultValue: 'care',
    },
    {
      key: 'ration',
      label: 'Feed ration',
      kind: 'select',
      optional: true,
      options: [
        { value: 'plan', label: 'Plan (recommended)' },
        { value: 'under', label: 'Under-feed' },
        { value: 'over', label: 'Over-feed' },
      ],
    },
    {
      key: 'points',
      label: 'Repair points',
      kind: 'number',
      min: 0,
      step: 1,
      integer: true,
      optional: true,
      hint: 'Only for a repair; the engine prices each point.',
    },
  ],
  'warehouse-receipt': [
    {
      key: 'lotId',
      label: 'Grain lot',
      kind: 'text',
      hint: 'A stored lot id; filing makes it eligible collateral.',
    },
  ],
  'assign-report': [
    {
      key: 'workerId',
      label: 'Worker',
      kind: 'text',
      hint: 'An employed hand to place under a manager.',
    },
    {
      key: 'managerId',
      label: 'Reports to',
      kind: 'text',
      allowEmpty: true,
      hint: 'A hired foreman id; leave blank to report to the owner.',
    },
  ],
  'husbandry-dispose': [
    {
      key: 'method',
      label: 'Disposal method',
      kind: 'select',
      options: [
        { value: 'render', label: 'Rendering (pickup)' },
        {
          value: 'compost',
          label: 'Compost (needs bedding within 30 days)',
        },
      ],
      defaultValue: 'render',
      hint: 'Compost is refused without recent bedding; rendering always works.',
    },
  ],
  'emergency-micro': [
    {
      key: 'amountCents',
      label: 'Draw amount',
      kind: 'number',
      min: 1,
      max: 500000,
      step: 100,
      integer: true,
      unit: 'cents',
      hint: 'The engine caps the draw at $5,000 and refuses when no open loan or distress qualifies.',
    },
  ],
};

function fieldTargets(context: TurnContext): GameTarget[] {
  return context.fields.map((field, index) => {
    const record = asRecord(field);
    const id =
      pickString(record, ['fieldId', 'field_id', 'id']) ?? `field-${index + 1}`;
    const crop = pickString(record, ['cropId', 'crop', 'cropName']);
    const stage = pickString(record, ['stage', 'growthStage', 'status']);
    const acres =
      typeof record['acres'] === 'number' ? record['acres'] : undefined;
    const ph =
      typeof record['ph'] === 'number'
        ? record['ph']
        : typeof record['soilPh'] === 'number'
          ? record['soilPh']
          : undefined;
    return {
      id,
      label: id,
      ...(acres === undefined &&
      crop === undefined &&
      stage === undefined &&
      ph === undefined
        ? {}
        : {
            detail: [
              acres === undefined ? undefined : `${acres} ac`,
              crop ?? 'fallow',
              stage,
              ph === undefined ? undefined : `pH ${ph}`,
            ]
              .filter(isDefined)
              .join(' · '),
          }),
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

function incidentTargets(context: TurnContext): GameTarget[] {
  return (context.desks?.incidents ?? []).map((incident) => ({
    id: incident.id,
    label: `${incident.kind} · ${incident.id}`,
    detail: [
      incident.status,
      incident.severity === undefined
        ? undefined
        : `severity ${incident.severity}`,
      `deadline day ${incident.deadlineDay}`,
      incident.remainingActions.length === 0
        ? 'playbook complete'
        : `next: ${incident.remainingActions.join(', ')}`,
    ]
      .filter(isDefined)
      .join(' · '),
  }));
}

function targetsFor(
  entity: GameActionDefinition['targetEntity'],
  context: TurnContext,
): GameTarget[] {
  if (entity === 'field') return fieldTargets(context);
  if (entity === 'herd') return herdTargets(context);
  if (entity === 'incident') return incidentTargets(context);
  return [];
}

const entityOptionsCache = new WeakMap<
  TurnContext,
  ReturnType<typeof buildEntityOptions>
>();

const entityFamiliesCache = new WeakMap<TurnContext, ReadonlySet<string>>();

function entityFamilies(context: TurnContext): ReadonlySet<string> {
  let families = entityFamiliesCache.get(context);
  if (families === undefined) {
    families = new Set(Object.keys(buildEntityOptions(context)).map(argFamily));
    entityFamiliesCache.set(context, families);
  }
  return families;
}

const productIndexCache = new WeakMap<
  TurnContext,
  ReadonlyMap<string, UnknownRecord>
>();

function productIndex(
  context: TurnContext,
): ReadonlyMap<string, UnknownRecord> {
  let index = productIndexCache.get(context);
  if (index === undefined) {
    const built = new Map<string, UnknownRecord>();
    for (const raw of context.products) {
      const record = asRecord(raw);
      const id = pickString(record, ['productId', 'product_id', 'id']);
      if (id !== undefined) built.set(id, record);
    }
    index = built;
    productIndexCache.set(context, index);
  }
  return index;
}

function productCategory(
  context: TurnContext,
  productId: string,
): string | undefined {
  const record = productIndex(context).get(productId);
  return record === undefined ? undefined : pickString(record, ['category']);
}

function productDetail(
  context: TurnContext,
  productId: string,
): string | undefined {
  const record = productIndex(context).get(productId);
  if (record === undefined) return undefined;
  const price =
    typeof record['basePriceCents'] === 'number'
      ? record['basePriceCents']
      : undefined;
  const unit = typeof record['unit'] === 'string' ? record['unit'] : undefined;
  const stock =
    typeof record['stockQuantity'] === 'number'
      ? record['stockQuantity']
      : undefined;
  const parts = [
    price === undefined
      ? undefined
      : `${money(price)}${unit === undefined ? '' : `/${unit}`}`,
    stock === undefined
      ? undefined
      : `on farm ${stock}${unit === undefined ? '' : ` ${unit}`}`,
  ].filter(isDefined);
  return parts.length === 0 ? undefined : parts.join(' · ');
}

function entityDetail(
  context: TurnContext,
  family: string,
  value: string,
): string | undefined {
  if (family === 'machine') {
    const machine = context.machines.find((entry) => entry.machineId === value);
    if (machine === undefined) return undefined;
    return [
      `${machine.condition}% condition`,
      machine.fuelPct === undefined ? undefined : `${machine.fuelPct}% fuel`,
      machine.outOfService === true ? 'out of service' : undefined,
    ]
      .filter(isDefined)
      .join(' · ');
  }
  if (family === 'herd') {
    const herd = context.herds.find((entry) => entry.id === value);
    if (herd === undefined) return undefined;
    return [
      `${herd.head} head`,
      herd.speciesId,
      herd.healthPct === undefined ? undefined : `${herd.healthPct}% health`,
    ]
      .filter(isDefined)
      .join(' · ');
  }
  if (family === 'field') {
    const field = context.fields
      .map(asRecord)
      .find(
        (entry) => pickString(entry, ['fieldId', 'field_id', 'id']) === value,
      );
    if (field === undefined) return undefined;
    return [
      typeof field['acres'] === 'number' ? `${field['acres']} ac` : undefined,
      pickString(field, ['cropId', 'crop', 'cropName']) ?? 'fallow',
      pickString(field, ['stage', 'growthStage', 'status']),
    ]
      .filter(isDefined)
      .join(' · ');
  }
  if (family === 'worker') {
    const worker = context.workers
      .map(asRecord)
      .find(
        (entry) => pickString(entry, ['workerId', 'worker_id', 'id']) === value,
      );
    if (worker === undefined) return undefined;
    return [
      pickString(worker, ['role']),
      typeof worker['skill'] === 'number'
        ? `skill ${worker['skill']}`
        : undefined,
    ]
      .filter(isDefined)
      .join(' · ');
  }
  if (family === 'housing') {
    const housing = context.housings
      .map(asRecord)
      .find(
        (entry) =>
          pickString(entry, ['housingId', 'housing_id', 'id']) === value,
      );
    if (housing === undefined) return undefined;
    return [
      typeof housing['capacityHead'] === 'number'
        ? `${housing['capacityHead']} head`
        : undefined,
      pickString(housing, ['kind']),
    ]
      .filter(isDefined)
      .join(' · ');
  }
  if (family === 'species') {
    const species = (context.livestock ?? []).find(
      (entry) => entry.speciesId === value,
    );
    if (species === undefined) return undefined;
    return [
      species.purchasePriceCentsPerHead === undefined
        ? undefined
        : `${money(species.purchasePriceCentsPerHead)}/head`,
      species.housing,
    ]
      .filter(isDefined)
      .join(' · ');
  }
  if (family === 'equipment') {
    const machine = (context.desks?.equipment?.dealerMachines ?? []).find(
      (entry) => entry.id === value,
    );
    if (machine === undefined) return undefined;
    return [
      money(machine.purchasePriceCents),
      machine.usedPriceCents === undefined
        ? undefined
        : `${money(machine.usedPriceCents)} used`,
      machine.leadTimeDays === 0 ? 'in stock' : `${machine.leadTimeDays}d lead`,
    ]
      .filter(isDefined)
      .join(' · ');
  }
  if (family === 'lot') {
    const lot = context.inventory
      .map(asRecord)
      .find(
        (entry) =>
          pickString(entry, ['lotId', 'lot_id', 'inventoryLotId', 'id']) ===
          value,
      );
    if (lot === undefined) return undefined;
    return [
      pickString(lot, ['productId', 'product_id']),
      typeof lot['quantity'] === 'number'
        ? `${lot['quantity']}${typeof lot['unit'] === 'string' ? ` ${lot['unit']}` : ''}`
        : undefined,
    ]
      .filter(isDefined)
      .join(' · ');
  }
  return undefined;
}

/**
 * Input families that name the same records under a different word, so a
 * curated `operatorId` or `donorHerdId` gets the worker or herd picker instead
 * of a blind text box.
 */
const FAMILY_ALIASES: Readonly<Record<string, readonly string[]>> = {
  operator: ['worker'],
  donorherd: ['herd'],
  recipientherd: ['herd'],
  sire: ['herd'],
  dam: ['herd'],
  adviceread: ['signalref'],
  read: ['signalref'],
};

function entityOptions(
  context: TurnContext,
  key: string,
): GameOption[] | undefined {
  let all = entityOptionsCache.get(context);
  if (all === undefined) {
    all = buildEntityOptions(context);
    entityOptionsCache.set(context, all);
  }
  const leaf = leafKey(key);
  const family = argFamily(leaf);
  const kind = entityKindFor(leaf);
  const aliases = FAMILY_ALIASES[family] ?? [];
  const byAlias =
    aliases.length === 0
      ? undefined
      : Object.entries(all).find(([entry]) =>
          aliases.includes(argFamily(entry)),
        )?.[1];
  const options =
    all[leaf] ??
    all[`${leaf}Id`] ??
    all[`${leaf}_id`] ??
    Object.entries(all).find(([entry]) => argFamily(entry) === family)?.[1] ??
    byAlias ??
    (kind === undefined
      ? undefined
      : (all[kind] ??
        all[`${kind}Id`] ??
        all[`${kind}_id`] ??
        all[`${kind}s`]));
  if (options === undefined || options.length === 0) return undefined;
  const isProduct = family === 'product';
  const detailFamily = kind ?? aliases[0] ?? family;
  return options.map((option) => {
    const detail =
      option.detail ??
      (isProduct
        ? productDetail(context, option.value)
        : entityDetail(context, detailFamily, option.value));
    const category = isProduct
      ? productCategory(context, option.value)
      : undefined;
    const group =
      option.group ?? (category === undefined ? undefined : humanize(category));
    return {
      value: option.value,
      label: option.label,
      ...(detail === undefined ? {} : { detail }),
      ...(group === undefined ? {} : { group }),
      ...(option.disabled === true ? { disabled: true } : {}),
    };
  });
}

function resolveTargetArg(tool: ToolView, preferred: string): string {
  const properties = asRecord(tool.inputSchema['properties']);
  if (properties[preferred] !== undefined) return preferred;
  const camel = camelCase(preferred);
  return properties[camel] === undefined ? preferred : camel;
}

function missingRequiredKeys(
  schema: UnknownRecord,
  provided: ReadonlySet<string>,
): string[] {
  const missing = new Set<string>();
  const required = Array.isArray(schema['required'])
    ? schema['required'].filter(isString)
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

function dynamicOptions(
  toolName: string | undefined,
  key: string,
  context: TurnContext,
): GameOption[] | undefined {
  const family = argFamily(leafKey(key));
  if (toolName === 'get_advice' && family === 'source') {
    const sources = adviceSourceRows(context.desks?.information);
    return sources.length === 0
      ? undefined
      : sources.map((source) => ({
          value: source.id,
          label: humanize(source.id),
          detail: [
            source.kind,
            source.accuracy === undefined
              ? undefined
              : `accuracy ${Math.round(source.accuracy * 100)}%`,
            source.bias === undefined
              ? undefined
              : `bias ${source.bias >= 0 ? '+' : ''}${Math.round(source.bias * 100)}%`,
            source.costCents === undefined
              ? undefined
              : `${money(source.costCents)} per read`,
            source.lagDays === undefined
              ? undefined
              : `${source.lagDays} d lag`,
            source.ownerHours === undefined
              ? undefined
              : `${source.ownerHours} owner-hours`,
            source.sellsRecommendation ? 'sells recommendations' : undefined,
          ]
            .filter(isDefined)
            .join(' · '),
        }));
  }
  if (toolName === 'plant_transplants' && family === 'batch') {
    const batches = context.desks?.transplants?.batches ?? [];
    return batches.length === 0
      ? undefined
      : batches.map((batch) => ({
          value: batch.batchId,
          label: `${humanize(batch.cropId)} · ${batch.batchId}`,
          detail: [
            `${batch.cells} cells`,
            `health ${batch.healthPct}%`,
            batch.readyNow ? 'ready now' : `ready day ${batch.readyDay}`,
          ].join(' · '),
        }));
  }
  if (toolName === 'build_processing_line' && family === 'kind') {
    const catalog = context.desks?.valueAdded?.lineCatalog ?? [];
    return catalog.length === 0
      ? undefined
      : catalog.map((line) => ({ value: line.kind, label: line.label }));
  }
  if (toolName === 'hire_contractor' && family === 'service') {
    const quotes = context.desks?.contractor?.quotes;
    const entries =
      quotes === undefined
        ? []
        : Object.entries(quotes).filter(([, quote]) => quote !== undefined);
    return entries.length === 0
      ? undefined
      : entries.map(([value]) => ({ value, label: humanize(value) }));
  }
  if (toolName === 'submit_forecast' && family === 'subjectid') {
    return context.crops.length === 0
      ? undefined
      : context.crops.map((raw) => {
          const record = asRecord(raw);
          const id = pickString(record, ['cropId', 'crop_id', 'id']) ?? 'crop';
          const close = context.marketPrices.find(
            (entry) => entry.productId === id,
          );
          return {
            value: id,
            label: pickString(record, ['name', 'label']) ?? id,
            ...(close === undefined
              ? {}
              : {
                  detail: `${money(close.priceCents)}${
                    close.unit === undefined ? '' : `/${close.unit}`
                  } close`,
                }),
          };
        });
  }
  if (toolName === 'open_negotiation' && family === 'subjectid') {
    const options: GameOption[] = [];
    for (const raw of context.crops) {
      const record = asRecord(raw);
      const id = pickString(record, ['cropId', 'crop_id', 'id']);
      if (id === undefined) continue;
      options.push({
        value: id,
        label: `Crop ${pickString(record, ['name', 'label']) ?? id}`,
      });
    }
    for (const raw of context.inventory) {
      const record = asRecord(raw);
      const id = pickString(record, ['lotId', 'lot_id', 'id']);
      if (id === undefined) continue;
      options.push({
        value: id,
        label: `Lot ${id}`,
        ...(typeof record['quantity'] === 'number'
          ? {
              detail: `${record['quantity']}${
                typeof record['unit'] === 'string' ? ` ${record['unit']}` : ''
              } of ${pickString(record, ['productId', 'product_id']) ?? 'product'}`,
            }
          : {}),
      });
    }
    for (const raw of context.records) {
      const record = asRecord(raw);
      const kind = String(record['kind'] ?? '').toLowerCase();
      if (!/lease|contract/.test(kind)) continue;
      const id = typeof record['id'] === 'string' ? record['id'] : undefined;
      if (id === undefined) continue;
      options.push({ value: id, label: `${record['kind']} ${id}` });
    }
    return options.length === 0 ? undefined : options;
  }
  if (toolName === 'assign_task' && family === 'targetid') {
    const options: GameOption[] = [];
    for (const raw of context.fields) {
      const record = asRecord(raw);
      const id = pickString(record, ['fieldId', 'field_id', 'id']);
      if (id === undefined) continue;
      options.push({
        value: id,
        label: `Field ${id}`,
        ...(typeof record['acres'] === 'number'
          ? { detail: `${record['acres']} ac` }
          : {}),
      });
    }
    for (const herd of context.herds) {
      options.push({
        value: herd.id,
        label: `Herd ${herd.id}`,
        detail: `${herd.head} head`,
      });
    }
    for (const machine of context.machines) {
      options.push({
        value: machine.machineId,
        label: `Machine ${machine.name}`,
        detail: machine.machineId,
      });
    }
    for (const raw of context.workers) {
      const record = asRecord(raw);
      const id = pickString(record, ['workerId', 'worker_id', 'id']);
      if (id === undefined) continue;
      options.push({
        value: id,
        label: `Worker ${pickString(record, ['name']) ?? id}`,
      });
    }
    return options.length === 0 ? undefined : options;
  }
  return undefined;
}

function optionalKeyScore(
  key: string,
  property: UnknownRecord,
  families: ReadonlySet<string>,
  description: string,
): number {
  let score = 0;
  if (families.has(argFamily(key))) score += 4;
  if (description.toLowerCase().includes(argFamily(key))) score += 2;
  if (property['type'] !== undefined) score += 1;
  if (key === 'dry_run') score -= 5;
  return score;
}

function inputForArg(
  context: TurnContext,
  key: string,
  property: UnknownRecord,
  toolName?: string,
): GameInput | undefined {
  const curated =
    toolName === undefined ? undefined : fieldHintFor(toolName, key);
  const described =
    typeof property['description'] === 'string'
      ? property['description']
      : undefined;
  const rawOptions =
    dynamicOptions(toolName, key, context) ?? entityOptions(context, key);
  const allowedCategories =
    toolName === undefined ? undefined : PRODUCT_CATEGORIES_BY_TOOL[toolName];
  const options =
    rawOptions === undefined ||
    allowedCategories === undefined ||
    argFamily(leafKey(key)) !== 'product'
      ? rawOptions
      : (() => {
          const filtered = rawOptions.filter((option) => {
            const category = productCategory(context, option.value);
            return (
              category !== undefined && allowedCategories.includes(category)
            );
          });
          return filtered.length > 0 ? filtered : rawOptions;
        })();
  const kind = entityKindFor(key);
  const emptyEntityHint =
    kind !== undefined && (options === undefined || options.length === 0)
      ? `No ${kind} records are available yet; type an id.`
      : undefined;
  const hint = curated?.hint ?? described ?? emptyEntityHint;
  const title =
    typeof property['title'] === 'string'
      ? property['title']
      : (curated?.label ?? friendlyLabel(key));
  const enumValues = Array.isArray(property['enum'])
    ? property['enum']
    : undefined;
  const enumNames = Array.isArray(property['enumNames'])
    ? property['enumNames']
    : undefined;
  const allowEmpty =
    curated?.allowEmpty ?? (key === 'machine_id' || key === 'operator');
  const base = {
    key,
    label: title,
    ...(hint === undefined ? {} : { hint }),
    ...(curated?.example === undefined ? {} : { example: curated.example }),
    ...(curated?.blankBehavior === undefined
      ? {}
      : { blankBehavior: curated.blankBehavior }),
    ...(curated?.placeholder === undefined
      ? {}
      : { placeholder: curated.placeholder }),
    ...(allowEmpty ? { allowEmpty: true } : {}),
  };
  if (
    options !== undefined &&
    options.length > 0 &&
    curated?.kind !== 'multiselect' &&
    curated?.kind !== 'list'
  ) {
    if (curated?.allowCustom === true) {
      return { ...base, kind: 'text', options, allowCustom: true };
    }
    return {
      ...base,
      kind: 'select',
      options,
      ...(typeof property['default'] === 'string'
        ? { defaultValue: property['default'] }
        : curated?.defaultValue === undefined
          ? {}
          : { defaultValue: curated.defaultValue }),
    };
  }
  if (enumValues !== undefined) {
    return {
      ...base,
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
    };
  }
  if (curated?.options !== undefined) {
    return curated.allowCustom === true
      ? { ...base, kind: 'text', options: curated.options, allowCustom: true }
      : {
          ...base,
          kind: 'select',
          options: curated.options,
          ...(curated.defaultValue === undefined
            ? {}
            : { defaultValue: curated.defaultValue }),
        };
  }
  if (property['type'] === 'boolean' || curated?.kind === 'boolean') {
    const booleanDefault =
      typeof curated?.defaultValue === 'boolean'
        ? curated.defaultValue
        : typeof property['default'] === 'boolean'
          ? property['default']
          : undefined;
    return {
      ...base,
      kind: 'boolean',
      ...(booleanDefault === undefined ? {} : { defaultValue: booleanDefault }),
    };
  }
  const numericFallback =
    property['type'] === undefined &&
    curated?.kind === undefined &&
    looksNumericKey(key);
  if (
    property['type'] === 'number' ||
    property['type'] === 'integer' ||
    curated?.kind === 'number' ||
    numericFallback
  ) {
    const integer =
      curated?.integer === true ||
      curated?.step === 1 ||
      property['type'] === 'integer' ||
      (numericFallback && looksIntegerKey(key));
    const declaredMin =
      curated?.min ??
      (typeof property['minimum'] === 'number'
        ? property['minimum']
        : undefined);
    const min =
      declaredMin ?? (numericFallback && !/temp/i.test(key) ? 0 : undefined);
    const max =
      curated?.max ??
      (typeof property['maximum'] === 'number'
        ? property['maximum']
        : undefined);
    const unit = curated?.unit ?? unitFor(key);
    const fallbackDefault =
      typeof property['default'] === 'number' ? property['default'] : undefined;
    const defaultValue = curated?.defaultValue ?? fallbackDefault;
    return {
      ...base,
      kind: 'number',
      ...(min === undefined ? {} : { min }),
      ...(max === undefined ? {} : { max }),
      ...(unit === undefined ? {} : { unit }),
      ...(curated?.quickValues === undefined
        ? {}
        : { quickValues: curated.quickValues }),
      step: curated?.step ?? (integer ? 1 : 0.01),
      ...(integer ? { integer: true } : {}),
      ...(typeof defaultValue === 'number' ? { defaultValue } : {}),
    };
  }
  if (property['type'] === 'array' || curated?.kind === 'multiselect') {
    if (curated?.options !== undefined) {
      return { ...base, kind: 'multiselect', options: curated.options };
    }
    const items = asRecord(property['items']);
    const itemEnum = Array.isArray(items['enum']) ? items['enum'] : undefined;
    const itemOptions = entityOptions(context, key);
    if (itemEnum !== undefined) {
      return {
        ...base,
        kind: 'multiselect',
        options: itemEnum.map((value) => ({
          value: String(value),
          label: String(value),
        })),
      };
    }
    if (itemOptions !== undefined && itemOptions.length > 0) {
      return { ...base, kind: 'multiselect', options: itemOptions };
    }
    if (items['type'] === 'string' || items['type'] === undefined) {
      return {
        ...base,
        kind: 'list',
        placeholder: `Comma-separated ${base.label.toLowerCase()}`,
      };
    }
    return undefined;
  }
  if (property['type'] === 'object' && curated?.kind === undefined) {
    return undefined;
  }
  return {
    ...base,
    kind: 'text',
    ...(allowEmpty && hint === undefined
      ? {
          hint: 'Leave blank to let the farm bind a free capable machine and operator.',
        }
      : {}),
    ...(typeof property['default'] === 'string'
      ? { defaultValue: property['default'] }
      : {}),
  };
}

interface ClaimedArg {
  readonly key: string;
  readonly property: UnknownRecord;
}

function deriveInputs(
  tool: ToolView,
  provided: ReadonlySet<string>,
  context: TurnContext,
  extraInputs: readonly string[] = [],
  includeOptional = false,
  optionalExtras: readonly string[] = [],
): GameInput[] {
  const properties = asRecord(tool.inputSchema['properties']);
  const familyIndex = new Map<string, string[]>();
  for (const propertyKey of Object.keys(properties)) {
    const family = argFamily(propertyKey);
    const list = familyIndex.get(family);
    if (list === undefined) familyIndex.set(family, [propertyKey]);
    else list.push(propertyKey);
  }
  const seen = new Set<string>([...provided].map(argFamily));
  const claim = (
    key: string,
    mode: {
      readonly preferRequested?: boolean;
      readonly allowSynthetic?: boolean;
    } = {},
  ): ClaimedArg | undefined => {
    const family = argFamily(key);
    if (seen.has(family)) return undefined;
    const candidates = familyIndex.get(family) ?? [];
    const propertyKey =
      properties[key] === undefined ? preferredFamilyKey(candidates) : key;
    if (propertyKey === undefined) {
      if (mode.allowSynthetic !== true) return undefined;
      if (fieldHintFor(tool.name, key) === undefined) return undefined;
      seen.add(family);
      return { key, property: {} };
    }
    seen.add(family);
    const property = asRecord(properties[propertyKey]);
    if (
      property['readOnly'] === true &&
      fieldHintFor(tool.name, key) === undefined
    ) {
      return undefined;
    }
    return {
      key: mode.preferRequested === true ? key : propertyKey,
      property,
    };
  };
  const claimed: ClaimedArg[] = [];
  for (const key of missingRequiredKeys(tool.inputSchema, provided)) {
    const entry = claim(key, { preferRequested: true });
    if (entry !== undefined) claimed.push(entry);
  }
  for (const key of extraInputs) {
    const entry = claim(key, { preferRequested: true, allowSynthetic: true });
    if (entry !== undefined) claimed.push(entry);
  }
  const optionalCount = claimed.length;
  const broadValidation =
    tool.inputSchemaGenerated === true && tool.readOnly !== true;
  for (const key of optionalExtras) {
    const entry = claim(key, {
      preferRequested: true,
      allowSynthetic: broadValidation,
    });
    if (entry !== undefined) claimed.push(entry);
  }
  if (includeOptional) {
    const families = entityFamilies(context);
    const ordered = Object.keys(properties)
      .map((key) => ({
        key,
        score: optionalKeyScore(
          key,
          asRecord(properties[key]),
          families,
          tool.description,
        ),
      }))
      .sort(
        (left, right) =>
          right.score - left.score || left.key.localeCompare(right.key),
      );
    for (const entry of ordered) {
      if (entry.key === 'dry_run') continue;
      const claimedEntry = claim(entry.key);
      if (claimedEntry !== undefined) claimed.push(claimedEntry);
    }
  }
  return claimed.slice(0, 1000).flatMap((entry, index) =>
    inputsForArg(context, entry.key, entry.property, tool.name).map(
      (input) => ({
        ...input,
        ...(index >= optionalCount ? { optional: true } : {}),
      }),
    ),
  );
}

/**
 * One schema argument as one or more dialog fields. A nested object with
 * declared properties is deconstructed into child fields whose keys carry
 * their path (stopRule.windKphMax), so no JSON editor is ever needed.
 */
function inputsForArg(
  context: TurnContext,
  key: string,
  property: UnknownRecord,
  toolName: string | undefined,
  depth = 0,
): GameInput[] {
  if (property['type'] === 'object') {
    const nested = asRecord(property['properties']);
    if (depth >= 2 || Object.keys(nested).length === 0) return [];
    return Object.entries(nested).flatMap(([child, raw]) =>
      inputsForArg(
        context,
        `${key}.${child}`,
        asRecord(raw),
        toolName,
        depth + 1,
      ),
    );
  }
  const single = inputForArg(context, key, property, toolName);
  return single === undefined ? [] : [single];
}

/** What is wrong with one input value, or undefined when it can be sent. */
export function inputValueError(
  input: GameInput,
  value: unknown,
): string | undefined {
  if (value === undefined || value === null || value === '') {
    return input.optional === true || input.allowEmpty === true
      ? undefined
      : 'This field is required.';
  }
  return match(input.kind)
    .with('number', () => {
      const number = typeof value === 'number' ? value : Number(value);
      if (!Number.isFinite(number)) return 'Enter a number.';
      if (input.min !== undefined && number < input.min) {
        return `Must be at least ${input.min}.`;
      }
      if (input.max !== undefined && number > input.max) {
        return `Must be at most ${input.max}.`;
      }
      if (input.integer === true && !Number.isInteger(number)) {
        return 'Enter a whole number.';
      }
      return undefined;
    })
    .with('select', () => {
      if (input.options === undefined) return undefined;
      const known = input.options.some(
        (option) => option.value === String(value),
      );
      return known ? undefined : 'Choose one of the listed options.';
    })
    .with('multiselect', () =>
      !Array.isArray(value) && typeof value !== 'string'
        ? 'Choose at least one option.'
        : undefined,
    )
    .with('list', () =>
      !Array.isArray(value) && typeof value !== 'string'
        ? 'Enter a comma-separated list.'
        : undefined,
    )
    .otherwise(() => undefined);
}

/** Tools whose effects cannot be undone from the dialog. */
const IRREVERSIBLE_TOOLS: ReadonlySet<string> = new Set([
  'sell_land',
  'buy_land',
  'sell_machine',
  'list_machine_auction',
  'sell_structure',
  'fire_worker',
  'euthanize_livestock',
  'rehome_livestock',
  'leave_coop',
  'withdraw_negotiation',
  'settle_negotiated_sale',
  'settle_negotiated_lease',
  'trade_with_neighbour',
  'donate',
]);

function riskFor(tool: ToolView): ActionRisk {
  if (tool.readOnly) return 'read';
  return IRREVERSIBLE_TOOLS.has(tool.name) ? 'irreversible' : 'spend';
}

export interface ChoiceIssues {
  readonly errors: Readonly<Record<string, string>>;
  readonly warnings: Readonly<Record<string, string>>;
}

/**
 * Field-level problems for the current choice. Errors block Review; warnings
 * are legal-but-odd values the player should see before committing.
 */
export function choiceIssues(
  action: GameActionView,
  choice: GameChoice,
  context?: TurnContext,
): ChoiceIssues {
  const errors: Record<string, string> = {};
  const warnings: Record<string, string> = {};
  for (const input of action.inputs) {
    const message = inputValueError(input, choice.values[input.key]);
    if (message !== undefined) errors[input.key] = message;
  }
  const numberFor = (family: string): number | undefined => {
    for (const [key, value] of Object.entries(choice.values)) {
      if (argFamily(key) !== family) continue;
      const parsed =
        typeof value === 'number' ? value : Number(String(value ?? ''));
      if (Number.isFinite(parsed)) return parsed;
    }
    return undefined;
  };
  const keyFor = (family: string): string | undefined =>
    action.inputs.find((input) => argFamily(input.key) === family)?.key;
  const refugeKey = keyFor('refugeacres');
  const refuge = numberFor('refugeacres');
  const total = numberFor('refugetotalacres');
  if (
    refugeKey !== undefined &&
    refuge !== undefined &&
    total !== undefined &&
    total > 0 &&
    refuge > total
  ) {
    errors[refugeKey] = 'Refuge acres cannot exceed total acres.';
  }
  const lowKey = keyFor('p10');
  const highKey = keyFor('p90');
  const value = numberFor('value');
  const low = numberFor('p10');
  const high = numberFor('p90');
  // The engine refuses a half-given interval, so catch it before Review
  // instead of surfacing a server error after the money is committed.
  if ((low === undefined) !== (high === undefined)) {
    const missingKey = low === undefined ? lowKey : highKey;
    const givenKey = low === undefined ? highKey : lowKey;
    if (missingKey !== undefined && givenKey !== undefined) {
      errors[missingKey] = 'Give both bounds (p10 and p90) or neither.';
    }
  }
  if (low !== undefined && high !== undefined && low > high) {
    if (highKey !== undefined)
      errors[highKey] = 'High bound must be at least the low bound.';
  } else {
    if (
      lowKey !== undefined &&
      low !== undefined &&
      value !== undefined &&
      low > value
    ) {
      errors[lowKey] = 'Low bound must be at most the forecast value.';
    }
    if (
      highKey !== undefined &&
      high !== undefined &&
      value !== undefined &&
      high < value
    ) {
      errors[highKey] = 'High bound must be at least the forecast value.';
    }
  }
  const head = numberFor('head') ?? numberFor('headcount');
  const headKey = keyFor('head') ?? keyFor('headcount');
  if (context !== undefined && head !== undefined && headKey !== undefined) {
    const herd = context.herds.find((entry) => entry.id === choice.targetId);
    if (herd !== undefined && head > herd.head) {
      errors[headKey] = `This herd has ${herd.head} head.`;
    }
  }
  const quantity = numberFor('quantity');
  const quantityKey = keyFor('quantity');
  if (
    context !== undefined &&
    quantity !== undefined &&
    quantityKey !== undefined &&
    action.id === 'sell'
  ) {
    const productId = String(choice.values['product'] ?? '');
    const onHand = context.inventory
      .map(asRecord)
      .filter(
        (record) =>
          pickString(record, ['productId', 'product_id']) === productId,
      )
      .reduce(
        (sum, record) =>
          sum +
          (typeof record['quantity'] === 'number' ? record['quantity'] : 0),
        0,
      );
    if (onHand > 0 && quantity > onHand) {
      warnings[quantityKey] =
        `Only ${onHand} in storage; the rest will be refused.`;
    }
  }
  return { errors, warnings };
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
    const curated = extraFieldsFor(definition.id);
    const inputs = deriveInputs(
      tool,
      provided,
      context,
      [...(definition.extraInputs ?? []), ...(curated.required ?? [])],
      false,
      curated.optional ?? [],
    );
    const inputFamilies = new Set(inputs.map((input) => argFamily(input.key)));
    const pickable = new Set(['workerId', 'lotId']);
    const syntheticInputs = (SYNTHETIC_INPUTS[definition.id] ?? [])
      .filter((input) => !inputFamilies.has(argFamily(input.key)))
      .map((input) => {
        if (!pickable.has(input.key) || input.kind !== 'text') return input;
        const options = entityOptions(context, input.key);
        return options === undefined || options.length === 0
          ? input
          : { ...input, kind: 'select' as const, options };
      });
    const mergedInputs = [...inputs, ...syntheticInputs];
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
                ? 'Not available yet'
                : `Requires ${tool.prerequisite}`,
          }),
      targets,
      inputs: mergedInputs,
      acceptsDryRun: tool.acceptsDryRun,
      readOnly: tool.readOnly,
      risk: riskFor(tool),
    };
  });
  const covered = new Set(DEFINITIONS.map((definition) => definition.toolName));
  const specialist: GameActionView[] = context.tools
    .filter((tool) => tool.available && !covered.has(tool.name))
    .map((tool) => {
      const derived = deriveInputs(tool, new Set<string>(), context, [], true);
      const required = derived.filter((input) => input.optional !== true);
      const optional = derived.filter((input) => input.optional === true);
      return {
        id: `tool:${tool.name}`,
        verb: 'specialist' as const,
        label: humanize(tool.name),
        description: tool.description,
        toolName: tool.name,
        domain: tool.domain,
        propertyKeys: Object.keys(asRecord(tool.inputSchema['properties'])),
        available: true,
        suggestedValues: {},
        targets: [],
        inputs: [...required, ...optional.slice(0, 6)],
        ...(optional.length <= 6 ? {} : { moreInputs: optional.slice(6) }),
        acceptsDryRun: tool.acceptsDryRun,
        readOnly: tool.readOnly,
      };
    });
  return [...mapped, ...specialist];
}

/** Reads a prefilled target id that belongs to the action's target argument. */
export function targetFromValues(
  action: GameActionView,
  values: Readonly<UnknownRecord>,
): string | undefined {
  if (action.targetArg === undefined) return undefined;
  const family = argFamily(action.targetArg);
  for (const [key, value] of Object.entries(values)) {
    if (
      argFamily(key) === family &&
      typeof value === 'string' &&
      value.length > 0
    ) {
      return value;
    }
  }
  return undefined;
}

/** Moves prefill values onto the keys the dialog actually renders. */
export function remapToInputs(
  action: GameActionView,
  values: Readonly<UnknownRecord>,
): UnknownRecord {
  const out: UnknownRecord = {};
  for (const [key, value] of Object.entries(values)) {
    const family = argFamily(key);
    const input = action.inputs.find(
      (entry) => argFamily(entry.key) === family,
    );
    out[input?.key ?? key] = value;
  }
  return out;
}

export function defaultChoice(action: GameActionView): GameChoice {
  const values: UnknownRecord = {};
  for (const input of action.inputs) {
    if (input.defaultValue !== undefined) {
      values[input.key] = input.defaultValue;
    } else if (input.optional === true) {
      // Optional fields stay blank until the player chooses them.
    } else if (input.allowEmpty === true) {
      values[input.key] = '';
    } else if (input.kind === 'select' && input.options?.[0] !== undefined) {
      const firstUsable = input.options.find(
        (option) => option.disabled !== true,
      );
      if (firstUsable !== undefined) values[input.key] = firstUsable.value;
    } else if (input.kind === 'boolean') {
      values[input.key] = false;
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

/** Short human readout of a chosen action, for the plan tray. */
export function describeChoice(
  action: GameActionView,
  choice: GameChoice,
): string {
  const parts: string[] = [];
  const target = action.targets.find((entry) => entry.id === choice.targetId);
  if (target !== undefined) {
    parts.push(
      target.detail === undefined
        ? target.label
        : `${target.label} · ${target.detail}`,
    );
  }
  for (const input of action.inputs) {
    const value = choice.values[input.key];
    if (
      value === undefined ||
      value === '' ||
      (Array.isArray(value) && value.length === 0)
    ) {
      continue;
    }
    const option = input.options?.find(
      (entry) => entry.value === String(value),
    );
    parts.push(`${input.label}: ${option?.label ?? String(value)}`);
  }
  return parts.join(' · ');
}

/** Writes one value, expanding dotted keys into nested objects. */
function assignArg(args: UnknownRecord, key: string, value: unknown): void {
  const path = key.split('.');
  const last = path[path.length - 1];
  if (last === undefined) return;
  if (path.length === 1) {
    args[key] = value;
    return;
  }
  let cursor = args;
  for (const part of path.slice(0, -1)) {
    const existing = cursor[part];
    if (
      typeof existing !== 'object' ||
      existing === null ||
      Array.isArray(existing)
    ) {
      cursor[part] = {};
    }
    cursor = cursor[part] as UnknownRecord;
  }
  cursor[last] = value;
}

export function planGameAction(
  action: GameActionView,
  choice: GameChoice,
): GameActionPlan {
  const args: UnknownRecord = {};
  for (const [key, value] of Object.entries({
    ...action.fixedArgs,
    ...choice.values,
  })) {
    if (value === '') continue;
    assignArg(args, key, value);
  }
  if (action.targetArg !== undefined && choice.targetId !== undefined) {
    assignArg(args, action.targetArg, choice.targetId);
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
  if (input.context === undefined) return undefined;
  const family = argFamily(input.key);
  if (input.action.id === 'refuel' && family === 'litres') {
    const machineId = String(
      Object.entries(input.choice.values).find(
        ([key]) => argFamily(key) === 'machine',
      )?.[1] ?? '',
    );
    const machine = input.context.machines.find(
      (entry) => entry.machineId === machineId,
    );
    if (
      machine?.fuelCapacityL !== undefined &&
      machine.fuelTankL !== undefined
    ) {
      const missing = Math.ceil(machine.fuelCapacityL - machine.fuelTankL);
      return missing > 0 ? missing : undefined;
    }
    return undefined;
  }
  if (input.action.id === 'buy-livestock' && family === 'head') {
    const speciesId = String(
      Object.entries(input.choice.values).find(
        ([key]) => argFamily(key) === 'species',
      )?.[1] ?? '',
    );
    const species = (input.context.livestock ?? []).find(
      (entry) => entry.speciesId === speciesId,
    );
    return species?.starterHead;
  }
  if (family === 'quantity') {
    if (input.action.id === 'sell') {
      const product = String(input.choice.values['product'] ?? '');
      if (product.length === 0) return undefined;
      const onHand = input.context.inventory
        .map(asRecord)
        .filter(
          (record) =>
            pickString(record, ['productId', 'product_id']) === product,
        )
        .reduce(
          (total, record) =>
            total +
            (typeof record['quantity'] === 'number' ? record['quantity'] : 0),
          0,
        );
      return onHand > 0 ? Math.round(onHand * 100) / 100 : undefined;
    }
    const lotIdValue = Object.entries(input.choice.values).find(
      ([key]) => argFamily(key) === 'lot',
    )?.[1];
    if (typeof lotIdValue !== 'string' || lotIdValue.length === 0) {
      return undefined;
    }
    const lot = input.context.inventory
      .map(asRecord)
      .find(
        (record) =>
          pickString(record, ['lotId', 'lot_id', 'inventoryLotId', 'id']) ===
          lotIdValue,
      );
    const quantity = lot === undefined ? undefined : lot['quantity'];
    return typeof quantity === 'number' && quantity > 0
      ? Math.round(quantity * 100) / 100
      : undefined;
  }
  if (input.action.id === 'forecast' && family === 'value') {
    const variable = String(input.choice.values['variable'] ?? '');
    if (variable !== 'price') return undefined;
    const subject = String(input.choice.values['subjectId'] ?? '');
    if (subject.length === 0) return undefined;
    const close = input.context.marketPrices.find(
      (entry) => entry.productId === subject,
    );
    return close?.priceCents;
  }
  if (family !== 'seedunits') return undefined;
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
  return Object.entries(groupBy(actions, (action) => action.verb)).map(
    ([verb, entries]) => ({
      verb,
      actions: entries,
    }),
  );
}

export function partitionActionGroups(groups: readonly GameActionGroup[]): {
  readonly visible: GameActionGroup[];
  readonly hidden: GameActionGroup[];
} {
  const [visible, hidden] = partition(groups, (group) =>
    group.actions.some((action) => action.available),
  );
  return { visible, hidden };
}
