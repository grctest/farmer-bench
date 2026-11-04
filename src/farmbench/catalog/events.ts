import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import Ajv from 'ajv';
import { type EventsCatalog, EventsCatalogSchema } from './schemas.ts';

const validate = new Ajv({ allErrors: true }).compile(EventsCatalogSchema);

export async function loadEventsCatalog(): Promise<EventsCatalog> {
  const dir = fileURLToPath(new URL('./data/events/', import.meta.url));
  const catalog: unknown = await Bun.file(join(dir, 'events.json')).json();
  return parseEventsCatalog(catalog);
}

export function parseEventsCatalog(value: unknown): EventsCatalog {
  if (!validate(value)) {
    const details =
      validate.errors
        ?.map((e) => `${e.instancePath || '/'} ${e.message ?? 'is invalid'}`)
        .join('; ') ?? 'unknown schema validation error';
    throw new TypeError(`Invalid events catalog: ${details}`);
  }
  return value as EventsCatalog;
}
