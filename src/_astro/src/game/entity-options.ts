import type { TurnContext } from '@/api/types.ts';
import type { EntityOption } from '@/components/forms/schema-form';
import { asRecord } from './format.ts';
import { waterSourceOptions } from './water-plan.ts';

// @lat: [[operator-dashboard#Web client#Game logic#Entity options]]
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

function pickNumber(
  record: Record<string, unknown>,
  key: string,
): number | undefined {
  const value = record[key];
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined;
}

function stringList(record: Record<string, unknown>, key: string): string[] {
  const value = record[key];
  return Array.isArray(value)
    ? value.filter((entry): entry is string => typeof entry === 'string')
    : [];
}

const WORKER_GROUP_ORDER = [
  'Available',
  'Tired',
  'Off shift',
  'Off today',
  'Unavailable',
] as const;

type WorkerGroup = (typeof WORKER_GROUP_ORDER)[number];

interface WorkerReadout {
  readonly option: EntityOption;
  readonly group: WorkerGroup;
  readonly order: number;
}

function workerReadout(raw: unknown): WorkerReadout | undefined {
  const record = asRecord(raw);
  const id = pickString(record, ['workerId', 'worker_id', 'id']);
  if (id === undefined) return undefined;
  const owner = record['owner'] === true;
  const role = pickString(record, ['role']);
  const name =
    pickString(record, ['name', 'label']) ??
    (owner ? 'Owner (you)' : (role ?? id));
  const skill = pickNumber(record, 'skill');
  const fatigue = pickNumber(record, 'fatigue');
  const hoursUsed = pickNumber(record, 'hoursUsedToday');
  const shiftHours = pickNumber(record, 'shiftHours');
  const timeOffDays = pickNumber(record, 'timeOffDays') ?? 0;
  const certifications = stringList(record, 'certifications');
  const qualified = stringList(record, 'qualifiedOperations');
  const specialty = pickString(record, ['specialty']);
  const injured = record['injured'] === true;
  const ill = record['ill'] === true;
  const offShift =
    hoursUsed !== undefined &&
    shiftHours !== undefined &&
    shiftHours > 0 &&
    hoursUsed >= shiftHours;
  const group: WorkerGroup = injured || ill
    ? 'Unavailable'
    : timeOffDays > 0
      ? 'Off today'
      : offShift
        ? 'Off shift'
        : fatigue !== undefined && fatigue >= 70
          ? 'Tired'
          : 'Available';
  const reason =
    injured
      ? 'injured'
      : ill
        ? 'ill'
        : timeOffDays > 0
          ? `${timeOffDays} day${timeOffDays === 1 ? '' : 's'} off`
          : offShift
            ? `${hoursUsed}/${shiftHours} h used`
            : group === 'Tired'
              ? `fatigue ${Math.round(fatigue ?? 0)}%`
              : undefined;
  const detailParts = [
    owner ? 'you' : role,
    skill === undefined ? undefined : `skill ${skill}`,
    hoursUsed === undefined
      ? undefined
      : `${hoursUsed}${shiftHours === undefined ? '' : `/${shiftHours}`} h used`,
    fatigue === undefined ? undefined : `fatigue ${Math.round(fatigue)}%`,
    certifications.length === 0
      ? undefined
      : `certs: ${certifications.join(', ')}`,
    specialty === undefined ? undefined : `specialty: ${specialty}`,
    qualified.length === 0 ? undefined : `${qualified.length} qualified ops`,
    reason,
  ].filter((entry): entry is string => entry !== undefined);
  return {
    option: {
      value: id,
      label: name,
      ...(detailParts.length === 0
        ? {}
        : { detail: detailParts.join(' · ') }),
      group,
      ...(group === 'Available' || group === 'Tired' ? {} : { disabled: true }),
    },
    group,
    order: WORKER_GROUP_ORDER.indexOf(group),
  };
}

/**
 * Worker options for assignment fields. Availability is derived only from
 * served readiness data; available hands sort first and unavailable ones stay
 * visible but disabled with the reason in their detail.
 */
export function workerOptions(workers: readonly unknown[]): EntityOption[] {
  return workers
    .flatMap((raw) => {
      const readout = workerReadout(raw);
      return readout === undefined ? [] : [readout];
    })
    .sort(
      (left, right) =>
        left.order - right.order ||
        left.option.label.localeCompare(right.option.label),
    )
    .map((readout) => readout.option);
}

