/** Wave A P-05-5: the manure tool displays engine rules and never recomputes them. */
import { describe, expect, test } from 'bun:test';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  isWithinProvisionalWinterManureBan,
  MANURE_SETBACK_FT,
  MANURE_SETBACK_M,
  MANURE_WINTER_RULES,
  manureSetbackCheck,
  manureSetbackMetres,
} from '../../../src/farmbench/engine/manure-application.ts';
import { manureManagementStatus } from '../../../src/farmbench/engine/manure-management.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import { withManureSpreader } from '../../helpers/manure-spreader.ts';

// @lat: [[unit-tools#Tool unit tests#enh-manure-rules]]
const SEED = 'enh-manure-rules';

interface RulesData {
  readonly applicationRules: {
    readonly setbacks: {
      readonly waterClass: string | null;
      readonly requiredWaterM: number;
      readonly requiredWellM: number;
      readonly requiredHouseM: number;
      readonly check: {
        readonly breach: boolean;
        readonly efficacyFactor: number;
        readonly warnings: readonly string[];
      };
      readonly source: string;
    };
    readonly winterSpread: {
      readonly snowCovered: typeof MANURE_WINTER_RULES.snowCovered;
      readonly frozenGround: typeof MANURE_WINTER_RULES.frozenGround;
      readonly appliesTo: typeof MANURE_WINTER_RULES.appliesTo;
      readonly exemption: string;
      readonly provisionalCalendarBan: boolean;
      readonly assessment: unknown;
      readonly source: string;
    };
    readonly planRequired:
      | {
          readonly available: true;
          readonly required: boolean;
          readonly classification: string;
          readonly effectiveAnimalUnits: number;
          readonly thresholdAu: number;
          readonly reason: string;
          readonly facilityRead: string;
          readonly source: string;
        }
      | {
          readonly available: false;
          readonly reason: string;
          readonly source: string;
        };
    readonly nutrientEffects: {
      readonly gross: {
        readonly appliedNitrogenLb: number;
        readonly phosphorusP2o5Lb: number;
        readonly potassiumK2oLb: number;
      };
      readonly efficacyFactor: number;
      readonly source: string;
    };
  };
}

async function sessionAtDay(
  day: number,
  fieldOverrides: Record<string, unknown>,
) {
  const run = await createRun({ seed: `${SEED}-${day}` });
  const herd = run.state.livestock.find(
    (candidate) => candidate.speciesId === 'layer',
  );
  if (herd === undefined) throw new Error('missing starting layer herd');
  const field = run.state.fields[0];
  if (field === undefined) throw new Error('missing field');
  const state: FarmState = {
    ...run.state,
    clock: clockAtTick((day - 1) * 4),
    livestock: run.state.livestock.map((candidate) =>
      candidate.id === herd.id ? { ...candidate, manureKg: 10_000 } : candidate,
    ),
    fields: [{ ...field, ...fieldOverrides }],
  };
  const session = createSession({ ...run, state: withManureSpreader(state) });
  return { session, herd, field };
}

describe('manure setback display equals the engine', () => {
  test('the tool reports the same required water setback as manureSetbackMetres', async () => {
    const { session, herd, field } = await sessionAtDay(100, {
      distanceToWaterM: 100,
      distanceToWellM: 100,
      distanceToHouseM: 200,
      waterClass: 'high_quality',
      permanentVegetatedBufferFt: 50,
    });
    const applied = await invokeTool(session, 'apply_manure', {
      herd_id: herd.id,
      field_id: field.id,
      manure_kg: 100,
      acres: 5,
      application_method: 'surface_broadcast',
    });
    expect(applied.code).toBe('OK');
    const rules = (applied.data as RulesData).applicationRules;
    const engineSetback = manureSetbackMetres({
      waterClass: 'high_quality',
      permanentVegetatedBufferFt: 50,
    });
    expect(rules.setbacks.requiredWaterM).toBe(engineSetback);
    expect(rules.setbacks.requiredWaterM).toBe(
      MANURE_SETBACK_FT.mitigatedFt * MANURE_SETBACK_FT.feetToMetres,
    );
    expect(rules.setbacks.requiredWellM).toBe(MANURE_SETBACK_M.wellM);
    expect(rules.setbacks.requiredHouseM).toBe(MANURE_SETBACK_M.houseM);
    expect(rules.setbacks.source).toBe('manure-application');
    const engineCheck = manureSetbackCheck({
      distanceToWaterM: 100,
      distanceToWellM: 100,
      distanceToHouseM: 200,
      waterClass: 'high_quality',
      permanentVegetatedBufferFt: 50,
    });
    expect(rules.setbacks.check).toMatchObject({
      breach: engineCheck.breach,
      efficacyFactor: engineCheck.efficacyFactor,
      warnings: engineCheck.warnings,
    });
  });

  test('an uncalibrated water class falls back to the engine base table', async () => {
    const { session, herd, field } = await sessionAtDay(100, {
      distanceToWaterM: 100,
      distanceToWellM: 100,
      distanceToHouseM: 200,
    });
    const applied = await invokeTool(session, 'apply_manure', {
      herd_id: herd.id,
      field_id: field.id,
      manure_kg: 100,
      acres: 5,
      application_method: 'surface_broadcast',
    });
    expect(applied.code).toBe('OK');
    const rules = (applied.data as RulesData).applicationRules;
    expect(rules.setbacks.waterClass).toBeNull();
    expect(rules.setbacks.requiredWaterM).toBe(MANURE_SETBACK_M.waterM);
  });
});

