import type { UnknownRecord } from 'type-fest';
import type { ToolView, TurnContext } from '@/api/types.ts';

// @lat: [[web-client#Web client#API client and state#Shared helpers#Tool schema, form and harness helpers]]
export interface HumanFormOverride {
  readonly hidden?: (
    value: Record<string, unknown>,
    context: TurnContext | undefined,
  ) => readonly string[];
  readonly schema?: (
    schema: Record<string, unknown>,
    value: Record<string, unknown>,
  ) => Record<string, unknown>;
  readonly defaults?: (
    context: TurnContext | undefined,
  ) => Record<string, unknown>;
  readonly notes?: (
    value: Record<string, unknown>,
    context: TurnContext | undefined,
  ) => readonly string[];
}

function asRecord(value: unknown): UnknownRecord {
  return typeof value === 'object' && value !== null
    ? (value as UnknownRecord)
    : {};
}

function deriveActions(description: string): string[] {
  const match = /Actions?:\s*([^.]*)/i.exec(description);
  if (match?.[1] === undefined) return [];
  const cleaned = match[1].replace(/\([^)]*\)/g, '');
  const seen = new Set<string>();
  for (const part of cleaned.split(/[;,]/)) {
    const token = part.trim().split(/\s/)[0];
    if (token !== undefined && /^[a-z][a-z0-9_-]*$/i.test(token)) {
      seen.add(token);
    }
  }
  return [...seen];
}

function withDerivedActionEnum(
  tool: ToolView,
  schema: Record<string, unknown>,
): Record<string, unknown> {
  const properties = asRecord(schema['properties']);
  const action = asRecord(properties['action']);
  if (action['enum'] !== undefined) return schema;
  const actions = deriveActions(tool.description);
  if (actions.length === 0) return schema;
  return {
    ...schema,
    properties: {
      ...properties,
      action: {
        ...action,
        type: 'string',
        enum: actions,
        enumNames: actions,
      },
    },
  };
}

const LACTATION_STAGES = [30, 130, 240] as const;
const LACTATION_LABELS = [
  'Fresh (0-60 days)',
  'Mid (60-200 days)',
  'Late (200+ days)',
] as const;

