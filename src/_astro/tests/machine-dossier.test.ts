import { describe, expect, test } from 'bun:test';
import type { EntityRecordView } from '../src/api/types.ts';
import {
  auctionImpact,
  bookingBoard,
  calibrationBoard,
  capacityDays,
  fieldConditions,
  headerLoss,
  machineDossier,
  partsTable,
  powerCheck,
  quoteComparison,
  repairQuote,
  resumePlan,
  rollingWindow,
  serviceMarker,
  shopCompare,
} from '../src/game/machine-dossier.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#machine-dossier]]
function record(
  kind: string,
  id: string,
  overrides: Partial<EntityRecordView> = {},
): EntityRecordView {
  return { kind, id, ...overrides };
}

describe('machine dossier', () => {
  test('maps present machine fields into a dossier', () => {
    const dossier = machineDossier(
      {
        machineId: 'M-1',
        condition: 64,
        engineHours: 120.5,
        serviceDueDay: 180,
        serviceDaysLeft: 6,
        leaseExpiryDay: 210,
        fuelTankL: 40,
        fuelCapacityL: 160,
        outOfService: true,
        repairTimeDays: 2,
        resaleValueCents: 850000,
        bookValueCents: 910000,
      },
      [],
    );
    expect(dossier).toEqual({
      condition: 64,
      hours: 120.5,
      serviceDueDay: 180,
      serviceDaysLeft: 6,
      leaseExpiryDay: 210,
      fuelPct: 25,
      fuelL: 40,
      fuelCapacityL: 160,
      outOfService: true,
      repairTimeDays: 2,
      resaleCents: 850000,
      bookCents: 910000,
    });
  });

  test('reads nested record fields and linked service records', () => {
    const dossier = machineDossier(
      record('machine', 'M-1', { fields: { condition: 51 } }),
      [
        record('serviceRecord', 'S-1', {
          links: ['M-1'],
          fields: { serviceDueDay: 190, serviceDaysLeft: 10 },
        }),
        record('serviceRecord', 'S-2', {
          links: ['M-9'],
          fields: { serviceDueDay: 5 },
        }),
      ],
    );
    expect(dossier.condition).toBe(51);
    expect(dossier.serviceDueDay).toBe(190);
    expect(dossier.serviceDaysLeft).toBe(10);
  });

  test('omits absent values instead of inventing them', () => {
    expect(machineDossier({ machineId: 'M-2', condition: 0 }, [])).toEqual({
      condition: 0,
    });
  });
});

describe('repair quote', () => {
  test('aggregates parts, labour, totals and downtime from linked quotes', () => {
    const records = [
      record('repairQuote', 'Q-1', {
        links: ['M-1'],
        fields: {
          partsCents: 12000,
          labourCents: 8000,
          totalCents: 20000,
          days: 2,
        },
      }),
      record('repairQuote', 'Q-2', {
        links: ['M-1'],
        fields: { partsCents: 5000, labourCents: 3000, days: 5 },
      }),
      record('repairQuote', 'Q-3', {
        links: ['M-2'],
        fields: { totalCents: 99000, days: 9 },
      }),
      record('workOrder', 'W-1', {
        links: ['M-1'],
        fields: { totalCents: 777 },
      }),
    ];
    expect(repairQuote(records, 'M-1')).toEqual({
      partsCents: 17000,
      labourCents: 11000,
      totalCents: 28000,
      days: 5,
    });
  });

  test('is empty without linked quotes', () => {
    expect(repairQuote([], 'M-1')).toEqual({});
  });
});

