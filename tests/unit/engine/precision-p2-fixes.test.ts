/** P2 precision-agronomy wiring fixes: seams, settlement and dispatch effects. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { describeManagementZoneSeam } from '../../../src/farmbench/engine/crop-zones.ts';
import { adviceQualityMultiplier } from '../../../src/farmbench/engine/info-network.ts';
import {
  LETTER_TEMPLATES,
  type LetterRecord,
  routeLetter,
} from '../../../src/farmbench/engine/letters.ts';
import type { CropStand } from '../../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { scoutingTruth } from '../../../src/farmbench/engine/scouting.ts';
import { planFertigationZoneRates } from '../../../src/farmbench/engine/soil-variable-rate.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  createStripTrialRecord,
  settleStripTrialRecord,
  settleStripTrialsNight,
  stripTrialSettlementDue,
} from '../../../src/farmbench/engine/strip-trials.ts';
import {
  settleVariableIrrigation,
  setVariableIrrigation,
  variableIrrigationFactor,
  withIrrigationSettlement,
} from '../../../src/farmbench/engine/variable-irrigation.ts';
import {
  freshWildlifeObservation,
  wildlifeAlerts,
  wildlifeCropDamageComplaint,
  wildlifeFieldFactor,
} from '../../../src/farmbench/engine/wildlife.ts';
import { fieldWorkToolEntries } from '../../../src/farmbench/tools/registry/field-work.ts';

const catalog = await loadCatalogBundle();
const FIELD = 'F-001';
const SEED = 'precision-p2-fixes';

function base(): FarmState {
  return buildStartingState(catalog);
}

function zones(state: FarmState): FarmState {
  return {
    ...state,
    fields: state.fields.map((field) =>
      field.id === FIELD
        ? {
            ...field,
            managementZones: [
              { id: 'Z1', acres: 60 },
              { id: 'Z2', acres: 40 },
            ],
          }
        : field,
    ),
  };
}

describe('P2 precision agronomy wiring', () => {
  test('management-zone reader sees the standard seam', () => {
    const state = zones(base());
    const described = describeManagementZoneSeam(state, FIELD);
    expect(described.fields[0]?.source).toBe('managementZones');
    expect(described.fields[0]?.zoneCount).toBe(2);
    expect(described.fields[0]?.zones.map((zone) => zone.id)).toEqual([
      'Z1',
      'Z2',
    ]);
  });

  test('VRI settles per zone instead of a clamped mean', () => {
    const zoned = zones(base());
    const set = setVariableIrrigation(zoned, FIELD, [
      { zoneId: 'Z1', factor: 0.5 },
      { zoneId: 'Z2', factor: 1.5 },
    ]);
    expect(set.ok).toBe(true);
    if (!set.ok) throw new TypeError('vri set failed');
    const field = set.state.fields.find((candidate) => candidate.id === FIELD);
    if (field === undefined) throw new TypeError('missing field');
    expect(variableIrrigationFactor(field)).toBe(0.9);
    const settlement = settleVariableIrrigation(field, 100);
    expect(settlement.find((zone) => zone.zoneId === 'Z1')?.effectiveMm).toBe(
      30,
    );
    expect(settlement.find((zone) => zone.zoneId === 'Z2')?.effectiveMm).toBe(
      60,
    );
    const stored = withIrrigationSettlement(field, settlement);
    expect(stored.vriSettlement).toHaveLength(2);
  });

  test('wildlife damage needs controls and alerts skip stale observations', () => {
    const state = base();
    const clock = state.clock;
    const stand = {
      cropId: 'corn',
      plantingYear: clock.yearIndex,
      plantingDay: 1,
      stage: 'V4',
    } as unknown as CropStand;
    const field = {
      ...(state.fields.find((candidate) => candidate.id === FIELD) ??
        state.fields[0]!),
      cropStand: stand,
      wildlife: {
        controls: [],
        observations: [
          {
            id: 'WS-high',
            yearIndex: clock.yearIndex,
            day: clock.day,
            values: { deer: 0.9, goose: 0, crow: 0, vole: 0, rabbit: 0 },
          },
        ],
      },
    };
    const withWildlife: FarmState = {
      ...state,
      fields: state.fields.map((candidate) =>
        candidate.id === field.id ? field : candidate,
      ),
    };
    expect(wildlifeFieldFactor(field, clock, SEED)).toBeLessThan(1);
    expect(freshWildlifeObservation(field, clock)?.id).toBe('WS-high');
    const alerts = wildlifeAlerts(withWildlife);
    expect(
      alerts.some((alert) =>
        alert.message.includes('install_wildlife_control'),
      ),
    ).toBe(true);
    expect(wildlifeCropDamageComplaint(field, clock)?.kind).toBe('crop_damage');
    const stale = {
      ...withWildlife,
      clock: { ...clock, yearIndex: clock.yearIndex + 1 },
    };
    expect(wildlifeAlerts(stale)).toHaveLength(0);
  });

  test('strip trials settle a completed year at the boundary', () => {
    const state = base();
    const field = state.fields[0];
    if (field === undefined) throw new TypeError('no field');
    const trial = createStripTrialRecord({
      id: 'TRIAL-1',
      field,
      cropId: 'corn',
      varietyA: 'a',
      varietyB: 'b',
      clock: state.clock,
      durationYears: 1,
      replicates: 2,
      noiseMultiplier: 1,
    });
    expect(stripTrialSettlementDue(trial, state.clock)).toBe(false);
    const later = { ...state.clock, yearIndex: state.clock.yearIndex + 1 };
    expect(stripTrialSettlementDue(trial, later)).toBe(true);
    const settled = settleStripTrialRecord(trial, later, SEED);
    expect(settled.settledResults).toHaveLength(1);
    expect(settled.settledAnnualMeanDifference).not.toBeNull();
    const withRecord: FarmState = {
      ...state,
      clock: later,
      stripTrials: [
        {
          id: trial.id,
          fieldId: field.id,
          cropId: 'corn',
          treatment: 'b',
          controlTreatment: 'a',
          stripAcres: 1,
          startedYearIndex: trial.startYearIndex,
          startedDay: trial.startDay,
          status: 'running',
        },
      ],
      extendedSystems: {
        ...state.extendedSystems,
        infoNetwork: {
          ...(state.extendedSystems?.infoNetwork ?? { rumours: 0 }),
          stripTrials: [settled],
        },
      },
    };
    const night = settleStripTrialsNight(withRecord, SEED);
    expect(night.stripTrials?.[0]?.status).toBe('complete');
    expect(night.stripTrials?.[0]?.resultYieldPerAcre).not.toBeUndefined();
  });

  test('fertigation zone rates are validated before any commit', () => {
    const zoned = zones(base());
    const field = zoned.fields.find((candidate) => candidate.id === FIELD);
    if (field === undefined) throw new TypeError('missing field');
    const good = planFertigationZoneRates(field, [
      { zoneId: 'Z1', rateKgHa: 40 },
      { zoneId: 'Z2', rateKgHa: 30 },
    ]);
    expect(good.ok).toBe(true);
    if (!good.ok) throw new TypeError('valid rates rejected');
    expect(Object.keys(good.ratesByZone ?? {})).toHaveLength(2);
    expect(good.lines).toHaveLength(2);
    const bad = planFertigationZoneRates(field, [
      { zoneId: 'Z1', rateKgHa: 40 },
      { zoneId: 'missing', rateKgHa: 30 },
    ]);
    expect(bad).toEqual({ ok: false, code: 'VALIDATION_ERROR' });
  });

  test('routing a letter dispatches its required action when a dispatcher is supplied', () => {
    const state = base();
    const template = LETTER_TEMPLATES['union_notice'];
    const letter: LetterRecord = {
      id: 'LETTER-TEST',
      templateId: 'union_notice',
      arrivalYearIndex: state.clock.yearIndex,
      arrivalDay: state.clock.day,
      dueDay: state.clock.day + template.dueDays,
      expiresYearIndex: state.clock.yearIndex,
      expiresDay: state.clock.day + template.dueDays,
      subject: template.subject,
      body: template.body,
      requiredAction: template.requiredAction,
      reliability: template.reliability,
      opened: true,
      flagged: true,
    };
    const withLetter: FarmState = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        letters: { letters: [letter] },
      },
    };
    const seen: { tool: string | null } = { tool: null };
    const routed = routeLetter(
      withLetter,
      letter.id,
      template.requiredAction,
      (request) => {
        seen.tool = request.toolName;
        return withLetter;
      },
    );
    expect(routed.ok).toBe(true);
    expect(seen.tool).toBe(template.requiredAction);
    if (routed.ok) expect(routed.data.letter.dispatched).toBe(true);
  });

  test('moisture scouting honours climate and advice quality folds bias/conflict', () => {
    const state = base();
    const field = state.fields[0];
    if (field === undefined) throw new TypeError('no field');
    const wet = {
      regime: {
        id: 'wet',
        regimeId: 'wet',
        kind: 'wet' as const,
        startedYearIndex: 0,
        startedDay: 1,
        endsYearIndex: 1,
        endsDay: 1,
        severity: 1,
        precipitationMultiplier: 2,
      },
    };
    const dry = {
      regime: {
        ...wet.regime,
        id: 'dry',
        kind: 'drought' as const,
        precipitationMultiplier: 0.1,
      },
    };
    const clock = { ...state.clock, day: 10 };
    const withClimate = scoutingTruth(
      field,
      clock,
      'moisture',
      SEED,
      wet as FarmState['climate'],
    );
    const withoutClimate = scoutingTruth(
      field,
      clock,
      'moisture',
      SEED,
      dry as FarmState['climate'],
    );
    expect(withClimate['precipitationMm7d']).not.toBe(
      withoutClimate['precipitationMm7d'],
    );
    const quality = adviceQualityMultiplier('equipment_dealer');
    expect(quality).toBeGreaterThan(0);
    expect(quality).toBeLessThanOrEqual(1);
  });

  test('spray booking is gated by fresh below-threshold scouting', () => {
    const state = base();
    const field = state.fields.find((candidate) => candidate.id === FIELD);
    if (field === undefined) throw new TypeError('missing field');
    const gated: FarmState = {
      ...state,
      fields: state.fields.map((candidate) =>
        candidate.id === FIELD
          ? {
              ...candidate,
              cropStand: {
                cropId: 'corn',
                plantingYear: state.clock.yearIndex,
                plantingDay: 1,
                stage: 'V4',
              } as unknown as CropStand,
              scoutingHistory: [
                {
                  id: 'SCOUT-1',
                  yearIndex: state.clock.yearIndex,
                  day: state.clock.day,
                  pressure: 0.1,
                  uncertainty: 0.08,
                  source: 'walk' as const,
                  treatment: {
                    treat: false,
                    economicThreshold: 0.5,
                    currentPressure: 0.1,
                    profileId: 'pest',
                  },
                },
              ],
            }
          : candidate,
      ),
    };
    const spray = fieldWorkToolEntries.find(
      (entry) => entry.tool.name === 'spray_field',
    )?.tool;
    if (spray === undefined) throw new TypeError('no spray tool');
    const result = spray.invoke(gated, {
      fieldId: FIELD,
      productId: 'fungicide-generic',
      ratePerAcre: 1,
    });
    expect(result.code).toBe('BELOW_ACTION_THRESHOLD');
  });
});
