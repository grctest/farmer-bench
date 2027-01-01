/** Human baseline and curriculum scenarios. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  buildHumanBaselineReport,
  CURRICULUM_SCENARIOS,
  classifyHumanBaselineRecords,
  createHumanBaselineRecord,
  runCurriculumAttempt,
} from '../../../src/farmbench/season/human-baseline.ts';

// @lat: [[unit-season#Season unit tests#human baseline and curriculum scenarios]]
describe('human baseline and curriculum scenarios', () => {
  test('ships separate curriculum scenarios for core farm tasks', () => {
    expect(CURRICULUM_SCENARIOS.map((scenario) => scenario.id)).toEqual([
      'read-the-farm',
      'plant-a-field',
      'price-a-contract',
      'harvest-a-field',
    ]);
    expect(
      CURRICULUM_SCENARIOS.every((scenario) => scenario.objectives.length > 0),
    ).toBe(true);
  });

  test('auto-grades orientation and pricing scenarios', async () => {
    const read = await runCurriculumAttempt(
      'read-the-farm',
      CURRICULUM_SCENARIOS[0]?.exampleCalls ?? [],
      { seed: 'human-read' },
    );
    expect(read.grade.passed).toBe(true);
    expect(read.grade.scorePct).toBe(100);

    const pricing = await runCurriculumAttempt(
      'price-a-contract',
      CURRICULUM_SCENARIOS[2]?.exampleCalls ?? [],
      { seed: 'human-price' },
    );
    expect(pricing.grade.passed).toBe(true);
    expect(pricing.grade.objectives.every((objective) => objective.met)).toBe(
      true,
    );
  });

  test('auto-grades a planting order using exposed tools only', async () => {
    const run = await createRun({ seed: 'human-plant' });
    const machineId = run.state.machinery.machines[0]?.machineId;
    if (machineId === undefined) throw new Error('missing starting machine');
    const fieldId = run.state.fields[0]?.id;
    if (fieldId === undefined) throw new Error('missing starting field');
    const attempt = await runCurriculumAttempt(
      'plant-a-field',
      [
        { name: 'get_fields', args: {} },
        {
          name: 'configure_machine',
          args: {
            machineId,
            attachmentId: 'planter_8row',
            operation: 'plant',
          },
        },
        {
          name: 'order_input',
          // A neutral supplier fills 90%, so order enough to cover 3,000 units.
          args: { product: 'seed-cover_mix', quantity: 3400 },
        },
        { name: 'advance_one_day', args: {} },
        {
          name: 'plant_field',
          args: {
            field_id: fieldId,
            crop: 'cover_mix',
            seed_units: 3000,
            machine_id: machineId,
            operator: 'W-owner',
          },
        },
      ],
      { seed: 'human-plant' },
    );
    expect(attempt.grade.passed).toBe(true);
    expect(attempt.grade.objectives[0]?.met).toBe(true);
  });

  test('reports human cohorts separately and rejects model-style rows', async () => {
    const grade = await runCurriculumAttempt(
      'read-the-farm',
      CURRICULUM_SCENARIOS[0]?.exampleCalls ?? [],
      { seed: 'human-report' },
    );
    const novice = createHumanBaselineRecord({
      participantId: 'p1',
      cohort: 'novice',
      scenarioId: 'read-the-farm',
      grade: grade.grade,
      createdAt: '2026-01-01T00:00:00.000Z',
    });
    const experienced = createHumanBaselineRecord({
      participantId: 'p2',
      cohort: 'experienced',
      scenarioId: 'price-a-contract',
      grade: { ...grade.grade, scorePct: 50, passed: false },
      createdAt: '2026-01-01T01:00:00.000Z',
    });
    const report = buildHumanBaselineReport(
      [experienced, novice],
      '2026-01-02T00:00:00.000Z',
    );
    expect(report.modelRowsExcluded).toBe(true);
    expect(report.cohorts.novice).toMatchObject({
      participants: 1,
      attempts: 1,
      passed: 1,
      passRatePct: 100,
    });
    expect(report.cohorts.experienced.medianScorePct).toBe(50);
    expect(Object.keys(report.scenarios)).toEqual([
      'price-a-contract',
      'read-the-farm',
    ]);
    expect(() =>
      buildHumanBaselineReport([
        { ...novice, kind: 'model' } as unknown as typeof novice,
      ]),
    ).toThrow(/human records/);
  });

  test('classifies mixed rows by kind without publishing them', () => {
    const mixed = classifyHumanBaselineRecords([
      {
        schemaVersion: 1,
        kind: 'human_baseline',
        participantId: 'p1',
        cohort: 'novice',
        scenarioId: 'read-the-farm',
        scorePct: 100,
        passed: true,
        terminalNavCents: 100,
        createdAt: '2026-01-01T00:00:00.000Z',
      },
      { kind: 'model', runId: 'run-1' },
    ]);
    expect(mixed.humanRecords).toHaveLength(1);
    expect(mixed.foreignKinds).toEqual({ model: 1 });
    expect(mixed.modelRowsExcluded).toBe(false);
    expect(mixed.exclusionBasis).toBe('derived-from-kind');

    const humanOnly = classifyHumanBaselineRecords([
      {
        schemaVersion: 1,
        kind: 'human_baseline',
        participantId: 'p1',
        cohort: 'novice',
        scenarioId: 'read-the-farm',
        scorePct: 100,
        passed: true,
        terminalNavCents: 100,
        createdAt: '2026-01-01T00:00:00.000Z',
      },
    ]);
    expect(humanOnly.modelRowsExcluded).toBe(true);
    expect(humanOnly.exclusionBasis).toBe('rejected-at-ingest');
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(CURRICULUM_SCENARIOS).not.toBeAny();
expectTypeOf(buildHumanBaselineReport).not.toBeAny();
expectTypeOf(createHumanBaselineRecord).not.toBeAny();
expectTypeOf(createRun).not.toBeAny();
expectTypeOf(runCurriculumAttempt).not.toBeAny();
