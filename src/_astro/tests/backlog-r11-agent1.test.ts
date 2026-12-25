import { describe, expect, test } from 'bun:test';
import type { TurnContext } from '../src/api/types.ts';
import { buildEntityOptions } from '../src/game/entity-options.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#backlog-r11-agent1]]
function context(overrides: Record<string, unknown> = {}): TurnContext {
  return {
    fields: [{ fieldId: 'F-001', acres: 40 }],
    herds: [{ herdId: 'H-001', premisesId: 'PREM-H-001' }],
    housings: [],
    workOrders: [],
    machines: [],
    workers: [],
    inventory: [],
    crops: [],
    products: [],
    livestock: [],
    records: [],
    session: { day: 10 },
    ...overrides,
  } as unknown as TurnContext;
}

describe('round-11 option catalogs', () => {
  test('offers sensor catalog ids and installed sensors for sensorId', () => {
    const options = buildEntityOptions(
      context({
        desks: {
          catalogues: {
            sensors: [
              {
                id: 'rain_gauge',
                name: 'Tipping-bucket rain gauge',
                kind: 'field_sensor',
                costCents: 180_00,
                installOwnerHours: 1,
                coverageAcres: 80,
                lifetimeDays: 1825,
                noiseMultiplier: 0.72,
              },
            ],
          },
          information: {
            sensorCoverage: {
              sensors: [
                {
                  id: 'SENSOR-INSTALLED-1',
                  sensorId: 'rain_gauge',
                  kind: 'field_sensor',
                  fieldId: 'F-001',
                },
              ],
            },
          },
        },
      }),
    );
    const sensor = options['sensorId'] ?? [];
    expect(sensor.map((entry) => entry.value)).toEqual([
      'rain_gauge',
      'SENSOR-INSTALLED-1',
    ]);
    expect(sensor[0]?.group).toBe('For purchase');
    expect(sensor[1]?.group).toBe('Installed');
    expect(options['stationId']?.map((entry) => entry.value)).toEqual([
      'SENSOR-INSTALLED-1',
    ]);
  });

  test('offers agritourism offering ids and market channel ids', () => {
    const options = buildEntityOptions(
      context({
        desks: {
          catalogues: {
            agritourismOfferings: [
              {
                id: 'u_pick',
                label: 'U-pick day',
                pricePerHeadCents: 1800,
                labourMinutesPerHead: 6,
                maxHeadsPerDay: 60,
                seasonStartDay: 150,
                seasonEndDay: 280,
                standingDelta: 1,
              },
            ],
            channels: [
              {
                id: 'florist_direct',
                name: 'Direct florist buyer',
                channelType: 'direct',
                cropIds: ['cut_flowers'],
              },
            ],
          },
        },
      }),
    );
    expect(options['offeringId']?.map((entry) => entry.value)).toEqual([
      'u_pick',
    ]);
    expect(options['offering_id']?.map((entry) => entry.value)).toEqual([
      'u_pick',
    ]);
    expect(options['channelId']?.map((entry) => entry.value)).toEqual([
      'florist_direct',
    ]);
    expect(options['channel']?.map((entry) => entry.value)).toEqual([
      'florist_direct',
    ]);
  });

  test('offers buyable parcel catalog rows alongside owned parcels', () => {
    const options = buildEntityOptions(
      context({
        desks: {
          catalogues: {
            parcels: [
              {
                id: 'home_place_40',
                name: 'Home place (start lease)',
                acres: 40,
                soilClass: 'B',
                features: [],
                startingLease: true,
                annualRentCentsPerAcre: 20_000,
                purchasePriceCentsPerAcre: null,
              },
              {
                id: 'river_bottom_80',
                name: 'River bottom',
                acres: 80,
                soilClass: 'A',
                features: ['flood_risk'],
                startingLease: false,
                annualRentCentsPerAcre: 20_000,
                purchasePriceCentsPerAcre: 520_000,
              },
            ],
          },
          sales: {
            assetSales: {
              parcels: [
                {
                  parcelId: 'river_bottom_80',
                  acres: 80,
                  quoteCents: 41_600_000,
                },
              ],
            },
          },
        },
      }),
    );
    const parcels = options['parcelId'] ?? [];
    expect(parcels.map((entry) => entry.value)).toEqual([
      'home_place_40',
      'river_bottom_80',
    ]);
    expect(parcels[0]?.disabled).toBe(true);
    expect(parcels[1]?.group).toBe('Owned');
    expect(options['parcel_id']?.map((entry) => entry.value)).toEqual([
      'home_place_40',
      'river_bottom_80',
    ]);
  });

  test('offers premises ids from herd records', () => {
    const options = buildEntityOptions(context());
    expect(options['premisesId']?.map((entry) => entry.value)).toEqual([
      'PREM-H-001',
    ]);
    expect(options['premises_id']?.map((entry) => entry.value)).toEqual([
      'PREM-H-001',
    ]);
  });

  test('disables energy-site fields with the engine refusal code', () => {
    const options = buildEntityOptions(
      context({
        fields: [
          { fieldId: 'F-001', acres: 40 },
          { fieldId: 'F-ENERGY', acres: 60 },
        ],
        desks: {
          ecology: {
            diversified: { energySiteFieldIds: ['F-ENERGY'] },
          },
        },
      }),
    );
    const fields = options['fieldId'] ?? [];
    expect(fields[0]?.disabled).toBeUndefined();
    expect(fields[1]?.disabled).toBe(true);
    expect(fields[1]?.detail).toContain('FIELD_IS_ENERGY_SITE');
  });

  test('disables an expired marketing signal option', () => {
    const options = buildEntityOptions(
      context({
        session: { day: 20 },
        desks: {
          sales: {
            marketing: {
              adviceSignal: {
                signalRef: 'SIG-OLD',
                topic: 'price',
                kind: 'forecast',
                observedDay: 5,
                expiresDay: 10,
                accuracy: 0.6,
                bias: 0.1,
                conflictOfInterest: false,
              },
            },
          },
        },
      }),
    );
    const signal = options['signalRef']?.[0];
    expect(signal?.value).toBe('SIG-OLD');
    expect(signal?.disabled).toBe(true);
    expect(signal?.detail).toContain('stale reference will be refused');
  });
});