describe('parts table', () => {
  test('keeps parts and attachments linked to the machine', () => {
    const rows = partsTable(
      [
        record('part', 'P-1', {
          label: 'Oil filter',
          links: ['M-1'],
          fields: { condition: 80, valueCents: 4500 },
        }),
        record('attachment', 'A-1', {
          links: ['M-1'],
          fields: { condition: 55 },
        }),
        record('part', 'P-2', { links: ['M-2'], fields: { valueCents: 100 } }),
        record('implement', 'I-1', {
          fields: { machineId: 'M-1', valueCents: 250000 },
        }),
        record('workOrder', 'W-1', {
          links: ['M-1'],
          fields: { valueCents: 900 },
        }),
      ],
      'M-1',
    );
    expect(rows).toEqual([
      { id: 'A-1', kind: 'attachment', condition: 55 },
      { id: 'I-1', kind: 'implement', valueCents: 250000 },
      {
        id: 'P-1',
        kind: 'part',
        label: 'Oil filter',
        condition: 80,
        valueCents: 4500,
      },
    ]);
  });

  test('is empty when nothing is linked', () => {
    expect(partsTable([], 'M-1')).toEqual([]);
  });
});

describe('booking board', () => {
  test('lists machine work orders with days left', () => {
    const board = bookingBoard(
      [
        record('workOrder', 'W-2', {
          links: ['M-1'],
          fields: { fieldId: 'F-2', status: 'scheduled', dueDay: 110 },
        }),
        record('workOrder', 'W-1', {
          links: ['M-1'],
          fields: {
            fieldId: 'F-1',
            status: 'in_progress',
            dueDay: 105,
            daysUntil: 2,
          },
        }),
        record('workOrder', 'W-4', {
          fields: { machineId: 'M-1', status: 'open', dueDay: 108 },
        }),
        record('workOrder', 'W-3', {
          links: ['M-2'],
          fields: { dueDay: 100 },
        }),
      ],
      'M-1',
      103,
    );
    expect(board).toEqual([
      {
        id: 'W-1',
        fieldId: 'F-1',
        status: 'in_progress',
        dueDay: 105,
        daysLeft: 2,
      },
      { id: 'W-4', status: 'open', dueDay: 108, daysLeft: 5 },
      {
        id: 'W-2',
        fieldId: 'F-2',
        status: 'scheduled',
        dueDay: 110,
        daysLeft: 7,
      },
    ]);
  });
});

describe('quote comparison', () => {
  test('sorts quotes cheapest first', () => {
    const rows = quoteComparison(
      [
        record('repairQuote', 'Q-1', {
          links: ['M-1'],
          fields: { vendor: 'Dealer A', totalCents: 30000, days: 2 },
        }),
        record('repairQuote', 'Q-2', {
          links: ['M-1'],
          fields: { vendor: 'Dealer B', totalCents: 22000, days: 5 },
        }),
        record('repairQuote', 'Q-3', {
          links: ['M-1'],
          fields: { vendor: 'Dealer C', totalCents: 22000, days: 3 },
        }),
        record('repairQuote', 'Q-4', {
          links: ['M-1'],
          fields: { vendor: 'No price', days: 4 },
        }),
        record('repairQuote', 'Q-5', {
          links: ['M-2'],
          fields: { vendor: 'Other', totalCents: 1000 },
        }),
      ],
      'M-1',
    );
    expect(rows).toEqual([
      { vendor: 'Dealer C', totalCents: 22000, days: 3 },
      { vendor: 'Dealer B', totalCents: 22000, days: 5 },
      { vendor: 'Dealer A', totalCents: 30000, days: 2 },
    ]);
  });
});

describe('capacity days', () => {
  const bookings = [
    { id: 'B-1', status: 'scheduled', dueDay: 100, daysLeft: 0 },
    { id: 'B-2', status: 'overdue', dueDay: 98, daysLeft: -2 },
    { id: 'B-3', status: 'in_progress', dueDay: 103, daysLeft: 3 },
  ];

  test('marks due and late bookings on the calendar', () => {
    const days = capacityDays(bookings, 100, 5);
    expect(days).toHaveLength(5);
    expect(days[0]).toEqual({
      day: 100,
      label: 'today',
      marker: '2 jobs',
      tone: 'danger',
    });
    expect(days[1]).toEqual({ day: 101, label: '+1' });
    expect(days[3]).toEqual({
      day: 103,
      label: '+3',
      marker: 'in_progress',
      tone: 'info',
    });
  });

  test('returns unmarked days for an empty board', () => {
    expect(capacityDays([], 10, 3)).toEqual([
      { day: 10, label: 'today' },
      { day: 11, label: '+1' },
      { day: 12, label: '+2' },
    ]);
  });
});

