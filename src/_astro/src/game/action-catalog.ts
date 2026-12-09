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
  },
  {
    id: 'fertilize',
    verb: 'crops',
    label: 'Fertilize a field',
    description: 'Apply nutrients to a growing crop.',
    toolName: 'fertilise_field',
    targetArg: 'field_id',
    targetEntity: 'field',
  },
  {
    id: 'spray',
    verb: 'crops',
    label: 'Spray a field',
    description: 'Apply crop protection.',
    toolName: 'spray_field',
    targetArg: 'field_id',
    targetEntity: 'field',
    extraInputs: ['machine_id', 'operator'],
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
    extraInputs: ['machine_id', 'operator'],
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
  },
  {
    id: 'amend',
    verb: 'crops',
    label: 'Apply soil amendment',
    description: 'Add a soil amendment to a field.',
    toolName: 'apply_soil_amendment',
    targetArg: 'field_id',
    targetEntity: 'field',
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
  const options = all[key];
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
        requiredAlt.every((key) => typeof key === 'string' && provided.has(key))
      );
    });
    if (satisfied) continue;
    const first = asRecord(anyOf[0])['required'];
    const key = Array.isArray(first) ? first[0] : undefined;
    if (typeof key === 'string') missing.add(key);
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
