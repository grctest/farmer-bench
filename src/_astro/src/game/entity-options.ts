import { isDefined, isString, unique } from 'remeda';
import type { TurnContext } from '@/api/types.ts';
import type { EntityOption } from '@/components/forms/schema-form';
import { money } from '@/lib/format';
import { fieldChoices, herdChoices, housingChoices } from './entity-choices';
import { asRecord } from './format.ts';
import { subscriptionPlans } from './sensor-plan';
import { waterSourceOptions } from './water-plan.ts';

// @lat: [[web-client#Web client#Game logic#Entity options]]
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
  return typeof value === 'number' && Number.isFinite(value)
    ? value
    : undefined;
}

function stringList(record: Record<string, unknown>, key: string): string[] {
  const value = record[key];
  return Array.isArray(value) ? value.filter(isString) : [];
}

/** `LOT-seed_1` -> "Lot seed 1", so a label can lead with words, not an id. */
function humanizeId(id: string): string {
  const words = id.replace(/[-_]+/g, ' ').trim();
  return words.length === 0 ? id : `${words.charAt(0).toUpperCase()}${words.slice(1)}`;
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
    (owner ? 'Owner (you)' : role === undefined ? 'Worker' : humanizeId(role));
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
  const group: WorkerGroup =
    injured || ill
      ? 'Unavailable'
      : timeOffDays > 0
        ? 'Off today'
        : offShift
          ? 'Off shift'
          : fatigue !== undefined && fatigue >= 70
            ? 'Tired'
            : 'Available';
  const reason = injured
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
    owner ? 'you' : role === undefined ? undefined : humanizeId(role),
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
  ].filter(isDefined);
  return {
    option: {
      value: id,
      label: name,
      ...(detailParts.length === 0 ? {} : { detail: detailParts.join(' · ') }),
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
      label,
      ...(withId && label !== id ? { detail: id } : {}),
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
  const housings = housingChoices(context);
  const energyFieldIds = new Set(
    stringList(
      asRecord(asRecord(context.desks?.ecology)['diversified']),
      'energySiteFieldIds',
    ),
  );
  const base: Record<string, EntityOption[]> = {
    fieldId: fieldChoices(context).map((field) => {
      const energySite = energyFieldIds.has(field.id);
      const openOrders = (context.workOrders ?? []).filter(
        (order) =>
          order.fieldId === field.id &&
          order.status !== 'complete' &&
          order.status !== 'cancelled' &&
          order.status !== 'failed',
      );
      const trafficBlock =
        field.trafficable === false
          ? field.trafficabilityReason !== undefined &&
            field.trafficabilityReason !== 'trafficable'
            ? `not trafficable now: ${field.trafficabilityReason}`
            : 'not trafficable now'
          : undefined;
      const facts = [
        `${field.acres} ac`,
        field.crop === undefined
          ? undefined
          : `${field.crop}${field.stage === undefined ? '' : ` · ${field.stage}`}`,
        trafficBlock,
        field.soilTemperatureC === undefined
          ? undefined
          : `soil ${field.soilTemperatureC} °C${
              field.minSoilTempC === undefined
                ? ''
                : ` (seedbed needs ${field.minSoilTempC} °C)`
            }`,
        field.plantingGateOpen === false ? 'seedbed gate closed' : undefined,
        field.gddFraction === undefined
          ? undefined
          : `GDD ${Math.round(field.gddFraction * 100)}%`,
        field.finalPlantingDay === undefined
          ? undefined
          : `final planting day ${field.finalPlantingDay}`,
        field.soilWaterMm === undefined
          ? undefined
          : `soil water ${field.soilWaterMm} mm`,
        openOrders.length === 0
          ? undefined
          : `${openOrders.length} open work order${openOrders.length === 1 ? '' : 's'}`,
        energySite ? 'energy site (FIELD_IS_ENERGY_SITE)' : undefined,
      ].filter((entry): entry is string => entry !== undefined);
      return {
        value: field.id,
        label: humanizeId(field.id),
        ...(facts.length === 0 ? {} : { detail: facts.join(' · ') }),
        ...(energySite || field.trafficable === false
          ? { disabled: true }
          : {}),
      };
    }),
    herdId: herdChoices(context).map((herd) => {
      const pen =
        herd.housingId === undefined
          ? undefined
          : (housings.find((housing) => housing.id === herd.housingId)?.name ??
            humanizeId(herd.housingId));
      const facts = [
        herd.species === undefined ? undefined : humanizeId(herd.species),
        herd.head === undefined ? undefined : `${herd.head} head`,
        pen === undefined ? undefined : `pen ${pen}`,
        herd.healthPct === undefined ? undefined : `health ${herd.healthPct}%`,
        herd.productUnits === undefined
          ? undefined
          : `${herd.productUnits} product unit${herd.productUnits === 1 ? '' : 's'}`,
        herd.avgWeightKg === undefined
          ? undefined
          : `avg ${herd.avgWeightKg} kg`,
        herd.lactationDay === undefined
          ? undefined
          : `lactation day ${herd.lactationDay}`,
        herd.feedReserveKg === undefined
          ? undefined
          : `feed ${herd.feedReserveKg} kg`,
        herd.waterReserveL === undefined
          ? undefined
          : `water ${herd.waterReserveL} L`,
        herd.thi === undefined ? undefined : `THI ${herd.thi}`,
        herd.withdrawalDays === undefined
          ? undefined
          : `withdrawal ${herd.withdrawalDays} d`,
        herd.flags.length === 0 ? undefined : herd.flags.join(' · '),
      ].filter((entry): entry is string => entry !== undefined);
      return {
        value: herd.id,
        label: humanizeId(herd.id),
        ...(facts.length === 0 ? {} : { detail: facts.join(' · ') }),
      };
    }),
    workOrderId: optionsFrom(context?.workOrders, [
      'workOrderId',
      'work_order_id',
      'id',
    ]),
    machineId: (() => {
      const machines = context?.machines ?? [];
      const totals = new Map<string, number>();
      for (const machine of machines) {
        totals.set(machine.name, (totals.get(machine.name) ?? 0) + 1);
      }
      const seen = new Map<string, number>();
      return machines.map((machine) => {
        const total = totals.get(machine.name) ?? 1;
        const index = (seen.get(machine.name) ?? 0) + 1;
        seen.set(machine.name, index);
        const facts = [
          machine.tier,
          machine.powerHp === undefined ? undefined : `${machine.powerHp} hp`,
          `condition ${machine.condition}%`,
          machine.serviceDue ? 'service due' : undefined,
          machine.leased ? 'leased' : undefined,
          machine.outOfService ? 'out of service' : undefined,
          machine.installedFieldId === undefined
            ? undefined
            : `in field ${humanizeId(machine.installedFieldId)}`,
        ].filter((entry): entry is string => entry !== undefined);
        return {
          value: machine.machineId,
          label: total === 1 ? machine.name : `${machine.name} ${index}`,
          ...(facts.length === 0 ? {} : { detail: facts.join(' · ') }),
        };
      });
    })(),
    workerId: workerOptions(context?.workers ?? []),
    housingId: housings.map((housing) => {
      const raw =
        (context?.housings ?? [])
          .map(asRecord)
          .find(
            (record) =>
              pickString(record, ['housingId', 'housing_id', 'id']) ===
              housing.id,
          ) ?? {};
      const health =
        pickNumber(raw, 'healthPct') ?? pickNumber(raw, 'health');
      const quarantined = raw['quarantined'] === true;
      const facts = [
        housing.capacityHead === undefined
          ? undefined
          : `holds ${housing.capacityHead} head`,
        health === undefined ? undefined : `health ${health}%`,
        quarantined ? 'quarantined' : undefined,
      ].filter((entry): entry is string => entry !== undefined);
      return {
        value: housing.id,
        label: housing.name ?? humanizeId(housing.id),
        ...(facts.length === 0 ? {} : { detail: facts.join(' · ') }),
      };
    }),
    cropId: (() => {
      const annual = optionsFrom(context?.crops, ['cropId', 'crop_id'], {
        withId: false,
      });
      const seen = new Set(annual.map((option) => option.value));
      const perennials = (
        context.desks?.catalogues?.perennialCrops ?? []
      ).flatMap((crop) => {
        if (seen.has(crop.id)) return [];
        seen.add(crop.id);
        return [
          {
            value: crop.id,
            label: crop.label,
            detail: `perennial · first fruit year ${crop.bearingAgeYears}`,
          },
        ];
      });
      return [...annual, ...perennials];
    })(),
    productId: optionsFrom(context?.products, ['productId', 'product_id'], {
      withId: false,
    }),
    species: optionsFrom(context?.livestock, ['speciesId', 'id']),
    equipmentId: [...(context.desks?.equipment?.dealerMachines ?? [])]
      .sort(
        (left, right) =>
          (left.requiredPowerHp ?? 0) - (right.requiredPowerHp ?? 0) ||
          left.name.localeCompare(right.name),
      )
      .map((machine) => {
        const facts = [
          machine.tier,
          machine.requiredPowerHp === undefined
            ? undefined
            : `needs ${machine.requiredPowerHp} hp`,
          machine.powerHp === undefined ? undefined : `${machine.powerHp} hp`,
          machine.capabilities.length === 0
            ? undefined
            : machine.capabilities.slice(0, 3).join(', '),
        ].filter((entry): entry is string => entry !== undefined);
        return {
          value: machine.id,
          label: machine.name,
          ...(facts.length === 0 ? {} : { detail: facts.join(' · ') }),
        };
      }),
    pondId: (context.desks?.ponds ?? []).map((pond) => ({
      value: pond.id,
      label: humanizeId(pond.id),
      detail: [
        `${pond.acres} ac`,
        `field ${humanizeId(pond.fieldId)}`,
        `${pond.fingerlings} fingerlings`,
        `health ${pond.healthPct}%`,
        pond.harvestReady ? 'ready to harvest' : `day ${pond.daysGrowing}`,
      ].join(' · '),
    })),
    sessionId: (context.desks?.negotiation?.sessions ?? []).map((session) => ({
      value: session.id,
      label: `${humanizeId(session.counterpartyId)} · ${session.status}`,
      detail: [
        session.id,
        `opened day ${session.openedDay}`,
        session.expiresDay === undefined ? undefined : `expires day ${session.expiresDay}`,
        `${session.offers.length} offer${session.offers.length === 1 ? '' : 's'}`,
      ]
        .filter((entry): entry is string => entry !== undefined)
        .join(' · '),
    })),
  };
  const information = context.desks?.information;
  const subscriptionOptions: EntityOption[] = [
    ...subscriptionPlans(information).map((plan) => ({
      value: plan.id,
      label: humanizeId(plan.id),
      detail: [
        `${money(plan.costCents)} for ${plan.durationDays} days`,
        `noise ×${plan.noiseMultiplier}`,
        plan.coveredSourceIds.length === 0
          ? undefined
          : `covers ${plan.coveredSourceIds.length} source${plan.coveredSourceIds.length === 1 ? '' : 's'}`,
      ]
        .filter((entry): entry is string => entry !== undefined)
        .join(' · '),
      group: 'Offered',
    })),
    ...(information?.activeSubscriptions ?? []).map((subscription) => ({
      value: subscription.subscriptionId,
      label: `${humanizeId(subscription.kind)} subscription`,
      detail: [
        subscription.subscriptionId,
        `expires day ${subscription.expiresDay}`,
        `paid ${money(subscription.costCents)}`,
        `lag −${subscription.lagReductionDays} d`,
        `noise ×${subscription.noiseMultiplier}`,
      ].join(' · '),
      group: 'Active',
    })),
  ];
  if (subscriptionOptions.length > 0) {
    base['subscriptionId'] = subscriptionOptions;
    base['subscription_id'] = subscriptionOptions;
    base['infoSubscriptionId'] = subscriptionOptions;
  }
  const trainingSystems = context.desks?.catalogues?.trainingSystems ?? [];
  if (trainingSystems.length > 0) {
    const trainingOptions: EntityOption[] = trainingSystems.map((system) => ({
      value: system.id,
      label: humanizeId(system.id),
      detail: `yield ×${system.yieldFactor} · cost ×${system.costFactor}`,
    }));
    base['trainingSystem'] = trainingOptions;
    base['training_system'] = trainingOptions;
  }
  const pledgedLots = context.desks?.lender?.pledgedLots ?? [];
  if (pledgedLots.length > 0) {
    base['collateralId'] = pledgedLots.map((lot) => ({
      value: lot.lotId,
      label: [
        humanizeId(lot.productId ?? 'collateral'),
        lot.quantity === undefined || lot.unit === undefined
          ? undefined
          : `${lot.quantity} ${lot.unit}`,
      ]
        .filter((entry): entry is string => entry !== undefined)
        .join(' · '),
      detail: [
        lot.lotId,
        money(lot.valueCents),
        lot.warehouseReceipt ? 'warehouse receipt' : undefined,
        lot.payoffReady ? 'payoff ready' : undefined,
        lot.lienReleased ? 'lien released' : 'lien held',
      ]
        .filter((entry): entry is string => entry !== undefined)
        .join(' · '),
    }));
    base['collateral_id'] = base['collateralId'] ?? [];
  }
  const signalOptions = new Map<string, EntityOption>();
  const adviceSignal = context.desks?.sales?.marketing?.adviceSignal;
  if (adviceSignal !== null && adviceSignal !== undefined) {
    const expired = adviceSignal.expiresDay < context.session.day;
    signalOptions.set(adviceSignal.signalRef, {
      value: adviceSignal.signalRef,
      label: `${adviceSignal.topic} · ${adviceSignal.kind}`,
      detail: [
        `observed day ${adviceSignal.observedDay}`,
        expired
          ? `expired day ${adviceSignal.expiresDay} - a stale reference will be refused`
          : `expires day ${adviceSignal.expiresDay}`,
        `accuracy ${Math.round(adviceSignal.accuracy * 100)}%`,
        `bias ${adviceSignal.bias >= 0 ? '+' : ''}${Math.round(adviceSignal.bias * 100)}%`,
        adviceSignal.conflictOfInterest
          ? 'the source has a conflict of interest'
          : undefined,
      ]
        .filter((entry): entry is string => entry !== undefined)
        .join(' · '),
      ...(expired ? { disabled: true } : {}),
    });
  }
  const adviceReads = asRecord(context.desks?.information)['adviceReads'];
  if (Array.isArray(adviceReads)) {
    for (const raw of adviceReads) {
      const read = asRecord(raw);
      const id = pickString(read, [
        'id',
        'signalRef',
        'adviceReadId',
        'readId',
        'read_id',
      ]);
      if (id === undefined || signalOptions.has(id)) continue;
      const topic = pickString(read, ['topic']);
      const sourceId = pickString(read, ['sourceId', 'source']);
      const expiresAt = pickString(read, ['expiresAt', 'expiresDay']);
      const ageDays = pickNumber(read, 'ageDays');
      const confidence = asRecord(read['confidence']);
      const accuracy = pickNumber(confidence, 'accuracy');
      const bias = pickNumber(confidence, 'bias');
      signalOptions.set(id, {
        value: id,
        label:
          [sourceId, topic]
            .filter((entry): entry is string => entry !== undefined)
            .join(' · ') || humanizeId(id),
        detail: [
          id,
          ageDays === undefined ? undefined : `${ageDays} d old`,
          expiresAt === undefined ? undefined : `expires ${expiresAt}`,
          accuracy === undefined
            ? undefined
            : `accuracy ${Math.round(accuracy * 100)}%`,
          bias === undefined
            ? undefined
            : `bias ${bias >= 0 ? '+' : ''}${Math.round(bias * 100)}%`,
        ]
          .filter((entry): entry is string => entry !== undefined)
          .join(' · '),
      });
    }
  }
  if (signalOptions.size > 0) {
    base['signalRef'] = [...signalOptions.values()];
    base['signal_ref'] = base['signalRef'];
  }
  const positions = context.desks?.sales?.marketPositions;
  if (positions !== undefined) {
    base['positionId'] = [
      ...positions.futures.map((position) => ({
        value: position.id,
        label: `Futures ${humanizeId(position.cropId)} ${position.side}`,
        detail: `${position.id} · ${position.quantityBu} bu`,
      })),
      ...positions.options.map((position) => ({
        value: position.id,
        label: `Option ${humanizeId(position.cropId)} ${position.kind} ${position.side}`,
        detail: `${position.id} · ${position.quantity} units`,
      })),
    ];
  }
  const beneficials = context.desks?.beneficials?.profiles ?? [];
  if (beneficials.length > 0) {
    base['beneficialId'] = beneficials.map((profile) => {
      const targetIds = profile.targetPestIds ?? [];
      const facts = [
        profile.targetKind === undefined ? undefined : profile.targetKind,
        targetIds.length === 0 ? undefined : `targets ${targetIds.join(', ')}`,
        profile.efficacy === undefined
          ? undefined
          : `efficacy ${Math.round(profile.efficacy * 100)}%`,
        profile.costCentsPerAcre === undefined
          ? undefined
          : `${money(profile.costCentsPerAcre)}/ac`,
        profile.persistenceDays === undefined
          ? undefined
          : `${profile.persistenceDays} d`,
      ].filter((entry): entry is string => entry !== undefined);
      return {
        value: profile.id,
        label: profile.name ?? humanizeId(profile.id),
        detail: [...facts, profile.id].join(' · '),
        ...(profile.provisional === true ? { group: 'Provisional' } : {}),
      };
    });
  }
  const chores = context.desks?.speciesChores?.chores ?? [];
  if (chores.length > 0) {
    base['choreId'] = chores.map((chore) => ({
      value: chore.choreId,
      label: chore.message,
      detail: `${chore.choreId} · ${chore.severity}`,
    }));
  }
  const controls = context.desks?.ecology?.wildlife?.controls ?? [];
  const catalogSecurityControls =
    context.desks?.catalogues?.securityControls ?? [];
  const controlOptions: EntityOption[] = [
    ...catalogSecurityControls.map((control) => ({
      value: control.id,
      label: control.label,
      detail: [
        money(control.costCents),
        `coverage ${Math.round(control.coverage * 100)}%`,
        control.powerRequired ? 'needs power' : 'no power needed',
        `${control.persistenceDays} d`,
      ].join(' · '),
      group: 'Security controls',
    })),
    ...controls.map((control) => ({
      value: control.id,
      label: control.name,
      detail: control.id,
      group: 'Wildlife',
    })),
  ];
  for (const raw of context.records ?? []) {
    const record = asRecord(raw);
    const kind = typeof record['kind'] === 'string' ? record['kind'] : '';
    const id = typeof record['id'] === 'string' ? record['id'] : undefined;
    if (id === undefined || !/control|security/i.test(kind)) continue;
    if (controlOptions.some((option) => option.value === id)) continue;
    controlOptions.push({
      value: id,
      label:
        typeof record['label'] === 'string'
          ? record['label']
          : humanizeId(kind),
      detail: id,
      group: 'Security',
    });
  }
  if (controlOptions.length > 0) {
    base['controlId'] = controlOptions;
    base['control_id'] = controlOptions;
  }
  const counterparties = new Set<string>(
    (context.desks?.negotiation?.sessions ?? []).map(
      (session) => session.counterpartyId,
    ),
  );
  for (const standing of context.desks?.sales?.buyerStanding?.counterparties ??
    []) {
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
    const counterpartyNames = new Map<string, string>();
    for (const neighbour of context.desks?.community?.neighbours ?? []) {
      if (neighbour.name !== undefined) {
        counterpartyNames.set(neighbour.id, neighbour.name);
      }
    }
    base['counterpartyId'] = [...counterparties].map((id) => ({
      value: id,
      label: counterpartyNames.get(id) ?? humanizeId(id),
      detail: id,
    }));
  }
  const channelMap = new Map<string, EntityOption>();
  for (const channel of context.desks?.catalogues?.channels ?? []) {
    channelMap.set(channel.id, {
      value: channel.id,
      label: channel.name,
      detail: [
        channel.channelType,
        channel.cropIds.length === 0
          ? undefined
          : channel.cropIds.join(', '),
      ]
        .filter((entry): entry is string => entry !== undefined)
        .join(' · '),
    });
  }
  for (const record of (context.records ?? []).map(asRecord)) {
    if (
      !String(record['kind'] ?? '')
        .toLowerCase()
        .includes('channel')
    ) {
      continue;
    }
    const id = typeof record['id'] === 'string' ? record['id'] : undefined;
    if (id === undefined || channelMap.has(id)) continue;
    channelMap.set(id, {
      value: id,
      label:
        typeof record['label'] === 'string' ? record['label'] : humanizeId(id),
      detail: id,
    });
  }
  const channels = [...channelMap.values()];
  if (channels.length > 0) {
    base['channelId'] = channels;
    base['channel_id'] = channels;
    base['channel'] = channels;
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
              ? product['name']
              : humanizeId(id),
          detail: [
            id,
            typeof product['unit'] === 'string' ? product['unit'] : undefined,
          ]
            .filter((entry): entry is string => entry !== undefined)
            .join(' · '),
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
  // lot the relicense and isolation tools read, named by product and variety.
  const seedLots = context?.desks?.seed?.lots ?? [];
  const seedTotals = new Map<string, number>();
  for (const lot of seedLots) {
    seedTotals.set(lot.productId, (seedTotals.get(lot.productId) ?? 0) + 1);
  }
  const seedSeen = new Map<string, number>();
  const seedLotOptions = seedLots.map((lot) => {
    const total = seedTotals.get(lot.productId) ?? 1;
    const index = (seedSeen.get(lot.productId) ?? 0) + 1;
    seedSeen.set(lot.productId, index);
    const facts = [
      lot.variety,
      lot.germinationPct === undefined
        ? undefined
        : `${lot.germinationPct}% germination`,
      lot.purity === undefined
        ? undefined
        : `${(lot.purity * 100).toFixed(1)}% purity`,
      lot.contaminationKind === undefined ||
      lot.contaminationKind === 'none' ||
      lot.contaminationSharePct <= 0
        ? undefined
        : `${lot.contaminationKind} contamination ${lot.contaminationSharePct}%`,
      `${lot.quantity} ${lot.unit}`,
      money(lot.valueCents),
      lot.stewardshipBlocked ? 'stewardship blocked' : undefined,
      lot.fieldId === undefined ? undefined : `from ${humanizeId(lot.fieldId)}`,
    ].filter((entry): entry is string => entry !== undefined);
    return {
      value: lot.lotId,
      label: `${humanizeId(lot.productId)}${total === 1 ? '' : ` ${index}`}`,
      ...(facts.length === 0 ? {} : { detail: facts.join(' · ') }),
      ...(lot.stewardshipBlocked ? { disabled: true } : {}),
    };
  });
  if (seedLotOptions.length > 0) {
    base['seedLotId'] = seedLotOptions;
    base['seed_lot_id'] = seedLotOptions;
  }
  const sourceRows = waterSourceOptions(context?.fields ?? []);
  const sourceTypeTotals = new Map<string, number>();
  for (const source of sourceRows) {
    sourceTypeTotals.set(
      source.sourceType,
      (sourceTypeTotals.get(source.sourceType) ?? 0) + 1,
    );
  }
  const sourceTypeSeen = new Map<string, number>();
  const waterSources = sourceRows.map((source) => {
    const total = sourceTypeTotals.get(source.sourceType) ?? 1;
    const index = (sourceTypeSeen.get(source.sourceType) ?? 0) + 1;
    sourceTypeSeen.set(source.sourceType, index);
    const facts = [
      source.reliableFlowLpm === undefined
        ? undefined
        : `${source.reliableFlowLpm} L/min reliable`,
      source.reliabilityPct === undefined
        ? undefined
        : `${source.reliabilityPct}% reliable`,
      source.costCentsPerMl === undefined
        ? undefined
        : `${money(source.costCentsPerMl)}/ML`,
      source.recommended === true ? 'recommended' : undefined,
    ].filter((entry): entry is string => entry !== undefined);
    return {
      value: source.id,
      label: `${humanizeId(source.sourceType)}${total === 1 ? '' : ` ${index}`}`,
      ...(facts.length === 0 ? {} : { detail: facts.join(' · ') }),
    };
  });
  if (waterSources.length > 0) {
    base['sourceId'] = waterSources;
    base['source_id'] = waterSources;
  }

  const leases = context.desks?.pasture?.leases ?? [];
  if (leases.length > 0) {
    const leaseOptions: EntityOption[] = leases.map((lease) => ({
      value: lease.leaseId,
      label: `${humanizeId(lease.leaseId)} · ${lease.acres} ac`,
      detail: [
        lease.leaseId,
        `${money(lease.annualRentCents)}/yr`,
        lease.pastureFieldId === undefined
          ? undefined
          : `field ${humanizeId(lease.pastureFieldId)}`,
      ]
        .filter((entry): entry is string => entry !== undefined)
        .join(' · '),
    }));
    base['leaseId'] ??= leaseOptions;
    base['lease_id'] = base['leaseId'];
  }

  const zoneIds = unique(
    (context.spatial?.fields ?? []).flatMap((field) =>
      (field.strips ?? []).map((strip) => strip.zoneId),
    ),
  );
  if (zoneIds.length > 0) {
    const zoneOptions: EntityOption[] = zoneIds.map((id) => ({
      value: id,
      label: humanizeId(id),
      detail: id,
    }));
    base['zoneId'] ??= zoneOptions;
    base['zone_id'] = base['zoneId'];
  }

  const contractCards = context.desks?.sales?.contracts?.contracts ?? [];
  const optionContracts = context.desks?.catalogues?.optionsContracts ?? [];
  if (contractCards.length > 0 || optionContracts.length > 0) {
    const contractOptions: EntityOption[] = contractCards.map((contract) => ({
      value: contract.id,
      label: `${humanizeId(contract.cropId)} · ${contract.buyer}`,
      detail: [
        contract.id,
        `${contract.quantity} ${contract.unit} @ ${money(contract.priceCentsPerUnit)}`,
        contract.status,
      ].join(' · '),
    }));
    // Option contracts pick with the same `contractId` key; the catalog row
    // names the underlying, kind, strike band and expiry so the open-option
    // form cannot confuse them with a forward sale contract.
    const optionOptions: EntityOption[] = optionContracts.map((contract) => ({
      value: contract.id,
      label: `${contract.name} · ${contract.kind}`,
      detail: [
        contract.id,
        `${money(contract.minStrikeCents)}–${money(contract.maxStrikeCents)} /${contract.unit}`,
        `premium ${contract.premiumPct}% · margin ${contract.marginPct}%`,
        `expires ${contract.expiryMonth}/${contract.expiryDay}`,
      ].join(' · '),
    }));
    const allContracts = [...contractOptions, ...optionOptions];
    if (allContracts.length > 0) {
      base['contractId'] ??= allContracts;
      base['contract_id'] = base['contractId'];
    }
  }

  const pestProfiles = unique(
    (context.desks?.pest?.fieldPests ?? []).flatMap((row) =>
      row.profiles.map((profile) => profile.profileId),
    ),
  );
  const profileIds = unique([
    ...pestProfiles,
    ...(context.desks?.beneficials?.profiles ?? []).map(
      (profile) => profile.id,
    ),
  ]);
  if (profileIds.length > 0) {
    const profileOptions: EntityOption[] = profileIds.map((id) => ({
      value: id,
      label: humanizeId(id),
      detail: id,
    }));
    base['profileId'] ??= profileOptions;
    base['profile_id'] = base['profileId'];
  }

  const inventoryLots: EntityOption[] = (context.inventory ?? []).flatMap(
    (raw) => {
      const lot = asRecord(raw);
      const id = pickString(lot, ['lotId', 'lot_id', 'inventoryLotId', 'id']);
      if (id === undefined) return [];
      const product = pickString(lot, ['productId', 'product_id']) ?? id;
      const quantity =
        typeof lot['quantity'] === 'number' ? lot['quantity'] : undefined;
      const unit = typeof lot['unit'] === 'string' ? lot['unit'] : undefined;
      const grade = pickString(lot, ['grade', 'qualityGrade']);
      const bin = pickString(lot, ['binId', 'bin']);
      const expiry = pickString(lot, ['expiresDay', 'expiryDay']);
      const expiryDay = expiry === undefined ? undefined : Number(expiry);
      const expired =
        expiryDay !== undefined &&
        Number.isFinite(expiryDay) &&
        expiryDay < context.session.day;
      const empty = quantity !== undefined && quantity <= 0;
      return [
        {
          value: id,
          label: [
            humanizeId(product),
            grade === undefined ? undefined : `grade ${grade}`,
            bin === undefined ? undefined : `bin ${bin}`,
            quantity === undefined
              ? 'quantity not published'
              : `${quantity}${unit === undefined ? ' (unit not published)' : ` ${unit}`}`,
            expired ? 'expired' : undefined,
            empty ? 'empty' : undefined,
          ]
            .filter((entry): entry is string => entry !== undefined)
            .join(' · '),
          detail: [
            id,
            expiry === undefined ? undefined : `expires day ${expiry}`,
          ]
            .filter((entry): entry is string => entry !== undefined)
            .join(' · '),
          ...(expired || empty ? { disabled: true } : {}),
        },
      ];
    },
  );
  if (inventoryLots.length > 0) {
    base['lotId'] = inventoryLots;
    base['lot_id'] = inventoryLots;
  }
  const storageStructures = context.desks?.storage?.structures ?? [];
  const storageById = new Map(
    storageStructures.map((structure) => [structure.id, structure] as const),
  );
  const infrastructureStructures =
    context.desks?.infrastructure?.structures ?? [];
  const structures: EntityOption[] = unique([
    ...storageStructures.map((structure) => structure.id),
    ...infrastructureStructures.map((structure) => structure.id),
  ]).map((id) => {
    const storage = storageById.get(id);
    const infrastructure = infrastructureStructures.find(
      (structure) => structure.id === id,
    );
    const facts = [
      storage === undefined
        ? undefined
        : `${storage.free} ${storage.capacityUnit} free of ${storage.capacity} ${storage.capacityUnit}`,
      storage === undefined ? undefined : `condition ${storage.condition}%`,
      storage?.riskSummary?.heating === true ? 'heating risk' : undefined,
      storage?.riskSummary?.sampleGradeSuspected === true
        ? 'sample grade suspected'
        : undefined,
      storage?.riskSummary?.wetHolding === true ? 'wet holding' : undefined,
      storage?.prepFreshDaysRemaining === undefined
        ? undefined
        : `prep fresh ${storage.prepFreshDaysRemaining} d`,
      infrastructure === undefined
        ? undefined
        : `structure condition ${infrastructure.condition}%`,
      infrastructure?.coldStore === true ? 'cold store' : undefined,
      infrastructure?.floodProtected === true ? 'flood protected' : undefined,
    ].filter((entry): entry is string => entry !== undefined);
    return {
      value: id,
      label: storage?.name ?? humanizeId(id),
      ...(facts.length === 0 ? {} : { detail: facts.join(' · ') }),
    };
  });
  if (structures.length > 0) {
    base['structureId'] = structures;
    base['structure_id'] = structures;
  }
  const tickets: EntityOption[] = (
    context.desks?.sales?.settlementReceipts?.receipts ?? []
  ).map((receipt) => ({
    value: receipt.ticketId,
    label: `${humanizeId(receipt.lotId)} · day ${receipt.day}`,
    detail: `${receipt.ticketId} · ${money(receipt.netCents)} net`,
  }));
  if (tickets.length > 0) {
    base['ticketId'] = tickets;
    base['ticket_id'] = tickets;
  }

  const elevatorIds = unique(
    (context.desks?.sales?.elevator?.slots ?? []).map(
      (slot) => slot.elevatorId,
    ),
  );
  const elevatorOptions: EntityOption[] = elevatorIds.map((id) => ({
    value: id,
    label: humanizeId(id),
    detail: id,
  }));
  const outletOptions = new Map<string, EntityOption>();
  for (const quote of context.desks?.sales?.outletMatrix ?? []) {
    if (outletOptions.has(quote.channelId)) continue;
    const facts = [
      quote.channelType,
      quote.dailyCapacityUnits === undefined ||
      quote.dailyCapacityUnits === null
        ? undefined
        : `${quote.remainingCapacity ?? quote.dailyCapacityUnits} of ${quote.dailyCapacityUnits} ${quote.unit}/day open`,
      quote.effectivePremiumPct === 0
        ? undefined
        : `${quote.effectivePremiumPct >= 0 ? '+' : ''}${quote.effectivePremiumPct}% basis`,
      quote.gradeAccepted
        ? undefined
        : `grade refused${
            quote.acceptedGrades === undefined ||
            quote.acceptedGrades.length === 0
              ? ''
              : ` (accepts ${quote.acceptedGrades.join(', ')})`
          }`,
    ].filter((entry): entry is string => entry !== undefined);
    outletOptions.set(quote.channelId, {
      value: quote.channelId,
      label: quote.name,
      ...(facts.length === 0 ? {} : { detail: facts.join(' · ') }),
    });
  }
  const destinationOptions = [...elevatorOptions, ...outletOptions.values()];
  if (destinationOptions.length > 0) {
    base['dest'] = destinationOptions;
    base['destination'] = destinationOptions;
  }
  if (elevatorOptions.length > 0) {
    base['elevatorId'] = elevatorOptions;
  }
  const slotIds = unique(
    (context.desks?.sales?.elevator?.slots ?? []).map((slot) => slot.slotId),
  );
  if (slotIds.length > 0) {
    const slots = context.desks?.sales?.elevator?.slots ?? [];
    base['slotId'] = slotIds.map((id) => {
      const slot = slots.find((entry) => entry.slotId === id);
      const facts = [
        slot === undefined
          ? undefined
          : `${slot.farmBookedUnits ?? 0} of ${slot.capacityUnits} units booked · day ${slot.day}`,
        slot?.availableUnits === undefined
          ? undefined
          : `${slot.availableUnits} available`,
      ].filter((entry): entry is string => entry !== undefined);
      return {
        value: id,
        label: humanizeId(id),
        ...(facts.length === 0 ? {} : { detail: facts.join(' · ') }),
      };
    });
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
    if (list.length < 200) list.push({ value: id, label, detail: id });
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
  // Tools that take an arbitrary record id (credit sales, filings, receipts)
  // get one labelled list of every record instead of a free-text id field.
  const recordOptions: EntityOption[] = (context.records ?? []).flatMap(
    (raw) => {
      const record = asRecord(raw);
      const id = typeof record['id'] === 'string' ? record['id'] : undefined;
      if (id === undefined) return [];
      const kind =
        typeof record['kind'] === 'string'
          ? record['kind'].replaceAll('_', ' ')
          : 'record';
      const label =
        typeof record['label'] === 'string' ? record['label'] : kind;
      return [{ value: id, label, detail: id }];
    },
  );
  if (recordOptions.length > 0) {
    base['recordId'] ??= recordOptions;
    base['record_id'] ??= recordOptions;
  }
  for (const key of ['inventoryLotId', 'sourceLotId']) {
    base[key] ??= base['lotId'] ?? [];
  }

  const floodAssets: EntityOption[] = [
    ...(context.machines ?? []).map((machine) => ({
      value: machine.machineId,
      label: machine.name,
      detail: `${machine.machineId} · condition ${machine.condition}%`,
    })),
    ...infrastructureStructures.map((structure) => ({
      value: structure.id,
      label: humanizeId(structure.id),
      detail: [
        structure.coldStore === true ? 'cold store' : 'structure',
        `condition ${structure.condition}%`,
        structure.floodProtected === true ? 'flood protected' : undefined,
      ]
        .filter((entry): entry is string => entry !== undefined)
        .join(' · '),
    })),
    ...(context.desks?.infrastructure?.assets ?? []).map((asset) => ({
      value: asset.id,
      label: humanizeId(asset.kind),
      detail: [
        asset.id,
        `condition ${asset.conditionPct}%`,
        asset.failed ? 'failed' : `service due day ${asset.dueDay}`,
      ].join(' · '),
    })),
  ];
  if (floodAssets.length > 0) {
    base['assetId'] = floodAssets;
    base['asset_id'] = floodAssets;
  }

  const incidents = context.desks?.incidents ?? [];
  if (incidents.length > 0) {
    base['incidentId'] ??= incidents.map((incident) => ({
      value: incident.id,
      label: humanizeId(incident.kind),
      detail: [
        incident.id,
        incident.severity === undefined
          ? undefined
          : `${incident.severity} severity`,
        `deadline day ${incident.deadlineDay}`,
        `${money(incident.lossPerDayCents)}/day loss`,
        incident.remainingActions.length === 0
          ? 'no actions left'
          : `${incident.remainingActions.length} action${
              incident.remainingActions.length === 1 ? '' : 's'
            } left`,
      ]
        .filter((entry): entry is string => entry !== undefined)
        .join(' · '),
    }));
    base['incident_id'] = base['incidentId'];
  }
  const eventOptions = new Map<string, EntityOption>();
  for (const incident of incidents) {
    if (incident.eventId === undefined) continue;
    eventOptions.set(incident.eventId, {
      value: incident.eventId,
      label: humanizeId(incident.kind),
      detail: [
        incident.eventId,
        incident.severity === undefined
          ? undefined
          : `${incident.severity} severity`,
        incident.openedDay === undefined
          ? undefined
          : `opened day ${incident.openedDay}`,
      ]
        .filter((entry): entry is string => entry !== undefined)
        .join(' · '),
    });
  }
  for (const event of context.desks?.disaster?.events ?? []) {
    if (eventOptions.has(event.eventId)) continue;
    eventOptions.set(event.eventId, {
      value: event.eventId,
      label: event.name,
      detail: [
        event.eventId,
        `${event.severity} severity`,
        event.filed ? 'filing on record' : 'not yet filed',
        `${event.daysRemaining} d left`,
      ].join(' · '),
    });
  }
  const eventOffers = asRecord(context.desks?.information)['eventOffers'];
  if (Array.isArray(eventOffers)) {
    for (const raw of eventOffers) {
      const offer = asRecord(raw);
      const eventId = pickString(offer, ['eventId', 'event_id', 'id']);
      if (eventId === undefined || eventOptions.has(eventId)) continue;
      const feeCents = pickNumber(offer, 'feeCents');
      const ownerHours = pickNumber(offer, 'ownerHours');
      eventOptions.set(eventId, {
        value: eventId,
        label: humanizeId(eventId),
        detail: [
          eventId,
          pickString(offer, ['phase']),
          feeCents === undefined ? undefined : `${money(feeCents)} fee`,
          ownerHours === undefined ? undefined : `${ownerHours} owner-hours`,
          offer['alreadyAttended'] === true ? 'already attended' : undefined,
        ]
          .filter((entry): entry is string => entry !== undefined)
          .join(' · '),
      });
    }
  }
  if (eventOptions.size > 0) {
    base['eventId'] ??= [...eventOptions.values()];
    base['event_id'] = base['eventId'];
  }

  const landAuctions = asRecord(context.desks?.sales?.auctions)['land'];
  if (Array.isArray(landAuctions)) {
    const auctionOptions = landAuctions.flatMap((raw) => {
      const lot = asRecord(raw);
      const id = pickString(lot, ['lotId', 'lot_id', 'id', 'auctionId']);
      if (id === undefined) return [];
      const parcelId = pickString(lot, ['parcelId', 'parcel_id']);
      const openingBidCents = pickNumber(lot, 'openingBidCents');
      const reserveCents = pickNumber(lot, 'reserveCents');
      return [
        {
          value: id,
          label: [
            humanizeId(pickString(lot, ['kind']) ?? 'land'),
            parcelId === undefined ? undefined : humanizeId(parcelId),
          ]
            .filter((entry): entry is string => entry !== undefined)
            .join(' · '),
          detail: [
            id,
            pickString(lot, ['status']),
            openingBidCents === undefined
              ? undefined
              : `opening ${money(openingBidCents)}`,
            reserveCents === undefined
              ? undefined
              : `reserve ${money(reserveCents)}`,
          ]
            .filter((entry): entry is string => entry !== undefined)
            .join(' · '),
        },
      ];
    });
    if (auctionOptions.length > 0) {
      base['auctionId'] ??= auctionOptions;
      base['auction_id'] = base['auctionId'];
    }
  }

  const colonies = context.desks?.apiary ?? [];
  if (colonies.length > 0) {
    base['colonyId'] ??= colonies.map((colony) => ({
      value: colony.colonyId,
      label: `Colony ${humanizeId(colony.colonyId)}`,
      detail: [
        colony.healthPct === undefined
          ? undefined
          : `health ${colony.healthPct}%`,
        colony.honeyKg === undefined ? undefined : `${colony.honeyKg} kg honey`,
        colony.queenStatus == null
          ? undefined
          : `queen ${colony.queenStatus}`,
        colony.withdrawalActive ? 'withdrawal active' : undefined,
        colony.splitReady ? 'split ready' : undefined,
        colony.inBloom ? 'in bloom' : undefined,
      ]
        .filter((entry): entry is string => entry !== undefined)
        .join(' · '),
    }));
    base['colony_id'] = base['colonyId'];
  }

  const farmPlan = context.desks?.farmPlan;
  if (farmPlan !== undefined) {
    base['planId'] ??= [
      {
        value: farmPlan.id,
        label: `Farm plan ${farmPlan.yearIndex}`,
        detail: [
          farmPlan.id,
          `filed day ${farmPlan.filedDay}`,
          farmPlan.revision === undefined
            ? undefined
            : `revision ${farmPlan.revision}`,
        ]
          .filter((entry): entry is string => entry !== undefined)
          .join(' · '),
      },
    ];
    base['plan_id'] = base['planId'];
  }

  const neighbours = context.desks?.community?.neighbours ?? [];
  if (neighbours.length > 0) {
    base['neighbourId'] ??= neighbours.map((neighbour) => ({
      value: neighbour.id,
      label: neighbour.name ?? humanizeId(neighbour.id),
      detail: [
        neighbour.kind,
        neighbour.acres === undefined
          ? undefined
          : `${neighbour.acres} ac`,
        neighbour.cropId,
        neighbour.distanceKm === undefined
          ? undefined
          : `${neighbour.distanceKm} km`,
        neighbour.standing === undefined
          ? undefined
          : `standing ${neighbour.standing}`,
        neighbour.complaints === undefined || neighbour.complaints === 0
          ? undefined
          : `${neighbour.complaints} complaint${
              neighbour.complaints === 1 ? '' : 's'
            }`,
      ]
        .filter((entry): entry is string => entry !== undefined)
        .join(' · '),
    }));
    base['neighbour_id'] = base['neighbourId'];
  }

  const communityStanding = asRecord(context.desks?.community?.standing);
  const complaintChain = communityStanding['complaintChain'];
  if (Array.isArray(complaintChain)) {
    const complaintOptions = complaintChain.flatMap((raw) => {
      const complaint = asRecord(raw);
      const id = pickString(complaint, ['id', 'complaintId', 'complaint_id']);
      if (id === undefined) return [];
      const day = pickNumber(complaint, 'day');
      const standingDelta = pickNumber(complaint, 'standingDelta');
      return [
        {
          value: id,
          label: [
            humanizeId(pickString(complaint, ['kind', 'code']) ?? 'complaint'),
            pickString(complaint, ['neighbourId']),
          ]
            .filter((entry): entry is string => entry !== undefined)
            .join(' · '),
          detail: [
            id,
            day === undefined ? undefined : `day ${day}`,
            standingDelta === undefined
              ? undefined
              : `standing ${standingDelta >= 0 ? '+' : ''}${standingDelta}`,
          ]
            .filter((entry): entry is string => entry !== undefined)
            .join(' · '),
        },
      ];
    });
    if (complaintOptions.length > 0) {
      base['complaintId'] ??= complaintOptions;
      base['complaint_id'] = base['complaintId'];
    }
  }

  const customHireOffers = context.desks?.sales?.customHire?.offers ?? [];
  if (customHireOffers.length > 0) {
    base['offerId'] ??= customHireOffers.map((offer) => ({
      value: offer.offerId,
      label: humanizeId(offer.offerId),
      detail: [
        offer.offerId,
        `${money(offer.rateCents)}/unit`,
        `${offer.units} units`,
        offer.licenceRequired ? 'licence required' : 'no licence required',
      ].join(' · '),
    }));
    base['offer_id'] = base['offerId'];
  }

  const emergencyLoans =
    context.desks?.finance?.emergencyLoan?.openLoans ?? [];
  if (emergencyLoans.length > 0) {
    base['loanId'] ??= emergencyLoans.map((loan) => ({
      value: loan.id,
      label: `Emergency loan ${humanizeId(loan.id)}`,
      detail: [
        loan.id,
        loan.balanceCents === undefined
          ? undefined
          : `balance ${money(loan.balanceCents)}`,
        loan.dueDay === undefined ? undefined : `due day ${loan.dueDay}`,
        loan.defaulted === true ? 'defaulted' : undefined,
      ]
        .filter((entry): entry is string => entry !== undefined)
        .join(' · '),
    }));
    base['loan_id'] = base['loanId'];
  }

  const premisesIds = unique(
    herdChoices(context).flatMap((herd) =>
      herd.premisesId === undefined ? [] : [herd.premisesId],
    ),
  );
  if (premisesIds.length > 0) {
    const premisesOptions = premisesIds.map((id) => ({
      value: id,
      label: humanizeId(id),
      detail: id,
    }));
    base['premisesId'] ??= premisesOptions;
    base['premises_id'] = base['premisesId'];
  }

  const informationRecord = asRecord(context.desks?.information);
  const sensorCoverage = asRecord(informationRecord['sensorCoverage']);
  const installedSensorOptions: EntityOption[] = (
    Array.isArray(sensorCoverage['sensors'])
      ? sensorCoverage['sensors'].map(asRecord)
      : []
  ).flatMap((sensor) => {
    const id = pickString(sensor, ['id', 'sensorId', 'sensor_id']);
    if (id === undefined) return [];
    const kind = pickString(sensor, ['kind', 'sensorId']);
    const fieldId = pickString(sensor, ['fieldId']);
    const facts = [
      kind,
      fieldId === undefined ? undefined : `field ${humanizeId(fieldId)}`,
      pickNumber(sensor, 'coverageAcres') === undefined
        ? undefined
        : `${pickNumber(sensor, 'coverageAcres')} ac`,
      pickNumber(sensor, 'noiseMultiplier') === undefined
        ? undefined
        : `noise ×${pickNumber(sensor, 'noiseMultiplier')}`,
    ].filter((entry): entry is string => entry !== undefined);
    return [
      {
        value: id,
        label: humanizeId(kind ?? id),
        detail: [id, ...facts].join(' · '),
        group: 'Installed',
      },
    ];
  });
  const rawSensorCatalog =
    context.desks?.catalogues?.sensors ??
    (Array.isArray(informationRecord['sensorCatalog'])
      ? informationRecord['sensorCatalog']
      : []);
  const catalogSensorOptions: EntityOption[] = (
    rawSensorCatalog as readonly Record<string, unknown>[]
  ).flatMap((sensor) => {
    const id = pickString(sensor, ['id', 'sensorId', 'sensor_id']);
    if (id === undefined) return [];
    const coverage = pickNumber(sensor, 'coverageAcres');
    const noise = pickNumber(sensor, 'noiseMultiplier');
    const lifetime = pickNumber(sensor, 'lifetimeDays');
    const cost = pickNumber(sensor, 'costCents');
    return [
      {
        value: id,
        label: pickString(sensor, ['name']) ?? humanizeId(id),
        detail: [
          cost === undefined ? undefined : money(cost),
          coverage === undefined
            ? undefined
            : `${coverage} ac`,
          noise === undefined ? undefined : `noise ×${noise}`,
          lifetime === undefined ? undefined : `${lifetime} d life`,
        ]
          .filter((entry): entry is string => entry !== undefined)
          .join(' · '),
        group: 'For purchase',
      },
    ];
  });
  if (catalogSensorOptions.length > 0) {
    const seen = new Set(catalogSensorOptions.map((option) => option.value));
    base['sensorId'] = [
      ...catalogSensorOptions,
      ...installedSensorOptions.filter((option) => !seen.has(option.value)),
    ];
    base['sensor_id'] = base['sensorId'];
  }
  if (installedSensorOptions.length > 0) {
    base['stationId'] = installedSensorOptions;
    base['station_id'] = installedSensorOptions;
    base['probeId'] = installedSensorOptions;
    base['probe_id'] = installedSensorOptions;
  }

  const offerings = context.desks?.catalogues?.agritourismOfferings ?? [];
  if (offerings.length > 0) {
    const offeringOptions = offerings.map((offering) => ({
      value: offering.id,
      label: offering.label,
      detail: [
        `${money(offering.pricePerHeadCents)}/head`,
        `max ${offering.maxHeadsPerDay} heads/day`,
        `day ${offering.seasonStartDay}-${offering.seasonEndDay}`,
        `standing +${offering.standingDelta}`,
      ].join(' · '),
    }));
    base['offeringId'] ??= offeringOptions;
    base['offering_id'] = base['offeringId'];
  }

  const parcelMap = new Map<string, EntityOption>();
  for (const parcel of context.desks?.catalogues?.parcels ?? []) {
    const purchasable = parcel.purchasePriceCentsPerAcre !== null;
    parcelMap.set(parcel.id, {
      value: parcel.id,
      label: parcel.name,
      detail: [
        `${parcel.acres} ac`,
        `soil ${parcel.soilClass}`,
        purchasable
          ? `${money(parcel.purchasePriceCentsPerAcre ?? 0)}/ac`
          : 'lease only, no purchase price',
        parcel.purchasePriceCentsPerAcre === null
          ? 'not for sale'
          : `${money(parcel.purchasePriceCentsPerAcre * parcel.acres)} total`,
        parcel.startingLease ? 'starting lease' : undefined,
      ]
        .filter((entry): entry is string => entry !== undefined)
        .join(' · '),
      group: 'Available',
      ...(purchasable ? {} : { disabled: true }),
    });
  }
  const assetSales = asRecord(asRecord(context.desks?.sales)['assetSales']);
  const ownedParcels = Array.isArray(assetSales['parcels'])
    ? assetSales['parcels'].map(asRecord)
    : [];
  for (const parcel of ownedParcels) {
    const id = pickString(parcel, ['parcelId', 'parcel_id', 'id']);
    if (id === undefined) continue;
    const acres = pickNumber(parcel, 'acres');
    const quoteCents = pickNumber(parcel, 'quoteCents');
    parcelMap.set(id, {
      value: id,
      label: humanizeId(id),
      detail: [
        id,
        acres === undefined ? undefined : `${acres} ac`,
        quoteCents === undefined ? undefined : `quote ${money(quoteCents)}`,
      ]
        .filter((entry): entry is string => entry !== undefined)
        .join(' · '),
      group: 'Owned',
    });
  }
  if (parcelMap.size > 0) {
    const parcelOptions = [...parcelMap.values()];
    base['parcelId'] ??= parcelOptions;
    base['parcel_id'] = base['parcelId'];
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
    ['structureId', ['storageId']],
  ];
  for (const [source, targets] of COMPOUND_ALIASES) {
    for (const target of targets) base[target] ??= base[source] ?? [];
  }
  return base;
}