describe('power check', () => {
  test('needs both engine and implement power values', () => {
    expect(powerCheck({ engineKw: 90 }, { requiredKw: 60 })).toEqual({
      engineKw: 90,
      requiredKw: 60,
      ok: true,
    });
    expect(powerCheck({ engineKw: 40 }, { requiredKw: 60 })).toEqual({
      engineKw: 40,
      requiredKw: 60,
      ok: false,
    });
    const partial = powerCheck({ engineKw: 90 });
    expect(partial).toEqual({ engineKw: 90, note: expect.any(String) });
    expect(partial.ok).toBeUndefined();
    expect(powerCheck({}, {})).toEqual({ note: expect.any(String) });
  });
});

describe('header loss', () => {
  test('lists only header, loss and setting fields that are present', () => {
    expect(
      headerLoss({
        machineId: 'M-1',
        headerWidthFt: 30,
        lossPct: 1.5,
        concaveMm: 6,
      }),
    ).toEqual([
      { label: 'Header width', value: '30 ft' },
      { label: 'Header loss', value: '1.5%' },
      { label: 'Concave', value: '6 mm' },
    ]);
    expect(headerLoss({ machineId: 'M-1', condition: 80 })).toEqual([]);
  });
});

describe('field conditions', () => {
  test('warns only from values the field and weather publish', () => {
    expect(fieldConditions({ id: 'F-1' }, {})).toEqual([]);
    const warnings = fieldConditions(
      {
        id: 'F-1',
        soilWaterMm: 120,
        fieldCapacityMm: 100,
        emergedPlantsPerAcre: 22000,
        targetPlantsPerAcre: 30000,
        compaction: 0.6,
        soilTemperatureC: -2,
      },
      { windMs: 9 },
    );
    expect(warnings.map((warning) => warning.topic)).toEqual([
      'moisture',
      'stand',
      'compaction',
      'frost',
      'wind',
    ]);
    expect(fieldConditions({ id: 'F-2', compaction: 0 }, {})).toEqual([]);
  });

  test('names the wet/frozen ground wear and fuel multiplier', () => {
    const warnings = fieldConditions(
      { id: 'F-3', workWearMultiplier: 2.5, terrainFuelUpliftPct: 15 },
      {},
    );
    expect(warnings).toEqual([
      {
        topic: 'wear',
        message: 'Wet or frozen ground wears machines 2.5× faster and burns 15% more fuel.',
      },
    ]);
    expect(
      fieldConditions({ id: 'F-4', workWearMultiplier: 1 }, {}),
    ).toEqual([]);
  });
});

describe('rolling window', () => {
  test('reports days left from the available day', () => {
    expect(rollingWindow({ availableDay: 130 }, 120)).toEqual({
      availableDay: 130,
      daysLeft: 10,
    });
    expect(
      rollingWindow({ availableDay: 130, orderedDay: 110, onOrder: true }, 120),
    ).toEqual({
      availableDay: 130,
      daysLeft: 10,
      ordered: true,
      onOrder: true,
    });
    expect(rollingWindow({}, 120)).toEqual({});
  });
});

describe('service marker', () => {
  test('gates the estimate on hours plus an interval or next service', () => {
    expect(serviceMarker({ engineHours: 140 })).toEqual({ hours: 140 });
    expect(
      serviceMarker({
        engineHours: 140,
        serviceIntervalHours: 100,
        lastServiceEngineHours: 100,
      }),
    ).toEqual({ hours: 140, nextServiceHours: 200, servicePct: 40 });
    expect(serviceMarker({ engineHours: 50, nextServiceHours: 200 })).toEqual({
      hours: 50,
      nextServiceHours: 200,
      servicePct: 25,
    });
    expect(serviceMarker({ condition: 80 })).toEqual({});
  });
});

