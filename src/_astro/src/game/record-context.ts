import type { UnknownRecord } from 'type-fest';
import type { EntityRecordView, TurnContext } from '@/api/types.ts';

// @lat: [[web-client#Web client#Game logic#Record context]]
export interface RecordMetric {
  readonly label: string;
  readonly value: string | number | boolean;
}

const MAX_METRICS = 20;

function asRecord(value: unknown): UnknownRecord {
  return typeof value === 'object' && value !== null
    ? (value as UnknownRecord)
    : {};
}

function entityFor(
  recordKind: string,
  context: TurnContext,
): readonly unknown[] | undefined {
  const kind = recordKind.toLowerCase();
  if (/field|paddock|zone|stand|perennial|soil|parcel/.test(kind)) {
    return context.fields;
  }
  if (/herd|animal|livestock|poultry/.test(kind)) return context.herds;
  if (/machine|implement|attachment|equipment/.test(kind)) {
    return context.machines;
  }
  if (/contractor|booking/.test(kind)) {
    return context.desks?.contractor?.bookings;
  }
  if (/worker|labor|labour/.test(kind)) return context.workers;
  if (/housing|building|barn/.test(kind)) return context.housings;
  if (/lot|inventory/.test(kind)) return context.inventory;
  if (/crop/.test(kind)) return context.crops;
  if (/product/.test(kind)) return context.products;
  return undefined;
}

/** Live observation values for a record, matched by its id. */
export function liveMetricsFor(
  record: EntityRecordView,
  context: TurnContext | undefined,
): RecordMetric[] {
  if (context === undefined) return [];
  const items = entityFor(record.kind, context);
  if (items === undefined) return [];
  const records = items.map(asRecord);
  // Prefer the entity's own id field; only fall back to any equal string so a
  // shared label or reference cannot bind live metrics to the wrong entity.
  const match =
    records.find((entry) =>
      Object.entries(entry).some(
        ([key, value]) =>
          typeof value === 'string' &&
          value === record.id &&
          /(^|_)id$/i.test(key),
      ),
    ) ??
    records.find((entry) =>
      Object.values(entry).some(
        (value) => typeof value === 'string' && value === record.id,
      ),
    );
  if (match === undefined) return [];
  const metrics: RecordMetric[] = [];
  for (const [key, value] of Object.entries(match)) {
    if (metrics.length >= MAX_METRICS) break;
    if (typeof value === 'string' && value.length > 0 && value.length <= 120) {
      metrics.push({ label: key, value });
    } else if (typeof value === 'number' && Number.isFinite(value)) {
      metrics.push({ label: key, value });
    } else if (typeof value === 'boolean') {
      metrics.push({ label: key, value });
    }
  }
  return metrics;
}
