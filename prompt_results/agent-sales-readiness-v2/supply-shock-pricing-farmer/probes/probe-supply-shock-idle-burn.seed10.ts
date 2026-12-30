/**
 * Fixed-seed (seed 10) engine-level burn check: how long can an idle farm
 * survive after the day-1 fuel shock, with no crop operations?
 * Uses the same `createRun` + `endPhase` core the dispatcher drives.
 */
import { createRun, endPhase } from '../../../../src/farmbench/engine/facade.ts';
import { computeNav } from '../../../../src/farmbench/engine/scoring.ts';

let run = await createRun({ seed: '10' });
for (let i = 0; i < 700; i += 1) {
  run = endPhase(run);
  const day = run.state.clock.day;
  if (run.state.clock.phase === 'morning' && day % 10 === 0) {
    const finance = run.state.finance as any;
    console.log(JSON.stringify({
      day,
      cash: finance.cashCents,
      debt: finance.debtCents,
      negDays: finance.negativeCashDays,
      insolventDays: finance.insolventDays,
      nav: computeNav(run.state).total,
      y: run.state.clock.yearIndex,
    }));
  }
  if (run.state.clock.yearIndex > 0) break;
}
