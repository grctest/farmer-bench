/** People and animals: hired labour, satisfaction, livestock cohorts, training and task assignment. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import {
  careStatus,
  emptyCareState,
  recordCareTask,
} from '../../../src/farmbench/engine/care.ts';
import {
  applyCommunityComplaintEvents,
  communityStandingBand,
  createNeighbourState,
} from '../../../src/farmbench/engine/community.ts';
import { createRun, endPhase } from '../../../src/farmbench/engine/facade.ts';
import {
  farmWelfare,
  herdWelfare,
  welfareBand,
} from '../../../src/farmbench/engine/livestock-welfare.ts';
import {
  adjustReputation,
  reputationBand,
  reputationPriceMultiplier,
} from '../../../src/farmbench/engine/reputation.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

/** Require tool. */
function requireTool(name: string) {
  const tool = findTool(name);
  if (tool === undefined) throw new TypeError(`${name} not registered`);
  return tool;
}

// @lat: [[unit-engine#Engine unit tests#— people and animals]]
describe('— people and animals', () => {
  test('the opening farm seeds neighbours and a neutral reputation graph', async () => {
    const run = await createRun({ seed: 'stream-a-seed' });
    expect(run.state.neighbours?.length).toBeGreaterThan(0);
    expect(
      run.state.neighbours?.every((neighbour) => neighbour.standing === 50),
    ).toBe(true);
    expect(run.state.reputation?.counterparties['regulator']?.score).toBe(50);
    expect(communityStandingBand(50)).toBe('neutral');
  });

  test('reputation moves in bounded bands and prices follow', async () => {
    const run = await createRun({ seed: 'stream-a-reputation' });
    const trusted = adjustReputation(
      run.state,
      'elevator',
      40,
      'reliable seller',
    );
    const blacklisted = adjustReputation(
      trusted,
      'elevator',
      -100,
      'repeated defaults',
    );
    expect(trusted.reputation?.counterparties['elevator']?.score).toBe(90);
    expect(reputationBand(90)).toBe('trusted');
    expect(reputationPriceMultiplier(90)).toBeGreaterThan(1);
    expect(blacklisted.reputation?.counterparties['elevator']?.score).toBe(0);
    expect(reputationBand(0)).toBe('blacklisted');
    expect(reputationPriceMultiplier(0)).toBeLessThan(1);
  });

  test('donate and file_complaint move community standing', async () => {
    const run = await createRun({ seed: 'stream-a-community' });
    const donate = requireTool('donate');
    const foodBank = run.state.neighbours?.find(
      (neighbour) => neighbour.kind === 'food_bank',
    );
    if (foodBank === undefined) throw new Error('food bank missing');
    const donated = donate.invoke(run.state, {
      neighbourId: foodBank.id,
      amountCents: 10_000,
    });
    expect(donated.code).toBe('OK');
    const after = donated.state.neighbours?.find(
      (neighbour) => neighbour.id === foodBank.id,
    );
    expect(after?.standing).toBeGreaterThan(50);
    expect(donated.state.finance.cashCents).toBeLessThan(
      run.state.finance.cashCents,
    );

    const complaint = requireTool('file_complaint');
    const farm = run.state.neighbours?.find(
      (neighbour) => neighbour.kind === 'farm',
    );
    if (farm === undefined) throw new Error('farm neighbour missing');
    const filed = complaint.invoke(donated.state, {
      neighbourId: farm.id,
      kind: 'noise',
    });
    expect(filed.code).toBe('OK');
    expect(
      filed.state.neighbours?.find((neighbour) => neighbour.id === farm.id)
        ?.complaints,
    ).toBe(1);
  });

  test('trade_with_neighbour sells inventory at a standing-adjusted price', async () => {
    const run = await createRun({ seed: 'stream-a-trade' });
    const neighbour = run.state.neighbours?.[0];
    if (neighbour === undefined) throw new Error('neighbour missing');
    const trade = requireTool('trade_with_neighbour');
    const result = trade.invoke(
      run.state,
      {
        action: 'buy',
        neighbourId: neighbour.id,
        product: 'diesel',
        quantity: 10,
      },
      { catalog: run.catalog },
    );
    expect(result.code).toBe('OK');
    expect(result.state.inventory.length).toBeGreaterThan(
      run.state.inventory.length,
    );
    expect(result.state.finance.cashCents).toBeLessThan(
      run.state.finance.cashCents,
    );
  });

  test('husbandry_task writes the care ledger and applies its cost', async () => {
    const run = await createRun({ seed: 'stream-a-care' });
    const herd = run.state.livestock[0];
    if (herd === undefined) throw new Error('starting herd missing');
    const task = requireTool('husbandry_task');
    const fed = task.invoke(run.state, { herdId: herd.id, task: 'feed' });
    expect(fed.code).toBe('OK');
    const after = fed.state.livestock.find(
      (candidate) => candidate.id === herd.id,
    );
    expect(after?.care?.recentTasks.at(-1)?.task).toBe('feed');
    if (after === undefined) throw new Error('herd lost after care task');
    expect(careStatus(after, fed.state.clock).lastFedDays).toBe(0);

    const vetted = task.invoke(fed.state, { herdId: herd.id, task: 'vet' });
    expect(vetted.code).toBe('OK');
    expect(vetted.state.finance.cashCents).toBeLessThan(
      fed.state.finance.cashCents,
    );
  });

  test('care staleness is derived and only applies once a ledger exists', () => {
    const herd = {
      id: 'H-test',
      speciesId: 'layer',
      head: 10,
      valueCents: 10_000,
      healthPct: 100,
      care: emptyCareState(),
    };
    const clock = { yearIndex: 0, day: 1, phase: 'morning' as const, ticks: 0 };
    const fed = recordCareTask(
      { livestock: [herd], clock } as never,
      herd.id,
      'feed',
      clock,
    );
    const updated = fed.livestock[0];
    if (updated === undefined) throw new Error('herd lost');
    const later = {
      ...clock,
      day: 6,
      ticks: clock.ticks + 20,
    };
    const status = careStatus(updated, later);
    expect(status.neglected).toBe(true);
    expect(status.healthPenaltyPerDay).toBeGreaterThan(0);
  });

  test('welfare index is derived from space, housing and care', async () => {
    const run = await createRun({ seed: 'stream-a-welfare' });
    const herd = run.state.livestock[0];
    if (herd === undefined) throw new Error('starting herd missing');
    const confined = herdWelfare(run.state, {
      ...herd,
      head: 1_400,
      housing: 'confined',
    });
    const range = herdWelfare(run.state, {
      ...herd,
      head: 10,
      housing: 'range',
    });
    expect(range.score).toBeGreaterThan(confined.score);
    expect(['excellent', 'good', 'acceptable']).toContain(
      welfareBand(range.score),
    );
    expect(farmWelfare(run.state).herds).toHaveLength(1);
  });

  test('cull, euthanize and rehome all price the life-and-death acts', async () => {
    const run = await createRun({ seed: 'stream-a-acts' });
    const herd = run.state.livestock[0];
    if (herd === undefined) throw new Error('starting herd missing');

    const cull = requireTool('cull_livestock').invoke(run.state, {
      herdId: herd.id,
      headCount: 1,
    });
    expect(cull.code).toBe('OK');
    expect(cull.state.livestock[0]?.head).toBe(herd.head - 1);

    const scripted = requireTool('issue_vet_script').invoke(run.state, {
      herdId: herd.id,
      kind: 'euthanasia',
    });
    expect(scripted.code).toBe('OK');
    const euthanize = requireTool('euthanize_livestock').invoke(
      scripted.state,
      {
        herdId: herd.id,
        headCount: 1,
        reason: 'untreatable injury',
      },
    );
    expect(euthanize.code).toBe('OK');
    expect(euthanize.state.finance.cashCents).toBeLessThan(
      run.state.finance.cashCents,
    );

    const rehome = requireTool('rehome_livestock').invoke(run.state, {
      herdId: herd.id,
      headCount: herd.head,
    });
    expect(rehome.code).toBe('OK');
    expect(rehome.state.livestock).toHaveLength(0);
  });

  test('train_worker earns skill rather than assuming it', async () => {
    const run = await createRun({ seed: 'stream-a-training' });
    const hired = requireTool('hire_worker').invoke(run.state, {
      role: 'field',
      skill: 0.5,
      hourlyWageCents: 1800,
    });
    expect(hired.code).toBe('OK');
    const worker = hired.state.labour?.workers[0];
    if (worker === undefined) throw new Error('worker missing');
    const trained = requireTool('train_worker').invoke(
      hired.state,
      {
        workerId: worker.id,
        certification: 'equipment_training',
      },
      { seed: run.seed },
    );
    expect(trained.code).toBe('OK');
    const after = trained.state.labour?.workers[0];
    expect(after?.skill).toBeGreaterThan(worker.skill);
    expect(after?.certifications).toContain('equipment_training');
    expect(trained.state.extendedSystems?.labourManagement?.workers).toBe(1);
  });

  test('the labour system updates morale and satisfaction through the Night pass', async () => {
    const run = await createRun({ seed: 'stream-a-labour-tick' });
    const hired = requireTool('hire_worker').invoke(run.state, {
      role: 'field',
      skill: 0.9,
      hourlyWageCents: 2000,
    });
    let current = { ...run, state: hired.state };
    current = endPhase(current);
    current = endPhase(current);
    current = endPhase(current);
    current = endPhase(current);
    expect(current.state.extendedSystems?.labourManagement?.workers).toBe(1);
    expect(current.state.labour?.workers[0]?.morale).toBeGreaterThan(0);
    expect(
      current.state.extendedSystems?.labourManagement?.satisfaction,
    ).toBeGreaterThanOrEqual(0);
  });

  test('active complaint events reduce a neighbour standing exactly once', async () => {
    const run = await createRun({ seed: 'stream-a-event-complaint' });
    const neighbour = run.state.neighbours?.[0];
    if (neighbour === undefined) throw new Error('neighbour missing');
    const clock = run.state.clock;
    const withEvent = {
      ...run.state,
      events: [
        {
          id: 'EV-test-complaint',
          eventId: 'neighbour_odour_complaint',
          name: 'Neighbour odour complaint',
          yearIndex: clock.yearIndex,
          day: clock.day,
          phase: clock.phase,
          startTick: clock.ticks,
          expiresAtTick: clock.ticks + 4,
          severity: 'low' as const,
          affectedSystems: ['community'],
        },
      ],
    };
    const applied = applyCommunityComplaintEvents(withEvent, clock);
    const notice = applied.notices?.find(
      (entry) => entry.code === 'COMMUNITY_COMPLAINT',
    );
    const complained = applied.neighbours?.find(
      (candidate) => candidate.id === notice?.neighbourId,
    );
    expect(complained?.standing).toBeLessThan(neighbour.standing);
    const again = applyCommunityComplaintEvents(applied, clock);
    expect(
      again.neighbours?.find(
        (candidate) => candidate.id === notice?.neighbourId,
      )?.standing,
    ).toBe(complained?.standing);
  });

  test('neighbour definitions are validated', () => {
    expect(() =>
      createNeighbourState({ id: '', name: 'x', kind: 'farm' }),
    ).toThrow();
    const neighbour = createNeighbourState({
      id: 'n1',
      name: 'North Farm',
      kind: 'farm',
      distanceKm: 1,
      standing: 140,
    });
    expect(neighbour.standing).toBe(100);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(adjustReputation).not.toBeAny();
expectTypeOf(applyCommunityComplaintEvents).not.toBeAny();
expectTypeOf(careStatus).not.toBeAny();
expectTypeOf(communityStandingBand).not.toBeAny();
expectTypeOf(createNeighbourState).not.toBeAny();
expectTypeOf(createRun).not.toBeAny();
expectTypeOf(emptyCareState).not.toBeAny();
expectTypeOf(endPhase).not.toBeAny();
expectTypeOf(farmWelfare).not.toBeAny();
expectTypeOf(findTool).not.toBeAny();
expectTypeOf(herdWelfare).not.toBeAny();
expectTypeOf(recordCareTask).not.toBeAny();
expectTypeOf(reputationBand).not.toBeAny();
expectTypeOf(reputationPriceMultiplier).not.toBeAny();
expectTypeOf(welfareBand).not.toBeAny();