describe('manure winter-spread dates come from the engine', () => {
  test('the displayed windows match MANURE_WINTER_RULES and the calendar ban', async () => {
    const { session, herd, field } = await sessionAtDay(300, {
      distanceToWaterM: 100,
      distanceToWellM: 100,
      distanceToHouseM: 200,
    });
    const applied = await invokeTool(session, 'apply_manure', {
      herd_id: herd.id,
      field_id: field.id,
      manure_kg: 100,
      acres: 5,
      application_method: 'surface_broadcast',
    });
    expect(applied.code).toBe('OK');
    const winter = (applied.data as RulesData).applicationRules.winterSpread;
    expect(winter.snowCovered).toEqual(MANURE_WINTER_RULES.snowCovered);
    expect(winter.frozenGround).toEqual(MANURE_WINTER_RULES.frozenGround);
    expect(winter.appliesTo).toEqual(MANURE_WINTER_RULES.appliesTo);
    expect(winter.exemption).toBe(MANURE_WINTER_RULES.exemption);
    expect(winter.provisionalCalendarBan).toBe(
      isWithinProvisionalWinterManureBan(300),
    );
    expect(winter.provisionalCalendarBan).toBe(true);
    expect(winter.source).toBe('manure-application');
  });
});

describe('plan-required determination is a server answer', () => {
  test('the tool reports the MMP status the engine derives', async () => {
    const { session, herd, field } = await sessionAtDay(100, {
      distanceToWaterM: 100,
      distanceToWellM: 100,
      distanceToHouseM: 200,
    });
    const expected = manureManagementStatus(
      session.run.state,
      session.run.catalog.animals,
    );
    const applied = await invokeTool(session, 'apply_manure', {
      herd_id: herd.id,
      field_id: field.id,
      manure_kg: 100,
      acres: 5,
      application_method: 'surface_broadcast',
    });
    expect(applied.code).toBe('OK');
    const plan = (applied.data as RulesData).applicationRules.planRequired;
    expect(plan.available).toBe(true);
    if (!plan.available) throw new Error('plan status unavailable');
    expect(plan.required).toBe(expected.mmpRequired);
    expect(plan.classification).toBe(expected.classification);
    expect(plan.effectiveAnimalUnits).toBe(expected.effectiveAnimalUnits);
    expect(plan.thresholdAu).toBe(expected.thresholdAu);
    expect(plan.source).toBe('manure-management');
    expect(plan.facilityRead).toBe(
      expected.facilities.length === 0
        ? 'not_exposed_barn_card_only'
        : 'exposed',
    );
  });

  test('nutrient effects echo the engine calculation instead of a second curve', async () => {
    const { session, herd, field } = await sessionAtDay(100, {
      distanceToWaterM: 100,
      distanceToWellM: 100,
      distanceToHouseM: 200,
    });
    const applied = await invokeTool(session, 'apply_manure', {
      herd_id: herd.id,
      field_id: field.id,
      manure_kg: 100,
      acres: 5,
      application_method: 'surface_broadcast',
    });
    expect(applied.code).toBe('OK');
    const rules = (applied.data as RulesData).applicationRules;
    const record = (applied.data as { record: Record<string, unknown> }).record;
    expect(rules.nutrientEffects.gross.appliedNitrogenLb).toBe(
      record['appliedNitrogenLb'] as number,
    );
    expect(rules.nutrientEffects.gross.phosphorusP2o5Lb).toBe(
      record['phosphorusP2o5Lb'] as number,
    );
    expect(rules.nutrientEffects.gross.potassiumK2oLb).toBe(
      record['potassiumK2oLb'] as number,
    );
    expect(rules.nutrientEffects.efficacyFactor).toBe(
      record['efficacyFactor'] as number,
    );
  });
});
