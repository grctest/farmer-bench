import { isString } from 'remeda';
import type { JsonObject, UnknownRecord } from 'type-fest';
import type { ToolView } from '@/api/types.ts';

// @lat: [[web-client#Web client#API client and state#Shared helpers#Tool schema, form and harness helpers]]
const STOP_WORDS = new Set([
  'the',
  'and',
  'for',
  'with',
  'from',
  'into',
  'that',
  'this',
  'your',
  'its',
  'are',
  'was',
  'not',
  'can',
  'may',
  'has',
  'have',
  'all',
  'one',
  'two',
  'per',
  'use',
  'used',
  'using',
  'when',
  'then',
  'than',
  'only',
  'also',
  'each',
  'any',
  'but',
  'out',
  'day',
  'days',
]);

function asRecord(value: unknown): UnknownRecord {
  return typeof value === 'object' && value !== null
    ? (value as UnknownRecord)
    : {};
}

export function isEntityKey(name: string): boolean {
  return /(?:Id|Ids)$/.test(name) || /_id[s]?$/.test(name);
}

export function schemaWords(value: string): string[] {
  return value
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .split(/[^a-zA-Z0-9]+/)
    .map((word) => word.toLowerCase())
    .filter((word) => word.length > 2 && !STOP_WORDS.has(word));
}

function snakeCase(key: string): string {
  return key.replace(/([a-z0-9])([A-Z])/g, '$1_$2').toLowerCase();
}

/** One property per alias pair, preferring the snake_case spelling. */
function dedupeAliasProperties(properties: JsonObject): JsonObject {
  const keys = Object.keys(properties);
  const present = new Set(keys);
  const dropped = new Set(
    keys.filter((key) => {
      if (key.includes('_')) return false;
      const snake = snakeCase(key);
      return snake !== key && present.has(snake);
    }),
  );
  return Object.fromEntries(
    Object.entries(properties).filter(([key]) => !dropped.has(key)),
  );
}

/** Returns the tool schema with alias duplicates collapsed to snake_case. */
export function focusToolSchema(tool: ToolView): JsonObject {
  const properties = dedupeAliasProperties(
    asRecord(tool.inputSchema['properties']) as JsonObject,
  );
  return { ...tool.inputSchema, properties } as JsonObject;
}

export function missingRequired(
  schema: JsonObject,
  value: UnknownRecord,
  entityOptions: Record<string, readonly unknown[]> = {},
): string | undefined {
  const required = Array.isArray(schema['required'])
    ? schema['required'].filter(isString)
    : [];
  for (const key of required) {
    const entry = value[key];
    if (
      entry === undefined ||
      entry === '' ||
      (Array.isArray(entry) && entry.length === 0)
    ) {
      return `${key} is required`;
    }
    if (isEntityKey(key) && entityOptions[key]?.length === 0) {
      return `No ${key} records are available`;
    }
  }
  return undefined;
}
