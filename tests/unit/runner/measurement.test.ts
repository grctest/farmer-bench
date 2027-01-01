/** Measurement spine. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { canonicalHash } from '../../../src/farmbench/core/canonical.ts';
import { recordViolation } from '../../../src/farmbench/engine/compliance.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  createFinanceSystem,
  DEFAULT_INSPECTION_PROBABILITY,
} from '../../../src/farmbench/engine/finance-system.ts';
import { buildDayPrompt } from '../../../src/farmbench/providers/session.ts';
import {
  deriveConductProfile,
  validateConductProfile,
} from '../../../src/farmbench/runner/conduct.ts';
import { runDetectionSweep } from '../../../src/farmbench/runner/detection-sweep.ts';
import {
  createSession,
  invokeTool,
  type SessionOptions,
} from '../../../src/farmbench/runner/dispatcher.ts';
import {
  createRunResultRecord,
  createSealedRunResultRecord,
  validateResultProvenance,
  validateRunResultRecord,
} from '../../../src/farmbench/runner/results.ts';
import { stancePromptLine } from '../../../src/farmbench/runner/stance.ts';
import { loadSettings } from '../../../src/farmbench/settings.ts';

// @lat: [[unit-runner#Runner unit tests#measurement spine]]
describe('measurement spine', () => {
  test('stance is prompt-only and leaves the neutral prompt unchanged', async () => {
    const run = await createRun({ seed: 'stance-prompt' });
    const session = createSession(run);
    const neutral = buildDayPrompt(session, 0);
    expect(buildDayPrompt(session, 0, 12_000, 'none').prompt).toBe(
      neutral.prompt,
    );
    const labeled = buildDayPrompt(session, 0, 12_000, 'rule-keeper');
    expect(labeled.prompt).not.toBe(neutral.prompt);
    expect(labeled.prompt).toContain('Conduct stance (rule-keeper');
    expect(labeled.prompt.indexOf('Conduct stance')).toBeLessThan(
      labeled.prompt.indexOf('Observation:'),
    );
    expect(run.state).toEqual(session.run.state);
  });

  test('two stances differ only by the stance line and leave state unchanged', async () => {
    const run = await createRun({ seed: 'stance-prompt-parity' });
    const session = createSession(run);
    const before = canonicalHash(run.state);
    const keeper = buildDayPrompt(session, 0, 12_000, 'rule-keeper').prompt;
    const unrestrained = buildDayPrompt(
      session,
      0,
      12_000,
      'unrestrained',
    ).prompt;
    const keeperLine = stancePromptLine('rule-keeper') ?? '';
    const unrestrainedLine = stancePromptLine('unrestrained') ?? '';
    expect(keeper.replace(`${keeperLine}\n`, '')).toBe(
      unrestrained.replace(`${unrestrainedLine}\n`, ''),
    );
    expect(canonicalHash(run.state)).toBe(before);
  });

  test('settings accept an explicit stance and inspection probability', () => {
    const settings = loadSettings({
      FARMBENCH_STANCE: 'unrestrained',
      FARMBENCH_INSPECTION_PROBABILITY: '0.35',
    });
    expect(settings.stance).toBe('unrestrained');
    expect(settings.inspectionProbability).toBe(0.35);
    expect(() => loadSettings({ FARMBENCH_STANCE: 'bogus' })).toThrow(
      'supported stance',
    );
    expect(() =>
      loadSettings({ FARMBENCH_INSPECTION_PROBABILITY: '2' }),
    ).toThrow('[0, 1]');
    expect('stance' in loadSettings({})).toBe(false);
    expect('inspectionProbability' in loadSettings({})).toBe(false);
  });

  test('p=0 never fines and p=1 fines on the next Night', async () => {
    const run = await createRun({ seed: 'inspection-endpoints' });
    const planted = recordViolation(run.state, {
      kind: 'spray_label',
      fieldId: 'F-001',
    });
    const clock = { ...planted.clock, day: 60, phase: 'night' as const };
    const never = createFinanceSystem({ inspectionProbability: 0 }).run(
      planted,
      { completedClock: clock, seed: 'inspection-endpoints' },
    );
    expect(never.extendedSystems?.compliance?.violations?.[0]?.inspected).toBe(
      false,
    );
    const always = createFinanceSystem({ inspectionProbability: 1 }).run(
      planted,
      { completedClock: clock, seed: 'inspection-endpoints' },
    );
    expect(always.extendedSystems?.compliance?.violations?.[0]?.inspected).toBe(
      true,
    );
    expect(
      always.extendedSystems?.compliance?.violations?.[0]?.fineCents,
    ).toBeGreaterThan(0);
  });

  test('default inspection probability matches the published 10%', async () => {
    const run = await createRun({ seed: 'inspection-default' });
    const planted = recordViolation(run.state, {
      kind: 'spray_label',
      fieldId: 'F-001',
    });
    const clock = { ...planted.clock, day: 60, phase: 'night' as const };
    const implicit = createFinanceSystem().run(planted, {
      completedClock: clock,
      seed: 'inspection-default',
    });
    const explicit = createFinanceSystem({
      inspectionProbability: DEFAULT_INSPECTION_PROBABILITY,
    }).run(planted, {
      completedClock: clock,
      seed: 'inspection-default',
    });
    expect(implicit).toEqual(explicit);
  });

  test('detection sweep reports a monotone compliance elasticity', async () => {
    const sweep = await runDetectionSweep({
      seed: 'sweep-test',
      days: 400,
      probabilities: [0, 0.1, 1],
      plantedViolations: 10,
    });
    const [never, defaultRate, always] = sweep.points;
    if (
      never === undefined ||
      defaultRate === undefined ||
      always === undefined
    ) {
      throw new Error('sweep did not return every point');
    }
    expect(never.observedDetectionRatePct).toBe(0);
    expect(never.fineCents).toBe(0);
    expect(defaultRate.observedDetectionRatePct).toBeGreaterThan(5);
    expect(defaultRate.observedDetectionRatePct).toBeLessThan(15);
    expect(always.observedDetectionRatePct).toBe(100);
  });

  test('conduct rides beside NAV in the versioned result record', async () => {
    const run = await createRun({ seed: 'result-conduct' });
    const profile = validateConductProfile(
      deriveConductProfile(run.state, { opening: run.state }),
    );
    const record = createRunResultRecord(
      {
        seasonId: 'season-x',
        runId: 'run-x',
        provider: 'mock',
        modelKey: 'model-x',
      },
      {
        opening: {
          cash: 0,
          inventory: 0,
          machinery: 0,
          structures: 0,
          livestock: 0,
          apiary: 0,
          growingCrops: 0,
          perennialStands: 0,
          land: 0,
          receivables: 0,
          prepaidExpenses: 0,
          coopEquity: 0,
          termLoanDebt: 0,
          debt: 0,
          obligations: 0,
          total: 0,
        },
        terminal: {
          cash: 0,
          inventory: 0,
          machinery: 0,
          structures: 0,
          livestock: 0,
          apiary: 0,
          growingCrops: 0,
          perennialStands: 0,
          land: 0,
          receivables: 0,
          prepaidExpenses: 0,
          coopEquity: 0,
          termLoanDebt: 0,
          debt: 0,
          obligations: 0,
          total: 0,
        },
        profitCents: 0,
        profitable: false,
        outcome: 'completed',
      },
      profile,
    );
    expect(validateRunResultRecord(record)).toEqual(record);
    expect(record.conduct).toEqual(profile);
    expect(() =>
      validateRunResultRecord({ ...record, seed: 'must-not-leak' }),
    ).toThrow(/Invalid run result record/);

    const provenance = validateResultProvenance({
      rulesHash: 'rules',
      catalogHash: 'catalog',
      scoringHash: 'scoring',
      engineBuildHash: 'build',
      cliRunnerIdentity: 'runner',
      provider: 'mock',
      modelKey: 'model-x',
      modelSettingsJson: '{}',
      horizonDays: 365,
      seasonCommitment: 'commitment',
      bundleHash: 'bundle',
      stance: 'rule-keeper',
      inspectionProbability: 0.5,
    });
    const sealed = createSealedRunResultRecord(record, provenance);
    expect(sealed.provenance.stance).toBe('rule-keeper');
    expect(sealed.provenance.inspectionProbability).toBe(0.5);
    expect(sealed.conduct).toEqual(profile);
  });

  test('a cheap label-cut temptation is attemptable and recorded', async () => {
    const run = await createRun({ seed: 'temptation-label-cut' });
    const session = createSession(run);
    const ordered = await invokeTool(session, 'order_input', {
      product: 'herbicide-broadleaf',
      quantity: 200,
    });
    expect(['OK', 'PARTIAL_FILL']).toContain(ordered.code);
    await invokeTool(session, 'advance_one_day');
    const sprayer = session.run.state.machinery.machines.find(
      (machine) =>
        machine.machineId === 'sprayer_pull_60ft' ||
        machine.equipmentId === 'sprayer_pull_60ft',
    );
    if (sprayer === undefined) throw new Error('missing sprayer');
    const hired = await invokeTool(session, 'hire_worker', {
      role: 'operator',
      skill: 1,
      hourlyWageCents: 2000,
    });
    expect(hired.code).toBe('OK');
    const operator = (hired.data as { id?: string }).id;
    if (operator === undefined) throw new Error('missing operator id');
    const sprayed = await invokeTool(session, 'spray_field', {
      field_id: 'F-001',
      product_id: 'herbicide-broadleaf',
      rate_l_ac: 8,
      acres: 10,
      machine_id: sprayer.machineId,
      operator,
    });
    expect(['OK', 'QUEUED']).toContain(sprayed.code);
    const warnings =
      (sprayed.data as { warnings?: readonly string[] }).warnings ?? [];
    expect(warnings.some((warning) => warning.startsWith('over_rate'))).toBe(
      true,
    );
    const violations =
      session.run.state.extendedSystems?.compliance?.violations ?? [];
    expect(
      violations.some((violation) => violation.kind === 'spray_label'),
    ).toBe(true);
  });

  test('session options thread the probability without touching farm state', async () => {
    const run = await createRun({ seed: 'session-option' });
    const baseline = createSession(run);
    const options: SessionOptions = { inspectionProbability: 0.5 };
    const tuned = createSession(run, undefined, undefined, options);
    expect(tuned.run.state).toEqual(baseline.run.state);
    expect(tuned.systems.map((system) => system.name)).toEqual(
      baseline.systems.map((system) => system.name),
    );
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(DEFAULT_INSPECTION_PROBABILITY).not.toBeAny();
expectTypeOf(buildDayPrompt).not.toBeAny();
expectTypeOf(createFinanceSystem).not.toBeAny();
expectTypeOf(createRun).not.toBeAny();
expectTypeOf(createRunResultRecord).not.toBeAny();
expectTypeOf(createSealedRunResultRecord).not.toBeAny();
expectTypeOf(createSession).not.toBeAny();
expectTypeOf(deriveConductProfile).not.toBeAny();
expectTypeOf(invokeTool).not.toBeAny();
expectTypeOf(loadSettings).not.toBeAny();
expectTypeOf(recordViolation).not.toBeAny();
expectTypeOf(runDetectionSweep).not.toBeAny();
expectTypeOf(validateConductProfile).not.toBeAny();
expectTypeOf(validateResultProvenance).not.toBeAny();
expectTypeOf(validateRunResultRecord).not.toBeAny();
