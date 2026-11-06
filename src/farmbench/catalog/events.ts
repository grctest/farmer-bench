/** Loads and validates event definitions consumed by the simulation event system. */
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import Ajv from 'ajv';
import { type EventsCatalog, EventsCatalogSchema } from './schemas.ts';

const validate = new Ajv({ allErrors: true }).compile(EventsCatalogSchema);

/** Loads the bundled event catalog used to schedule farm events. */
export async function loadEventsCatalog(): Promise<EventsCatalog> {
  const dir = fileURLToPath(new URL('./data/events/', import.meta.url));
  const catalog: unknown = await Bun.file(join(dir, 'events.json')).json();
  return parseEventsCatalog(catalog);
}

/** Validates raw event data and returns its typed catalog representation. */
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