describe('resume plan', () => {
  const orders = [
    {
      id: 'W-2',
      machine_id: 'M-1',
      operation: 'plant',
      status: 'queued',
      priority: 2,
    },
    {
      id: 'W-1',
      machineId: 'M-1',
      operation: 'spray',
      status: 'paused_operator',
      fieldId: 'F-1',
    },
    {
      id: 'W-4',
      machineId: 'M-2',
      operation: 'till',
      status: 'queued',
      priority: 1,
    },
    {
      id: 'W-5',
      machineId: 'M-1',
      operation: 'till',
      status: 'queued',
      priority: 1,
    },
    {
      id: 'W-3',
      machineId: 'M-1',
      operation: 'harvest',
      status: 'proposed',
    },
    {
      id: 'W-6',
      machineId: 'M-1',
      operation: 'spray',
      status: 'complete',
    },
  ];

  test('lists machine orders with the next step for each status', () => {
    expect(resumePlan(orders, 'M-1')).toEqual([
      {
        orderId: 'W-1',
        operation: 'spray',
        status: 'paused_operator',
        fieldId: 'F-1',
        nextStep: 'resumes automatically after repair',
      },
      {
        orderId: 'W-2',
        operation: 'plant',
        status: 'queued',
        nextStep: 'queued behind 2 orders',
      },
      {
        orderId: 'W-5',
        operation: 'till',
        status: 'queued',
        nextStep: 'queued behind 1 order',
      },
      {
        orderId: 'W-3',
        operation: 'harvest',
        status: 'proposed',
        nextStep: 'proposed - activate it with a machine and operator',
      },
      {
        orderId: 'W-6',
        operation: 'spray',
        status: 'complete',
        nextStep: 'complete - nothing to resume',
      },
    ]);
  });

  test('reads nested record fields', () => {
    expect(
      resumePlan(
        [
          {
            kind: 'workOrder',
            id: 'W-9',
            fields: {
              machineId: 'M-1',
              operation: 'fertilize',
              status: 'paused_weather',
            },
          },
        ],
        'M-1',
      ),
    ).toEqual([
      {
        orderId: 'W-9',
        operation: 'fertilize',
        status: 'paused_weather',
        nextStep: 'paused by weather - resume when conditions clear',
      },
    ]);
  });

  test('explains a dry-tank pause as refuel, not repair', () => {
    expect(
      resumePlan(
        [
          {
            id: 'W-7',
            machineId: 'M-1',
            operation: 'harvest',
            status: 'paused_operator',
            pausedReason: 'machine refuel - tank dry',
          },
        ],
        'M-1',
      ),
    ).toEqual([
      {
        orderId: 'W-7',
        operation: 'harvest',
        status: 'paused_operator',
        nextStep: 'paused at the fuel reserve - refuel, then resume',
      },
    ]);
  });

  test('is empty for no orders, another machine or malformed rows', () => {
    expect(resumePlan([], 'M-1')).toEqual([]);
    expect(resumePlan(orders, 'M-9')).toEqual([]);
    expect(
      resumePlan([null, 7, 'order', {}, { machineId: 'M-1' }], 'M-1'),
    ).toEqual([]);
  });
});

