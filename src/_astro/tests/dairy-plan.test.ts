import { describe, expect, test } from 'bun:test';
import {
  dairyHerdRows,
  dumpThresholdText,
  lactationCalendar,
  lactationPhaseLabel,
  milkSaleGate,
  milkSummary,
  sccBand,
  sccBandLabel,
  tankBand,
  tankBandLabel,
  tankMarkText,
  withdrawalActive,
} from '../src/game/dairy-plan.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#dairy-plan]]
describe('tank band', () => {
  test('maps the display bands at their boundaries', () => {
    expect(tankBand(undefined)).toBe('no-reading');
    expect(tankBand(Number.NaN)).toBe('no-reading');
    expect(tankBand(0)).toBe('cool');
    expect(tankBand(4.5)).toBe('cool');
    expect(tankBand(4.6)).toBe('warm');
    expect(tankBand(10)).toBe('warm');
    expect(tankBand(10.1)).toBe('critical');
    expect(tankBand(22)).toBe('critical');
  });

  test('labels never rely on color alone', () => {
    expect(tankBandLabel('no-reading')).toBe('No reading');
    expect(tankBandLabel('cool')).toBe('Cool');
    expect(tankBandLabel('warm')).toBe('Warm');
    expect(tankBandLabel('critical')).toBe('Critical');
  });
});

describe('engine tank marks', () => {
  test('reads the target, safe max and full dump from the observation', () => {
    const [row] = dairyHerdRows([
      {
        id: 'H-1',
        speciesId: 'dairy_cow',
        tankTempC: 5,
        tankTargetC: 3,
        tankSafeMaxC: 4,
        tankFullDumpC: 9,
      },
    ]);
    expect(row?.tankTargetC).toBe(3);
    expect(row?.tankSafeMaxC).toBe(4);
    expect(row?.tankFullDumpC).toBe(9);
    expect(tankMarkText(row!)).toBe(
      'Engine tank marks: target 3 °C · safe max 4 °C · full dump 9 °C.',
    );
    expect(dumpThresholdText(row!)).toBe(
      'Dump starts above 4 °C; full dump at 9 °C.',
    );
  });

  test('unpublished marks stay undefined and produce no text', () => {
    const [row] = dairyHerdRows([{ id: 'H-2', speciesId: 'dairy_cow' }]);
    expect(row?.tankTargetC).toBeUndefined();
    expect(row?.tankSafeMaxC).toBeUndefined();
    expect(row?.tankFullDumpC).toBeUndefined();
    expect(tankMarkText(row!)).toBeUndefined();
    expect(dumpThresholdText(row!)).toBeUndefined();
  });

  test('a partial mark line names only what the engine published', () => {
    const [row] = dairyHerdRows([
      { id: 'H-3', speciesId: 'dairy_cow', tankSafeMaxC: 4 },
    ]);
    expect(tankMarkText(row!)).toBe('Engine tank marks: safe max 4 °C.');
    expect(dumpThresholdText(row!)).toBe('Dump starts above 4 °C.');
  });
});