export const TOOL_FORM_OVERRIDES: Record<string, HumanFormOverride> = {
  buy_livestock: {
    hidden: (value) => {
      const dairy = value.species === 'dairy_cow';
      return [
        'daysBred',
        ...(dairy ? [] : ['lactating', 'lactationDay']),
        ...(dairy && value.lactating !== true ? ['lactationDay'] : []),
      ];
    },
    schema: (schema, value) => {
      const properties = { ...asRecord(schema['properties']) };
      if (value.species === 'dairy_cow') {
        properties['lactating'] = {
          type: 'boolean',
          title: 'Currently lactating',
          description: 'Show only for dairy cows.',
        };
        properties['lactationDay'] = {
          type: 'integer',
          title: 'Lactation stage',
          description: 'A coarse stage that maps to the engine lactation day.',
          enum: [...LACTATION_STAGES],
          enumNames: [...LACTATION_LABELS],
        };
      }
      return { ...schema, properties };
    },
    defaults: () => ({ lactating: false }),
    notes: (value) =>
      value.species === 'dairy_cow'
        ? [
            'Lactation fields apply to dairy cows. Days-bred is not exposed; purchase age and breeding state come from the catalog contract.',
          ]
        : [
            'Age and maturity come from the catalog purchase contract; lactation fields do not apply to this species.',
          ],
  },
  repair_machine: {
    defaults: () => ({ vendor: 'dealer', conditionGain: 20 }),
    notes: () => [
      'Yard repair needs an employed worker; dealer repair only needs cash.',
    ],
  },
  manage_sprayer: {
    schema: () => ({
      type: 'object',
      additionalProperties: false,
      properties: {
        action: {
          type: 'string',
          title: 'Sprayer action',
          enum: [
            'status',
            'register',
            'inventory',
            'clean',
            'rinsate',
            'notify',
            'residue_test',
          ],
          enumNames: [
            'Read status',
            'Register a sprayer',
            'Record stored product',
            'Clean the tank',
            'Dispose rinsate',
            'Notify an apiary',
            'Residue test',
          ],
        },
        machineId: {
          type: 'string',
          title: 'Sprayer',
          description: 'The machine to register, clean, dispose for or read.',
        },
        productId: {
          type: 'string',
          title: 'Product',
          description: 'Pesticide product for stored stock or a residue test.',
        },
        quantityL: { type: 'number', title: 'Quantity (L)' },
        shelfLifeDays: { type: 'integer', title: 'Shelf life (days)' },
        fieldId: {
          type: 'string',
          title: 'Field',
          description: 'The field the apiary notice covers.',
        },
        apiaryId: { type: 'string', title: 'Apiary' },
        lotId: {
          type: 'string',
          title: 'Lot',
          description: 'The lot sampled by a residue test.',
        },
        legal: {
          type: 'boolean',
          title: 'Legal disposal',
          description:
            'On is the paid legal path. Turn it off only for a deliberate illegal dump: it carries a detection risk and a fine.',
        },
        dry_run: { type: 'boolean', title: 'Preview only' },
      },
    }),
    hidden: (value) => {
      const action =
        typeof value['action'] === 'string' ? value['action'] : 'status';
      const relevant: Record<string, readonly string[]> = {
        status: ['machineId'],
        register: ['machineId'],
        inventory: ['productId', 'quantityL', 'shelfLifeDays'],
        clean: ['machineId'],
        rinsate: ['machineId', 'legal'],
        notify: ['fieldId', 'apiaryId'],
        residue_test: ['lotId'],
      };
      const keep = new Set<string>(['action', 'dry_run']);
      for (const key of relevant[action] ?? []) keep.add(key);
      return [
        'machineId',
        'productId',
        'quantityL',
        'shelfLifeDays',
        'fieldId',
        'apiaryId',
        'lotId',
        'legal',
      ].filter((key) => !keep.has(key));
    },
    defaults: () => ({ action: 'status', legal: true }),
    notes: () => [
      'Residue, notice validity and stored-stock efficacy are engine values: read them on the Sprayer care card after each action.',
    ],
  },
};

export interface AdaptedToolForm {
  readonly schema: Record<string, unknown>;
  readonly value: Record<string, unknown>;
  readonly notes: readonly string[];
}

export function applyToolFormOverride(input: {
  readonly tool: ToolView;
  readonly schema: Record<string, unknown>;
  readonly value: Record<string, unknown>;
  readonly context: TurnContext | undefined;
}): AdaptedToolForm {
  const base = withDerivedActionEnum(input.tool, input.schema);
  const override = TOOL_FORM_OVERRIDES[input.tool.name];
  if (override === undefined) {
    return { schema: base, value: input.value, notes: [] };
  }
  const merged = {
    ...(override.defaults?.(input.context) ?? {}),
    ...input.value,
  };
  const hidden = new Set(override.hidden?.(merged, input.context) ?? []);
  const overridden =
    override.schema === undefined ? base : override.schema(base, merged);
  const properties = asRecord(overridden['properties']);
  const required = Array.isArray(overridden['required'])
    ? overridden['required'].filter(
        (key): key is string => typeof key === 'string' && !hidden.has(key),
      )
    : undefined;
  const value = Object.fromEntries(
    Object.entries(merged).filter(([key]) => !hidden.has(key)),
  );
  return {
    schema: {
      ...overridden,
      properties: Object.fromEntries(
        Object.entries(properties).filter(([key]) => !hidden.has(key)),
      ),
      ...(required === undefined ? {} : { required }),
    },
    value,
    notes: override.notes?.(value, input.context) ?? [],
  };
}