describe('auction impact', () => {
  test('counts dependent orders, fields and other capable machines', () => {
    const impact = auctionImpact(
      { machineId: 'M-1', capabilities: ['spray', 'harvest'] },
      [
        {
          id: 'W-1',
          machineId: 'M-1',
          operation: 'spray',
          status: 'paused_operator',
          fieldId: 'F-2',
        },
        {
          id: 'W-2',
          machineId: 'M-1',
          operation: 'harvest',
          status: 'queued',
          fieldId: 'F-1',
        },
        {
          id: 'W-3',
          machineId: 'M-1',
          operation: 'till',
          status: 'complete',
          fieldId: 'F-9',
        },
        { id: 'W-4', machineId: 'M-2', operation: 'spray', status: 'active' },
      ],
      [
        { machineId: 'M-1', capabilities: ['spray'] },
        { machineId: 'M-2', capabilities: ['spray'] },
        { machineId: 'M-3', capabilities: ['plant'] },
      ],
    );
    expect(impact.dependentOrders).toBe(2);
    expect(impact.dependentFields).toEqual(['F-1', 'F-2']);
    expect(impact.otherMachinesWithSameCapability).toBe(1);
    expect(impact.warning).toContain(
      '2 open work orders depend on this machine',
    );
    expect(impact.warning).toContain('1 other machine shares its capability');
  });

  test('falls back to bound order operations when capability is not reported', () => {
    const impact = auctionImpact(
      { machineId: 'M-1' },
      [
        { id: 'W-1', machineId: 'M-1', operation: 'spray', status: 'active' },
        { id: 'W-2', machineId: 'M-2', operation: 'spray', status: 'active' },
      ],
      [{ machineId: 'M-1' }, { machineId: 'M-2' }, { machineId: 'M-3' }],
    );
    expect(impact.otherMachinesWithSameCapability).toBe(1);
  });

  test('is empty and unwarned without dependents or malformed input', () => {
    expect(auctionImpact({ machineId: 'M-9' }, [], [])).toEqual({
      dependentOrders: 0,
      dependentFields: [],
      otherMachinesWithSameCapability: 0,
    });
    expect(
      auctionImpact(
        null,
        [null, 5, {}, { machineId: 'M-1' }],
        [null, 3, 'machine'],
      ),
    ).toEqual({
      dependentOrders: 0,
      dependentFields: [],
      otherMachinesWithSameCapability: 0,
    });
  });
});

describe('calibration board', () => {
  test('lists each kind with days since the last stamp', () => {
    expect(
      calibrationBoard(
        {
          machineId: 'M-1',
          calibration: [
            { kind: 'sprayer', lastCalibratedDayOrdinal: 12 },
            { kind: 'planter', lastCalibratedDayOrdinal: 40 },
          ],
        },
        50,
      ),
    ).toEqual([
      { kind: 'planter', lastDayOrdinal: 40, daysSince: 10 },
      { kind: 'sprayer', lastDayOrdinal: 12, daysSince: 38 },
    ]);
  });

  test('accepts the engine kind-to-day record and keeps the latest stamp', () => {
    expect(
      calibrationBoard(
        { machineId: 'M-1', calibrationDays: { combine: 30 } },
        45,
      ),
    ).toEqual([{ kind: 'combine', lastDayOrdinal: 30, daysSince: 15 }]);
    expect(
      calibrationBoard(
        {
          calibration: [
            { kind: 'planter', lastCalibratedDayOrdinal: 5 },
            { kind: 'planter', lastCalibratedDayOrdinal: 9 },
          ],
        },
        10,
      ),
    ).toEqual([{ kind: 'planter', lastDayOrdinal: 9, daysSince: 1 }]);
  });

  test('omits days since without a current day and is empty without entries', () => {
    expect(
      calibrationBoard({
        calibration: [{ kind: 'planter', lastCalibratedDayOrdinal: 10 }],
      }),
    ).toEqual([{ kind: 'planter', lastDayOrdinal: 10 }]);
    expect(calibrationBoard({ machineId: 'M-1' }, 5)).toEqual([]);
    expect(calibrationBoard(null, 5)).toEqual([]);
  });

  test('keeps kinds with missing days honest and skips malformed entries', () => {
    expect(
      calibrationBoard(
        {
          calibration: [
            null,
            4,
            { kind: 'planter' },
            { kind: '', lastDayOrdinal: 3 },
            { kind: 'combine', lastCalibratedDayOrdinal: 'soon' },
          ],
        },
        10,
      ),
    ).toEqual([{ kind: 'combine' }, { kind: 'planter' }]);
  });

  test('resolves due day, tone and consequence from a published interval', () => {
    const sprayer = {
      calibration: [
        {
          kind: 'sprayer',
          lastCalibratedDayOrdinal: 100,
          intervalDays: 180,
        },
      ],
    };
    expect(calibrationBoard(sprayer, 300)).toEqual([
      {
        kind: 'sprayer',
        lastDayOrdinal: 100,
        daysSince: 200,
        intervalDays: 180,
        dueDayOrdinal: 280,
        daysLeft: -20,
        overdue: true,
        tone: 'danger',
        consequence:
          'Chemical is over-applied and the sprayer burns extra fuel.',
      },
    ]);
    expect(calibrationBoard(sprayer, 260)).toEqual([
      {
        kind: 'sprayer',
        lastDayOrdinal: 100,
        daysSince: 160,
        intervalDays: 180,
        dueDayOrdinal: 280,
        daysLeft: 20,
        overdue: false,
        tone: 'warning',
        consequence:
          'Chemical is over-applied and the sprayer burns extra fuel.',
      },
    ]);
    expect(calibrationBoard(sprayer, 200)).toEqual([
      {
        kind: 'sprayer',
        lastDayOrdinal: 100,
        daysSince: 100,
        intervalDays: 180,
        dueDayOrdinal: 280,
        daysLeft: 80,
        overdue: false,
        tone: 'success',
        consequence:
          'Chemical is over-applied and the sprayer burns extra fuel.',
      },
    ]);
  });

  test('keeps the due date honest when no interval is published', () => {
    expect(
      calibrationBoard(
        { calibration: [{ kind: 'unknown_kit', lastCalibratedDayOrdinal: 5 }] },
        50,
      ),
    ).toEqual([{ kind: 'unknown_kit', lastDayOrdinal: 5, daysSince: 45 }]);
  });
});