describe('dairy herd rows', () => {
  test('reads a full dairy herd observation', () => {
    const rows = dairyHerdRows([
      {
        id: 'H-1',
        speciesId: 'dairy_cow',
        head: 40,
        tankTempC: 3.5,
        dumpShare: 0,
        coolerWorking: true,
        calvingDue: { dueDay: 250, dueYearIndex: 1 },
        lactationDay: 90,
        productUnits: 120,
        withdrawal: {
          ticksRemaining: 8,
          daysRemaining: 2,
          blocked: true,
          product: 'milk',
        },
        healthPct: 84,
      },
    ]);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toEqual({
      id: 'H-1',
      species: 'dairy_cow',
      head: 40,
      tankTempC: 3.5,
      tankBand: 'cool',
      dumpShare: 0,
      coolerWorking: true,
      calvingDueDay: 250,
      calvingDueYearIndex: 1,
      lactationDay: 90,
      productUnits: 120,
      withdrawal: {
        ticksRemaining: 8,
        daysRemaining: 2,
        blocked: true,
        product: 'milk',
      },
      healthPct: 84,
    });
  });

  test('missing values stay undefined, never zero', () => {
    const rows = dairyHerdRows([{ id: 'H-2', speciesId: 'dairy_cow' }]);
    expect(rows).toHaveLength(1);
    const row = rows[0];
    expect(row?.tankTempC).toBeUndefined();
    expect(row?.tankBand).toBe('no-reading');
    expect(row?.dumpShare).toBeUndefined();
    expect(row?.coolerWorking).toBeUndefined();
    expect(row?.calvingDueDay).toBeUndefined();
    expect(row?.lactationDay).toBeUndefined();
    expect(row?.productUnits).toBeUndefined();
    expect(row?.withdrawal).toBeUndefined();
    expect(row?.healthPct).toBeUndefined();
    expect(row?.head).toBeUndefined();
  });

  test('keeps dairy-capable herds and drops the rest', () => {
    const rows = dairyHerdRows([
      { id: 'H-COW', species: 'cow', head: 10 },
      { id: 'H-TANK', tankTempC: 5 },
      { id: 'H-UDDER', udderHealth: 'ok' },
      { id: 'H-EGGS', speciesId: 'layer', productUnits: 30 },
      { id: 'H-BEEF', speciesId: 'beef_cow_calf' },
      { id: 'H-SHEEP', speciesId: 'sheep', head: 80 },
      { speciesId: 'dairy_cow' },
    ]);
    expect(rows.map((row) => row.id)).toEqual(['H-COW', 'H-TANK', 'H-UDDER']);
  });

  test('reads numeric strings and ignores non-finite values', () => {
    const rows = dairyHerdRows([
      {
        id: 'H-3',
        speciesId: 'dairy_cow',
        tankTempC: '7.5',
        dumpShare: Number.POSITIVE_INFINITY,
        coolerWorking: 'yes',
      },
    ]);
    expect(rows[0]?.tankTempC).toBe(7.5);
    expect(rows[0]?.tankBand).toBe('warm');
    expect(rows[0]?.dumpShare).toBeUndefined();
    expect(rows[0]?.coolerWorking).toBeUndefined();
  });

  test('ignores non-object entries', () => {
    expect(dairyHerdRows([null, 'herd', 3, undefined])).toEqual([]);
  });
});

describe('withdrawal', () => {
  test('is active for a block or a positive clock', () => {
    expect(withdrawalActive(undefined)).toBe(false);
    expect(withdrawalActive({ blocked: false })).toBe(false);
    expect(withdrawalActive({ blocked: true })).toBe(true);
    expect(withdrawalActive({ daysRemaining: 2 })).toBe(true);
    expect(withdrawalActive({ daysRemaining: 0 })).toBe(false);
    expect(withdrawalActive({ ticksRemaining: 4 })).toBe(true);
    expect(withdrawalActive({ ticksRemaining: 0, daysRemaining: 0 })).toBe(
      false,
    );
  });
});

describe('milk summary', () => {
  const rows = dairyHerdRows([
    {
      id: 'H-1',
      speciesId: 'dairy_cow',
      productUnits: 100,
      dumpShare: 0.04,
      coolerWorking: false,
      withdrawal: { daysRemaining: 3, blocked: true },
    },
    {
      id: 'H-2',
      speciesId: 'dairy_cow',
      productUnits: 50,
      dumpShare: 0,
      coolerWorking: true,
    },
    {
      id: 'H-3',
      speciesId: 'dairy_cow',
      dumpShare: 0.5,
      withdrawal: { blocked: false },
    },
  ]);

  test('totals units and names the herds in each bucket', () => {
    expect(milkSummary(rows)).toEqual({
      herdCount: 3,
      totalProductUnits: 150,
      productUnitsHerdIds: ['H-1', 'H-2'],
      dumpingHerdIds: ['H-1', 'H-3'],
      coolerDownHerdIds: ['H-1'],
      withdrawalHerdIds: ['H-1'],
    });
  });

  test('reports no total when no herd reports units', () => {
    const summary = milkSummary(
      dairyHerdRows([{ id: 'H-4', speciesId: 'cow' }]),
    );
    expect(summary.totalProductUnits).toBeUndefined();
    expect(summary.productUnitsHerdIds).toEqual([]);
    expect(summary.dumpingHerdIds).toEqual([]);
    expect(summary.coolerDownHerdIds).toEqual([]);
    expect(summary.withdrawalHerdIds).toEqual([]);
  });

  test('an empty herd list gives an empty summary', () => {
    expect(milkSummary([])).toEqual({
      herdCount: 0,
      productUnitsHerdIds: [],
      dumpingHerdIds: [],
      coolerDownHerdIds: [],
      withdrawalHerdIds: [],
    });
  });
});

