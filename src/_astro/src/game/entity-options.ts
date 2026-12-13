import type { TurnContext } from '@/api/types.ts';
import type { EntityOption } from '@/components/forms/schema-form';
import { asRecord } from './format.ts';

function pickString(
  record: Record<string, unknown>,
  keys: readonly string[],
): string | undefined {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === 'string' && value.length > 0) return value;
  }
  return undefined;
}

function optionsFrom(
  items: readonly unknown[] | undefined,
  keys: readonly string[],
): EntityOption[] {
  if (items === undefined) return [];
  return items.map((item, index) => {
    const record = asRecord(item);
    const id =
      pickString(record, keys) ?? `${keys[0] ?? 'record'}-${index + 1}`;
    const label = pickString(record, ['name', 'label', 'role', 'kind']) ?? id;
    return { value: id, label: `${label} (${id})` };
  });
}

const ALIAS_PAIRS: readonly (readonly [string, string])[] = [
  ['fieldId', 'field_id'],
  ['herdId', 'herd_id'],
  ['workOrderId', 'work_order_id'],
  ['machineId', 'machine_id'],
  ['workerId', 'worker_id'],
  ['housingId', 'housing_id'],
  ['cropId', 'crop_id'],
  ['productId', 'product_id'],
  ['productId', 'product'],
];

export function buildEntityOptions(
  context: TurnContext | undefined,
): Record<string, readonly EntityOption[]> {
  if (context === undefined) return {};
  const base: Record<string, EntityOption[]> = {
    fieldId: optionsFrom(context?.fields, ['fieldId', 'field_id', 'id']),
    herdId: optionsFrom(context?.herds, ['herdId', 'herd_id', 'id']),
    workOrderId: optionsFrom(context?.workOrders, [
      'workOrderId',
      'work_order_id',
      'id',
    ]),
    machineId: optionsFrom(context?.machines, ['machineId', 'machine_id']),
    workerId: optionsFrom(context?.workers, ['workerId', 'worker_id', 'id']),
    housingId: optionsFrom(context?.housings, [
      'housingId',
      'housing_id',
      'id',
    ]),
    cropId: optionsFrom(context?.crops, ['cropId', 'crop_id']),
    productId: optionsFrom(context?.products, ['productId', 'product_id']),
  };
  for (const [camel, snake] of ALIAS_PAIRS) {
    const options = base[camel] ?? [];
    base[snake] = options;
    base[`${camel}s`] = options;
    base[`${snake}s`] = options;
  }

  const byKind = new Map<string, EntityOption[]>();
  for (const raw of context?.records ?? []) {
    const record = asRecord(raw);
    const kind =
      typeof record['kind'] === 'string' ? record['kind'] : undefined;
    const id = typeof record['id'] === 'string' ? record['id'] : undefined;
    if (kind === undefined || id === undefined) continue;
    const label = typeof record['label'] === 'string' ? record['label'] : id;
    const list = byKind.get(kind) ?? [];
    if (list.length < 200) list.push({ value: id, label: `${label} (${id})` });
    byKind.set(kind, list);
  }
  for (const [kind, options] of byKind) {
    const camel = kind
      .split('_')
      .map((part, index) =>
        index === 0 ? part : part.charAt(0).toUpperCase() + part.slice(1),
      )
      .join('');
    for (const key of [
      `${camel}Id`,
      `${kind}_id`,
      `${camel}Ids`,
      `${kind}_ids`,
    ]) {
      base[key] ??= options;
    }
  }
  for (const key of ['inventoryLotId', 'sourceLotId']) {
    base[key] ??= base['lotId'] ?? [];
  }

  const COMPOUND_ALIASES: readonly (readonly [string, readonly string[]])[] = [
    ['lotId', ['inventoryLotId', 'sourceLotId', 'grainLotId']],
    ['contractId', ['marketingContractId', 'forwardContractId']],
    ['ticketId', ['settlementTicketId', 'elevatorTicketId']],
    ['policyId', ['insurancePolicyId']],
    ['loanId', ['creditLineId']],
    ['leaseId', ['agreementId']],
    ['sensorId', ['stationId', 'probeId']],
    ['subscriptionId', ['infoSubscriptionId']],
    ['batchId', ['processingBatchId', 'lineId']],
  ];
  for (const [source, targets] of COMPOUND_ALIASES) {
    for (const target of targets) base[target] ??= base[source] ?? [];
  }
  return base;
}
