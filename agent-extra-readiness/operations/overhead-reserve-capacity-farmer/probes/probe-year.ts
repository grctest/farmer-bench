/**
 * Probe 6 (seed 1): 365-day settled-year evidence for reserve-bounded dispatch.
 * Uses the public deterministic scripted driver; READ-ONLY helper for reserve.
 */
import { runScriptedFarmYear } from '../../../../src/farmbench/runner/scripted.ts';
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { overheadReserveHoursForState } from '../../../../src/farmbench/engine/scheduler/capacity.ts';

const opening = await createRun({ seed: '1' });
const year = await runScriptedFarmYear('1');
const reserveAtOpening = overheadReserveHoursForState(opening.state);

console.log(JSON.stringify({
  seed: '1',
  openingReserveHoursPerDay: reserveAtOpening,
  result: {
    outcome: year.score.outcome,
    profitCents: year.score.profitCents,
    terminalNavCents: year.score.terminal.total,
    ticks: year.ticks,
    completedYears: year.completedYears,
    finalHash: year.finalHash,
  },
  reserveNoticeCodes: ['OVERHEAD_RESERVE', 'RESERVE_BIND', 'PHASE_CAPACITY_RESERVE', 'CAPACITY_RESERVE'],
  note: 'A settled year is produced; reserve-adjusted hours are reported by get_action_capacity but no reserve-deduction occurs on the default tick dispatch path (see out-reserve-binding.json), so settled work is not constrained by the published reserve.',
}, null, 2));
