import type { TurnContext } from '@/api/types.ts';
import { asRecord } from './format';

// @lat: [[web-client#Web client#Game logic#Entity choices]]
export interface FieldChoice {
  readonly id: string;
  readonly acres: number;
  /** False when the field publishes no acreage, so a picker can say so instead of 0. */
  readonly acresKnown?: boolean;
  readonly crop?: string;
  readonly stage?: string;
  readonly soilTemperatureC?: number;
  /** Per-crop seedbed gate from the engine; absent until the view publishes it. */
  readonly minSoilTempC?: number;
  /** Engine's verdict on the seedbed gate; absent until the view publishes it. */
  readonly plantingGateOpen?: boolean;
  readonly soilWaterMm?: number;
  readonly trafficable?: boolean;
  /** Engine's own trafficability verdict word: trafficable|saturated|frozen. */
  readonly trafficabilityReason?: string;
  readonly gddFraction?: number;
  /** Published RMA final-planting day for the field's crop, when named. */
  readonly finalPlantingDay?: number;
}

function idOf(
  record: Record<string, unknown>,
  keys: readonly string[],
  fallback: string,
): string {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === 'string' && value.length > 0) return value;
  }
  return fallback;
}

function numberIn(
  record: Record<string, unknown>,
  keys: readonly string[],
): number | undefined {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === 'number' && Number.isFinite(value)) return value;
  }
  return undefined;
}

/** Acreage wording for a field choice: never prints 0 when the field has no acres. */
export function fieldAcreLabel(
  choice: Pick<FieldChoice, 'acres' | 'acresKnown'>,
): string {
  return choice.acresKnown === false
    ? 'acres not published'
    : `${choice.acres} ac`;
}

export function fieldChoices(context: TurnContext): FieldChoice[] {  return context.fields.map((raw, index) => {
    const record = asRecord(raw);
    const cropRecord = asRecord(record['crop']);
    const crop =
      typeof record['cropId'] === 'string'
        ? record['cropId']
        : typeof record['crop'] === 'string'
          ? record['crop']
          : typeof cropRecord['id'] === 'string'
            ? cropRecord['id']
            : undefined;
    const stage =
      typeof record['stage'] === 'string'
        ? record['stage']
        : typeof cropRecord['stage'] === 'string'
          ? cropRecord['stage']
          : undefined;
    const acres = numberIn(record, ['acres']);
    return {
      id: idOf(record, ['fieldId', 'field_id', 'id'], `field-${index + 1}`),
      acres: acres ?? 0,
      ...(acres === undefined ? { acresKnown: false } : {}),
      ...(crop === undefined ? {} : { crop }),
      ...(stage === undefined ? {} : { stage }),
      ...(numberIn(record, ['soilTemperatureC', 'soil_temperature_c']) ===
      undefined
        ? {}
        : {
            soilTemperatureC: numberIn(record, [
              'soilTemperatureC',
              'soil_temperature_c',
            ]),
          }),
      ...(numberIn(record, [
        'minSoilTempC',
        'seedbedMinTempC',
        'plantingMinSoilTempC',
      ]) === undefined
        ? {}
        : {
            minSoilTempC: numberIn(record, [
              'minSoilTempC',
              'seedbedMinTempC',
              'plantingMinSoilTempC',
            ]),
          }),
      ...(typeof record['plantingGateOpen'] === 'boolean'
        ? { plantingGateOpen: record['plantingGateOpen'] }
        : {}),
      ...(numberIn(record, ['soilWaterMm']) === undefined
        ? {}
        : { soilWaterMm: numberIn(record, ['soilWaterMm']) }),
      ...(typeof record['trafficable'] === 'boolean'
        ? { trafficable: record['trafficable'] }
        : {}),
      ...(typeof record['trafficabilityReason'] === 'string'
        ? { trafficabilityReason: record['trafficabilityReason'] }
        : {}),
      ...(numberIn(record, ['gddFraction']) === undefined
        ? {}
        : { gddFraction: numberIn(record, ['gddFraction']) }),
      ...(numberIn(record, ['finalPlantingDay']) === undefined
        ? {}
        : { finalPlantingDay: numberIn(record, ['finalPlantingDay']) }),
    };
  });
}

export interface HerdChoice {
  readonly id: string;
  readonly species?: string;
  readonly head?: number;
  readonly healthPct?: number;
  readonly feedReserveKg?: number;
  readonly waterReserveL?: number;
  /** Current saleable output units (milk, eggs, wool…) the herd carries. */
  readonly productUnits?: number;
  readonly avgWeightKg?: number;
  readonly lactationDay?: number;
  readonly thi?: number;
  readonly housingId?: string;
  readonly premisesId?: string;
  readonly withdrawalDays?: number;
  readonly heatDanger?: boolean;
  readonly coldDanger?: boolean;
  readonly flags: readonly string[];
}

