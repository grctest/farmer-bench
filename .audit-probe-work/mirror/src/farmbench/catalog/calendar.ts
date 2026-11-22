/** Defines calendar checkpoint schemas and validates their crop-year dates. */
import { type Static, Type } from '@sinclair/typebox';
import { runDayFromCalendarDate } from '../core/calendar.ts';
import { sharedAjv } from './validate.ts';

const CalendarDateSchema = Type.Object(
  {
    month: Type.Integer({ minimum: 1, maximum: 12 }),
    day: Type.Integer({ minimum: 1, maximum: 31 }),
  },
  { additionalProperties: false },
);

/** TypeBox schema validating the calendar checkpoint section of the catalog. */
export const CalendarCheckpointSchema = Type.Union([
  Type.Object(
    {
      id: Type.String({ minLength: 1 }),
      kind: Type.Literal('date'),
      date: CalendarDateSchema,
      run_day: Type.Integer({ minimum: 1, maximum: 365 }),
      item: Type.String({ minLength: 1 }),
      owner_doc: Type.String({ minLength: 1 }),
    },
    { additionalProperties: false },
  ),
  Type.Object(
    {
      id: Type.String({ minLength: 1 }),
      kind: Type.Literal('date_range'),
      start_date: CalendarDateSchema,
      start_run_day: Type.Integer({ minimum: 1, maximum: 365 }),
      end_date: CalendarDateSchema,
      end_run_day: Type.Integer({ minimum: 1, maximum: 365 }),
      approximate: Type.Boolean(),
      item: Type.String({ minLength: 1 }),
      owner_doc: Type.String({ minLength: 1 }),
    },
    { additionalProperties: false },
  ),
]);

/** TypeBox schema validating the calendar catalog section of the catalog. */
export const CalendarCatalogSchema = Type.Object(
  {
    schema_version: Type.Literal(1),
    checkpoints: Type.Array(CalendarCheckpointSchema, { minItems: 1 }),
  },
  { additionalProperties: false },
);

/** Validated calendar catalog record derived from its TypeBox schema. */
export type CalendarCatalog = Static<typeof CalendarCatalogSchema>;
/** Validated calendar checkpoint record derived from its TypeBox schema. */
export type CalendarCheckpoint = Static<typeof CalendarCheckpointSchema>;

const validateCalendarCatalogSchema = sharedAjv.compile<CalendarCatalog>(
  CalendarCatalogSchema,
);

// @lat: [[catalog-loaders#Catalog loaders#Calendar, crops, varieties]]
/** Loads and validates the fixed dated checkpoints shipped with the benchmark. */
export async function loadCalendarCatalog(): Promise<CalendarCatalog> {
  const input: unknown = await Bun.file(
    new URL('./data/calendar.json', import.meta.url),
  ).json();
  return parseCalendarCatalog(input);
}

/** Validates checkpoint shapes, date conversions, ordering, and unique IDs. */
export function parseCalendarCatalog(value: unknown): CalendarCatalog {
  if (!validateCalendarCatalogSchema(value)) {
    const details =
      validateCalendarCatalogSchema.errors
        ?.map(
          (error) =>
            `${error.instancePath || '/'} ${error.message ?? 'is invalid'}`,
        )
        .join('; ') ?? 'unknown schema validation error';
    throw new TypeError(`Invalid calendar catalog: ${details}`);
  }

  const catalog = value;
  const ids = new Set<string>();
  for (const checkpoint of catalog.checkpoints) {
    if (ids.has(checkpoint.id)) {
      throw new TypeError(`Duplicate calendar checkpoint ID: ${checkpoint.id}`);
    }
    ids.add(checkpoint.id);
    if (checkpoint.kind === 'date') {
      assertRunDayMatches(checkpoint.id, checkpoint.date, checkpoint.run_day);
      continue;
    }
    assertRunDayMatches(
      checkpoint.id,
      checkpoint.start_date,
      checkpoint.start_run_day,
      'start',
    );
    assertRunDayMatches(
      checkpoint.id,
      checkpoint.end_date,
      checkpoint.end_run_day,
      'end',
    );
    if (checkpoint.end_run_day < checkpoint.start_run_day) {
      throw new RangeError(
        `Invalid calendar checkpoint ${checkpoint.id}: range ends before it starts`,
      );
    }
  }
  return catalog;
}

/** Ensures a catalogued date maps to its declared crop-year run day. */
function assertRunDayMatches(
  id: string,
  date: { readonly month: number; readonly day: number },
  expectedRunDay: number,
  endpoint = 'date',
): void {
  const actualRunDay = runDayFromCalendarDate(date.month, date.day);
  if (actualRunDay !== expectedRunDay) {
    throw new RangeError(
      `Invalid calendar checkpoint ${id}: ${endpoint} resolves to day ${actualRunDay}, not ${expectedRunDay}`,
    );
  }
}