function optionsFrom(
  items: readonly unknown[] | undefined,
  keys: readonly string[],
  { withId = true }: { readonly withId?: boolean } = {},
): EntityOption[] {
  if (items === undefined) return [];
  return items.map((item, index) => {
    const record = asRecord(item);
    const id =
      pickString(record, keys) ?? `${keys[0] ?? 'record'}-${index + 1}`;
    const label = pickString(record, ['name', 'label', 'role', 'kind']) ?? id;
    return {
      value: id,
      label: withId && label !== id ? `${label} (${id})` : label,
    };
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
    workerId: workerOptions(context?.workers ?? []),
    housingId: optionsFrom(context?.housings, [
      'housingId',
      'housing_id',
      'id',
    ]),
    cropId: optionsFrom(context?.crops, ['cropId', 'crop_id'], {
      withId: false,
    }),
    productId: optionsFrom(context?.products, ['productId', 'product_id'], {
      withId: false,
    }),
    species: optionsFrom(context?.livestock, ['speciesId', 'id']),
    equipmentId: (context.desks?.equipment?.dealerMachines ?? []).map(
      (machine) => ({
        value: machine.id,
        label: `${machine.name} (${machine.id})`,
      }),
    ),
    pondId: (context.desks?.ponds ?? []).map((pond) => ({
      value: pond.id,
      label: `Pond ${pond.id} · ${pond.acres} ac`,
    })),
    sessionId: (context.desks?.negotiation?.sessions ?? []).map((session) => ({
      value: session.id,
      label: `${session.counterpartyId} · ${session.status} (${session.id})`,
    })),
  };
  const adviceSignal = context.desks?.sales?.marketing?.adviceSignal;
  if (adviceSignal !== null && adviceSignal !== undefined) {
    base['signalRef'] = [
      {
        value: adviceSignal.signalRef,
        label: `${adviceSignal.topic} · ${adviceSignal.kind} (${adviceSignal.signalRef})`,
      },
    ];
  }
  const positions = context.desks?.sales?.marketPositions;
  if (positions !== undefined) {
    base['positionId'] = [
      ...positions.futures.map((position) => ({
        value: position.id,
        label: `Futures ${position.cropId} ${position.side} ${position.quantityBu} bu (${position.id})`,
      })),
      ...positions.options.map((position) => ({
        value: position.id,
        label: `Option ${position.cropId} ${position.kind} ${position.quantity} (${position.id})`,
      })),
    ];
  }
  const beneficials = context.desks?.beneficials?.profiles ?? [];
  if (beneficials.length > 0) {
    base['beneficialId'] = beneficials.map((profile) => ({
      value: profile.id,
      label: `${profile.name ?? profile.id} (${profile.id})`,
    }));
  }
  const chores = context.desks?.speciesChores?.chores ?? [];
  if (chores.length > 0) {
    base['choreId'] = chores.map((chore) => ({
      value: chore.choreId,
      label: `${chore.choreId} · ${chore.message}`,
    }));
  }
  const controls = context.desks?.ecology?.wildlife?.controls ?? [];
  if (controls.length > 0) {
    base['controlId'] = controls.map((control) => ({
      value: control.id,
      label: `${control.name} (${control.id})`,
    }));
  }
  const counterparties = new Set<string>(
    (context.desks?.negotiation?.sessions ?? []).map(
      (session) => session.counterpartyId,
    ),
  );
  for (const standing of context.desks?.sales?.buyerStanding
    ?.counterparties ?? []) {
    counterparties.add(standing.counterpartyId);
  }
  for (const raw of context.records ?? []) {
    const record = asRecord(raw);
    const kind = typeof record['kind'] === 'string' ? record['kind'] : '';
    if (!/buyer|neighbour|counterparty/.test(kind)) continue;
    const id = typeof record['id'] === 'string' ? record['id'] : undefined;
    if (id !== undefined) counterparties.add(id);
  }
  if (counterparties.size > 0) {
    base['counterpartyId'] = [...counterparties].map((id) => ({
      value: id,
      label: id,
    }));
  }
  const channels = (context.records ?? [])
    .map(asRecord)
    .filter((record) =>
      String(record['kind'] ?? '').toLowerCase().includes('channel'),
    )
    .flatMap((record) => {
      const id = typeof record['id'] === 'string' ? record['id'] : undefined;
      if (id === undefined) return [];
      return [
        {
          value: id,
          label:
            typeof record['label'] === 'string'
              ? `${record['label']} (${id})`
              : id,
        },
      ];
    });
  if (channels.length > 0) {
    base['channelId'] = channels;
    base['channel_id'] = channels;
  }
  const amendments = (context.products ?? [])
    .map(asRecord)
    .filter((product) => product['category'] === 'soil_amendment')
    .flatMap((product) => {
      const id =
        typeof product['productId'] === 'string'
          ? product['productId']
          : typeof product['id'] === 'string'
            ? product['id']
            : undefined;
      if (id === undefined) return [];
      return [
        {
          value: id,
          label:
            typeof product['name'] === 'string'
              ? `${product['name']} (${id})`
              : id,
        },
      ];
    });
  if (amendments.length > 0) {
    base['amendmentId'] = amendments;
  }
  for (const [camel, snake] of ALIAS_PAIRS) {
    const options = base[camel] ?? [];
    base[snake] = options;
    base[`${camel}s`] = options;
    base[`${snake}s`] = options;
  }
  // Seed lots carry an identity the inventory aliases do not: offer the exact
  // lot id the relicense and isolation tools read, straight from the board.
  const seedLotOptions = (context?.desks?.seed?.lots ?? []).map((lot) => ({
    value: lot.lotId,
    label: `${lot.productId} (${lot.lotId})`,
  }));
  if (seedLotOptions.length > 0) {
    base['seedLotId'] = seedLotOptions;
    base['seed_lot_id'] = seedLotOptions;
  }
  const waterSources = waterSourceOptions(context?.fields ?? []).map(
    (source) => ({
      value: source.id,
      label: `${source.sourceType} (${source.id})`,
    }),
  );
  if (waterSources.length > 0) {
    base['sourceId'] = waterSources;
    base['source_id'] = waterSources;
  }

  const inventoryLots: EntityOption[] = (context.inventory ?? []).flatMap(
    (raw) => {
      const lot = asRecord(raw);
      const id = pickString(lot, [
        'lotId',
        'lot_id',
        'inventoryLotId',
        'id',
      ]);
      if (id === undefined) return [];
      const product = pickString(lot, ['productId', 'product_id']) ?? id;
      const quantity =
        typeof lot['quantity'] === 'number' ? lot['quantity'] : undefined;
      const unit = typeof lot['unit'] === 'string' ? lot['unit'] : undefined;
      return [
        {
          value: id,
          label: `${product} · ${quantity ?? '?'}${unit === undefined ? '' : ` ${unit}`} (${id})`,
        },
      ];
    },
  );
  if (inventoryLots.length > 0) {
    base['lotId'] = inventoryLots;
    base['lot_id'] = inventoryLots;
  }
  const structures: EntityOption[] = (
    context.desks?.infrastructure?.structures ?? []
  ).map((structure) => ({
    value: structure.id,
    label: `${structure.coldStore === true ? 'Cold store' : 'Structure'} ${structure.id}`,
  }));
  if (structures.length > 0) {
    base['structureId'] = structures;
    base['structure_id'] = structures;
  }
  const tickets: EntityOption[] = (
    context.desks?.sales?.settlementReceipts?.receipts ?? []
  ).map((receipt) => ({
    value: receipt.ticketId,
    label: `Ticket ${receipt.ticketId} · ${receipt.lotId} · day ${receipt.day}`,
  }));
  if (tickets.length > 0) {
    base['ticketId'] = tickets;
    base['ticket_id'] = tickets;
  }

  const elevatorIds = [
    ...new Set(
      (context.desks?.sales?.elevator?.slots ?? []).map(
        (slot) => slot.elevatorId,
      ),
    ),
  ];
  if (elevatorIds.length > 0) {
    const elevatorOptions = elevatorIds.map((id) => ({
      value: id,
      label: `Elevator ${id}`,
    }));
    base['dest'] = elevatorOptions;
    base['destination'] = elevatorOptions;
    base['elevatorId'] = elevatorOptions;
  }
  const slotIds = [
    ...new Set(
      (context.desks?.sales?.elevator?.slots ?? []).map((slot) => slot.slotId),
    ),
  ];
  if (slotIds.length > 0) {
    base['slotId'] = slotIds.map((id) => ({ value: id, label: `Slot ${id}` }));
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

  const floodAssets: EntityOption[] = [
    ...(context.machines ?? []).map((machine) => ({
      value: machine.machineId,
      label: `${machine.name} (${machine.machineId})`,
    })),
    ...(context.desks?.infrastructure?.structures ?? []).map((structure) => ({
      value: structure.id,
      label: `${structure.coldStore === true ? 'Cold store' : 'Structure'} ${structure.id}`,
    })),
    ...(context.desks?.infrastructure?.assets ?? []).map((asset) => ({
      value: asset.id,
      label: `${asset.kind} ${asset.id}`,
    })),
  ];
  if (floodAssets.length > 0) {
    base['assetId'] = floodAssets;
    base['asset_id'] = floodAssets;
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