function flagList(record: Record<string, unknown>): string[] {
  const flags: string[] = [];
  if (record['quarantined'] === true) flags.push('quarantined');
  if (record['pregnant'] === true) flags.push('pregnant');
  if (record['lactating'] === true) flags.push('lactating');
  if (record['sick'] === true || record['disease'] !== undefined) {
    flags.push('sick');
  }
  if (record['newbornHead'] !== undefined) flags.push('newborn');
  if (record['heatDanger'] === true) flags.push('heat danger');
  if (record['coldDanger'] === true) flags.push('cold danger');
  return flags;
}

export function herdChoices(context: TurnContext): HerdChoice[] {
  return context.herds.map((raw, index) => {
    const record = asRecord(raw);
    const withdrawalDays = numberIn(record, [
      'withdrawalDays',
      'withdrawalTicks',
      'milkWithdrawalDays',
      'meatWithdrawalDays',
    ]);
    return {
      id: idOf(record, ['herdId', 'herd_id', 'id'], `herd-${index + 1}`),
      ...(typeof record['speciesId'] === 'string'
        ? { species: record['speciesId'] }
        : typeof record['species'] === 'string'
          ? { species: record['species'] }
          : {}),
      ...(numberIn(record, ['head', 'headCount']) === undefined
        ? {}
        : { head: numberIn(record, ['head', 'headCount']) }),
      ...(numberIn(record, ['healthPct', 'health']) === undefined
        ? {}
        : { healthPct: numberIn(record, ['healthPct', 'health']) }),
      ...(numberIn(record, ['feedReserveKg']) === undefined
        ? {}
        : { feedReserveKg: numberIn(record, ['feedReserveKg']) }),
      ...(numberIn(record, ['waterReserveL', 'drinkableWaterL']) === undefined
        ? {}
        : {
            waterReserveL: numberIn(record, [
              'waterReserveL',
              'drinkableWaterL',
            ]),
          }),
      ...(numberIn(record, ['productUnits']) === undefined
        ? {}
        : { productUnits: numberIn(record, ['productUnits']) }),
      ...(numberIn(record, ['avgWeightKg']) === undefined
        ? {}
        : { avgWeightKg: numberIn(record, ['avgWeightKg']) }),
      ...(numberIn(record, ['lactationDay']) === undefined
        ? {}
        : { lactationDay: numberIn(record, ['lactationDay']) }),
      ...(numberIn(record, ['thi']) === undefined
        ? {}
        : { thi: numberIn(record, ['thi']) }),
      ...(typeof record['housingId'] === 'string'
        ? { housingId: record['housingId'] }
        : {}),
      ...(typeof record['premisesId'] === 'string'
        ? { premisesId: record['premisesId'] }
        : typeof record['premises_id'] === 'string'
          ? { premisesId: record['premises_id'] }
          : {}),
      ...(withdrawalDays === undefined ? {} : { withdrawalDays }),
      ...(record['heatDanger'] === true ? { heatDanger: true } : {}),
      ...(record['coldDanger'] === true ? { coldDanger: true } : {}),
      flags: flagList(record),
    };
  });
}

export interface HousingChoice {
  readonly id: string;
  readonly name?: string;
  readonly capacityHead?: number;
}

export function housingChoices(context: TurnContext): HousingChoice[] {
  return (context.housings ?? []).map((raw, index) => {
    const record = asRecord(raw);
    return {
      id: idOf(
        record,
        ['housingId', 'housing_id', 'id'],
        `housing-${index + 1}`,
      ),
      ...(typeof record['name'] === 'string' ? { name: record['name'] } : {}),
      ...(numberIn(record, ['capacityHead', 'capacity']) === undefined
        ? {}
        : { capacityHead: numberIn(record, ['capacityHead', 'capacity']) }),
    };
  });
}

export function housingHeadroom(
  herd: HerdChoice | undefined,
  housings: readonly HousingChoice[],
): {
  readonly used?: number;
  readonly capacity?: number;
  readonly free?: number;
} {
  if (herd === undefined || herd.housingId === undefined) return {};
  const housing = housings.find((entry) => entry.id === herd.housingId);
  if (housing?.capacityHead === undefined) return {};
  const used = herd.head ?? 0;
  return {
    used,
    capacity: housing.capacityHead,
    free: Math.max(0, housing.capacityHead - used),
  };
}
