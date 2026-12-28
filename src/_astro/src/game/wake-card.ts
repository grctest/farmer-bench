/** Wake-card alert rows: what waited while the farm slept. */

export interface WakeAlertRow {
  readonly id: string;
  readonly message: string;
  readonly source?: string;
  readonly severity?: string;
  readonly day?: number;
  readonly enablingTool?: string;
}

export function wakeAlertRows(
  alerts: readonly unknown[],
  day?: number,
): WakeAlertRow[] {
  const rows: WakeAlertRow[] = [];
  for (const entry of alerts) {
    if (typeof entry !== 'object' || entry === null) continue;
    const record = entry as Record<string, unknown>;
    const id = typeof record['id'] === 'string' ? record['id'] : undefined;
    if (id === undefined || id.length === 0) continue;
    const kind =
      typeof record['kind'] === 'string' ? record['kind'] : undefined;
    const message =
      typeof record['message'] === 'string'
        ? record['message']
        : (kind ?? id);
    const source =
      typeof record['source'] === 'string' ? record['source'] : kind;
    const severity =
      typeof record['severity'] === 'string' ? record['severity'] : undefined;
    const alertDay =
      typeof record['day'] === 'number' ? record['day'] : day;
    const enablingTool =
      typeof record['enablingTool'] === 'string'
        ? record['enablingTool']
        : undefined;
    rows.push({
      id,
      message,
      ...(source === undefined ? {} : { source }),
      ...(severity === undefined ? {} : { severity }),
      ...(alertDay === undefined ? {} : { day: alertDay }),
      ...(enablingTool === undefined || enablingTool.length === 0
        ? {}
        : { enablingTool }),
    });
  }
  return rows.slice(0, 4);
}