describe('shop compare', () => {
  test('compares quotes carried on the machine, cheapest first', () => {
    expect(
      shopCompare({
        machineId: 'M-1',
        quotes: [
          { vendor: 'Dealer B', totalCents: 22000, days: 5 },
          { vendor: 'Dealer A', totalCents: 30000, days: 2 },
          { vendor: 'No price', days: 4 },
        ],
      }),
    ).toEqual([
      { vendor: 'Dealer B', totalCents: 22000, days: 5 },
      { vendor: 'Dealer A', totalCents: 30000, days: 2 },
    ]);
  });

  test('prices parts plus labour and reads a direct quote', () => {
    expect(
      shopCompare({
        machineId: 'M-1',
        repairQuotes: [
          {
            vendor: 'Yard',
            partsCents: 1000,
            labourCents: 500,
            downtimeDays: 3,
          },
        ],
      }),
    ).toEqual([{ vendor: 'Yard', totalCents: 1500, days: 3 }]);
    expect(
      shopCompare({
        machineId: 'M-2',
        vendor: 'Mobile shop',
        totalCents: 9000,
        repairTimeDays: 1,
      }),
    ).toEqual([{ vendor: 'Mobile shop', totalCents: 9000, days: 1 }]);
  });

  test('reads nested quote fields', () => {
    expect(
      shopCompare({
        repairQuote: {
          fields: { vendor: 'Nested', totalCents: 1200, days: 2 },
        },
      }),
    ).toEqual([{ vendor: 'Nested', totalCents: 1200, days: 2 }]);
  });

  test('is empty without a quote and never invents one', () => {
    expect(shopCompare({ machineId: 'M-1', condition: 80 })).toEqual([]);
    expect(shopCompare(null)).toEqual([]);
    expect(
      shopCompare({
        quotes: [null, 3, 'quote', { vendor: 'No total' }, { totalCents: 'x' }],
      }),
    ).toEqual([]);
  });
});
