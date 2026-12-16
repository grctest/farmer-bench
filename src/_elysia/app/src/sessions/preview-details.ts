import type { UnknownRecord } from 'type-fest';

// @lat: [[operator-dashboard#Operator dashboard#Human sessions and autonomy#Preview and tools#Preview details]]
const MAX_DEPTH = 4;
const MAX_KEYS = 40;
const MAX_STRING_LENGTH = 200;
const MAX_ARRAY_ENTRIES = 3;
const SEED_KEY = /seed/i;

function boundedString(value: string): string {
  return value.length > MAX_STRING_LENGTH
    ? `${value.slice(0, MAX_STRING_LENGTH)}…`
    : value;
}

function isPrimitive(value: unknown): boolean {
  return value === null || typeof value !== 'object';
}

export function previewDetails(
  value: unknown,
): Record<string, string | number | boolean> | undefined {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return undefined;
  }
  const details: Record<string, string | number | boolean> = {};
  const visit = (entry: unknown, key: string, depth: number): void => {
    if (Object.keys(details).length >= MAX_KEYS) return;
    if (entry === null || entry === undefined) return;
    if (SEED_KEY.test(key)) return;
    if (typeof entry === 'string') {
      details[key] = boundedString(entry);
      return;
    }
    if (typeof entry === 'number') {
      if (Number.isFinite(entry)) details[key] = entry;
      return;
    }
    if (typeof entry === 'boolean') {
      details[key] = entry;
      return;
    }
    if (depth >= MAX_DEPTH) return;
    if (Array.isArray(entry)) {
      if (entry.every(isPrimitive)) {
        details[`${key}.count`] = entry.length;
        return;
      }
      for (const [index, item] of entry.slice(0, MAX_ARRAY_ENTRIES).entries()) {
        visit(item, `${key}.${index}`, depth + 1);
      }
      return;
    }
    if (typeof entry === 'object') {
      for (const [childKey, child] of Object.entries(entry as UnknownRecord)) {
        visit(child, `${key}.${childKey}`, depth + 1);
      }
    }
  };
  for (const [key, entry] of Object.entries(value)) {
    visit(entry, key, 1);
  }
  return Object.keys(details).length === 0 ? undefined : details;
}
