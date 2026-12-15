/**
 * Alert ordering for the Journal: one row per event, critical work first.
 * The engine already owns severity and identity; this only ranks and
 * de-duplicates the published rows, it never invents a severity.
 */

// @lat: [[operator-dashboard#Web client#Game logic#Alert ordering]]
const SEVERITY_RANK: Record<string, number> = {
  critical: 0,
  high: 1,
  medium: 2,
  low: 3,
};

function record(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function text(value: unknown): string | undefined {
  return typeof value === 'string' && value.length > 0 ? value : undefined;
}

function keyOf(alert: unknown): string | undefined {
  const entry = record(alert);
  const id = text(entry['id']);
  if (id !== undefined) {
    const kind = text(entry['kind']);
    return kind === undefined ? id : `${kind}:${id}`;
  }
  return text(entry['message']);
}

function rankOf(alert: unknown): number {
  const severity = text(record(alert)['severity']);
  return severity === undefined ? 4 : (SEVERITY_RANK[severity] ?? 4);
}

/**
 * Stable order: severity band first, then the engine's own order. A duplicate
 * identity keeps its first row so one event is never counted twice.
 */
export function orderAlerts(alerts: readonly unknown[]): readonly unknown[] {
  const seen = new Set<string>();
  const kept: { alert: unknown; index: number }[] = [];
  alerts.forEach((alert, index) => {
    const key = keyOf(alert);
    if (key !== undefined) {
      if (seen.has(key)) return;
      seen.add(key);
    }
    kept.push({ alert, index });
  });
  return kept
    .sort((left, right) => {
      const band = rankOf(left.alert) - rankOf(right.alert);
      return band === 0 ? left.index - right.index : band;
    })
    .map((entry) => entry.alert);
}
