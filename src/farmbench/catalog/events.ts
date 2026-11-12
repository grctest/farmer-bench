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
        ?.map(
          (validationError) =>
            `${validationError.instancePath || '/'} ${validationError.message ?? 'is invalid'}`,
        )
        .join('; ') ?? 'unknown schema validation error';
    throw new TypeError(`Invalid events catalog: ${details}`);
  }
  const catalog = value as EventsCatalog;
  assertEventReferences(catalog);
  return catalog;
}

/** Known simulation systems that events may affect. */
export const KNOWN_EVENT_SYSTEMS: ReadonlySet<string> = new Set([
  'agronomy',
  'livestock',
  'machinery',
  'scheduler',
  'markets',
  'finance',
  'labour',
  'apiary',
  'weather',
  'structures',
  'community',
]);

/**
 * Enforces unique IDs, valid systems/IDs, and normalized
 * probability tables (each annual probability in [0, 1] with finite duration).
 */
function assertEventReferences(catalog: EventsCatalog): void {
  const seen = new Set<string>();
  for (const [index, event] of catalog.events.entries()) {
    if (seen.has(event.id)) {
      throw new TypeError(
        `events.events[${index}].id duplicates "${event.id}"`,
      );
    }
    seen.add(event.id);
    if (
      !Number.isFinite(event.annual_probability) ||
      event.annual_probability < 0 ||
      event.annual_probability > 1
    ) {
      throw new TypeError(
        `events.events[${index}].annual_probability must normalize to [0, 1] for "${event.id}"`,
      );
    }
    if (event.affected_systems.length === 0) {
      throw new TypeError(
        `events.events[${index}].affected_systems must reference at least one system for "${event.id}"`,
      );
    }
    for (const system of event.affected_systems) {
      if (!KNOWN_EVENT_SYSTEMS.has(system)) {
        throw new TypeError(
          `events.events[${index}].affected_systems references unknown system "${system}"`,
        );
      }
    }
  }
  if (catalog.events.length === 0) {
    throw new TypeError('events.events must list at least one event');
  }
}

/** Sums independent annual hazard probabilities for reporting (not a distribution). */
export function totalAnnualHazard(catalog: EventsCatalog): number {
  return catalog.events.reduce(
    (total, event) => total + event.annual_probability,
    0,
  );
}