describe('parlour crew join', () => {
  test('reads SCC, mastitis cases, qualified crew and the next step by herd id', () => {
    const rows = dairyHerdRows(
      [{ id: 'H-1', speciesId: 'dairy_cow' }],
      [
        {
          herdId: 'H-1',
          scc: 240_000,
          mastitisCases: 3,
          qualifiedCrew: 2,
          enablingTool: 'sell_direct',
        },
      ],
    );
    expect(rows[0]?.scc).toBe(240_000);
    expect(rows[0]?.mastitisCases).toBe(3);
    expect(rows[0]?.qualifiedCrew).toBe(2);
    expect(rows[0]?.nextStep).toBe('sell_direct');
  });

  test('an unmeasured SCC stays null, never zero', () => {
    const rows = dairyHerdRows(
      [{ id: 'H-1', speciesId: 'dairy_cow' }],
      [{ herdId: 'H-1', scc: null }],
    );
    expect(rows[0]?.scc).toBeNull();
  });

  test('a herd without a parlour row stays undefined', () => {
    const rows = dairyHerdRows([{ id: 'H-2', speciesId: 'dairy_cow' }], []);
    expect(rows[0]?.scc).toBeUndefined();
    expect(rows[0]?.nextStep).toBeUndefined();
  });
});

describe('milk components and hold', () => {
  test('reads fat, protein and the test day from the herd observation', () => {
    const [row] = dairyHerdRows([
      {
        id: 'H-1',
        speciesId: 'dairy_cow',
        milk: {
          fatPct: 3.9,
          proteinPct: 3.2,
          testedDay: 120,
          testedYearIndex: 1,
        },
      },
    ]);
    expect(row?.milk).toEqual({
      fatPct: 3.9,
      proteinPct: 3.2,
      testedYearIndex: 1,
      testedDay: 120,
    });
  });

  test('an untested herd has no milk readout, never zeroes', () => {
    const [row] = dairyHerdRows([{ id: 'H-2', speciesId: 'dairy_cow' }]);
    expect(row?.milk).toBeUndefined();
  });

  test('a clear hold is present and inactive, an absent hold is undefined', () => {
    const [clear] = dairyHerdRows([
      {
        id: 'H-3',
        speciesId: 'dairy_cow',
        milkHold: {
          active: false,
          untilTick: null,
          remainingTicks: 0,
          daysRemaining: 0,
        },
      },
    ]);
    expect(clear?.milkHold).toEqual({
      active: false,
      untilTick: null,
      remainingTicks: 0,
      daysRemaining: 0,
    });
    const [absent] = dairyHerdRows([{ id: 'H-4', speciesId: 'dairy_cow' }]);
    expect(absent?.milkHold).toBeUndefined();
  });

  test('an active hold blocks the milk sale gate with its days left', () => {
    const [row] = dairyHerdRows([
      {
        id: 'H-5',
        speciesId: 'dairy_cow',
        milkHold: {
          active: true,
          untilTick: 480,
          remainingTicks: 96,
          daysRemaining: 4,
        },
      },
    ]);
    const hold = milkSaleGate(row!).blocks.find(
      (block) => block.id === 'milk-hold',
    );
    expect(hold?.status).toBe('blocked');
    expect(hold?.detail).toContain('4 day(s) left');
    expect(hold?.daysRemaining).toBe(4);
  });
});

