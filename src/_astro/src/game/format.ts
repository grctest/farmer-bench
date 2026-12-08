export function asRecord(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null
    ? (value as Record<string, unknown>)
    : {};
}

export function summaryOf(value: unknown): string {
  const record = asRecord(value);
  for (const key of ['message', 'title', 'summary', 'label', 'kind', 'id']) {
    const entry = record[key];
    if (typeof entry === 'string') return entry;
  }
  return JSON.stringify(record).slice(0, 160);
}