describe('milk sale gate', () => {
  test('lists every check in engine order and never passes an unpublished one', () => {
    const [row] = dairyHerdRows([
      { id: 'H-1', speciesId: 'dairy_cow', tankTempC: 3.5, coolerWorking: true },
    ]);
    const gate = milkSaleGate(row!);
    expect(gate.blocks.map((block) => block.id)).toEqual([
      'standstill',
      'quarantine',
      'withdrawal',
      'milk-hold',
      'cold-chain',
      'scc',
      'dump-share',
      'buyer-test',
    ]);
    expect(gate.blocked).toBe(false);
    const hold = gate.blocks.find((block) => block.id === 'milk-hold');
    expect(hold?.status).toBe('not-published');
    expect(hold?.detail).toContain('MILK_HOLD');
  });

  test('a standstill and quarantine block with a remedy', () => {
    const [row] = dairyHerdRows([
      {
        id: 'H-1',
        speciesId: 'dairy_cow',
        standstill: { daysRemaining: 3, quarantined: true },
      },
    ]);
    const gate = milkSaleGate(row!);
    expect(gate.blocked).toBe(true);
    expect(gate.blocks[0]?.status).toBe('blocked');
    expect(gate.blocks[0]?.remedy).toContain('standstill_status');
    expect(gate.blocks[1]?.status).toBe('blocked');
  });

  test('a withdrawal and a down cooler block, a warm tank only warns', () => {
    const [down] = dairyHerdRows([
      {
        id: 'H-1',
        speciesId: 'dairy_cow',
        coolerWorking: false,
        withdrawal: { daysRemaining: 2, product: 'milk' },
      },
    ]);
    const blocked = milkSaleGate(down!);
    expect(
      blocked.blocks.find((block) => block.id === 'withdrawal')?.status,
    ).toBe('blocked');
    expect(
      blocked.blocks.find((block) => block.id === 'cold-chain')?.status,
    ).toBe('blocked');
    const [warm] = dairyHerdRows([
      { id: 'H-2', speciesId: 'dairy_cow', tankTempC: 8, coolerWorking: true },
    ]);
    const warned = milkSaleGate(warm!);
    expect(warned.blocked).toBe(false);
    expect(
      warned.blocks.find((block) => block.id === 'cold-chain')?.status,
    ).toBe('warn');
  });

  test('a herd with no tank reading says the cold chain is not published', () => {
    const [row] = dairyHerdRows([{ id: 'H-3', speciesId: 'dairy_cow' }]);
    const gate = milkSaleGate(row!);
    expect(
      gate.blocks.find((block) => block.id === 'cold-chain')?.status,
    ).toBe('not-published');
  });

  test('an SCC reading and a dump share each surface in the gate', () => {
    const [clean] = dairyHerdRows(
      [{ id: 'H-4', speciesId: 'dairy_cow', dumpShare: 0 }],
      [{ herdId: 'H-4', scc: 120 }],
    );
    const cleanGate = milkSaleGate(clean!);
    expect(cleanGate.blocks.find((block) => block.id === 'scc')?.status).toBe(
      'open',
    );
    expect(
      cleanGate.blocks.find((block) => block.id === 'dump-share')?.status,
    ).toBe('open');

    const [rejected] = dairyHerdRows(
      [{ id: 'H-5', speciesId: 'dairy_cow', dumpShare: 1 }],
      [{ herdId: 'H-5', scc: 800 }],
    );
    const rejectedGate = milkSaleGate(rejected!);
    expect(rejectedGate.blocked).toBe(true);
    expect(
      rejectedGate.blocks.find((block) => block.id === 'scc')?.status,
    ).toBe('blocked');
    expect(
      rejectedGate.blocks.find((block) => block.id === 'dump-share')?.status,
    ).toBe('blocked');
  });
});

describe('milk hold honesty', () => {
  test('an active hold without published days keeps the gap, never zero', () => {
    const [row] = dairyHerdRows([
      {
        id: 'H-6',
        speciesId: 'dairy_cow',
        milkHold: { active: true, untilTick: 480 },
      },
    ]);
    expect(row?.milkHold?.daysRemaining).toBeUndefined();
    const hold = milkSaleGate(row!).blocks.find(
      (block) => block.id === 'milk-hold',
    );
    expect(hold?.status).toBe('blocked');
    expect(hold?.detail).toContain('not published');
    expect(hold?.daysRemaining).toBeUndefined();
  });
});

describe('SCC bands', () => {
  test('mirrors the engine thresholds and never bands a missing count', () => {
    expect(sccBand(undefined)).toBeUndefined();
    expect(sccBand(null)).toBeUndefined();
    expect(sccBand(150)).toBe('clean');
    expect(sccBand(200)).toBe('clean');
    expect(sccBand(201)).toBe('elevated');
    expect(sccBand(250)).toBe('mastitis');
    expect(sccBand(749)).toBe('mastitis');
    expect(sccBand(750)).toBe('reject');
    expect(sccBandLabel('elevated')).toBe('Elevated');
    expect(sccBandLabel('reject')).toBe('Reject range');
  });
});

describe('lactation calendar', () => {
  test('places a herd in the 305-day cycle with dry-off at 245', () => {
    expect(lactationCalendar(undefined)).toBeUndefined();
    expect(lactationCalendar(90)).toEqual({
      day: 90,
      phase: 'fresh',
      daysToDryOff: 155,
      progressPct: 30,
    });
    expect(lactationCalendar(245)).toEqual({
      day: 245,
      phase: 'dry',
      progressPct: 80,
    });
    expect(lactationCalendar(245)?.daysToDryOff).toBeUndefined();
    expect(lactationPhaseLabel('mid')).toBe('Mid-lactation');
    expect(lactationPhaseLabel('dry')).toBe('Dry period');
  });
});
