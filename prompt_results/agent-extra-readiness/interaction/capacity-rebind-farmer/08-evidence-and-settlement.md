# Stage 8 - Evidence and settlement over a 365-day year

## Design intent

A fixed-seed 365-day year should produce observable evidence that purchases
rebind slots and raise throughput, or the lens should say plainly that capacity
is cosmetic.

## What the code does

- 365 days x 4 phases = 1,460 ticks (`src/farmbench/engine/clock.ts:99-127`).
- Per-phase capacity is recomputed from state each tick
  (`scheduler/index.ts:2219-2233`), and each dispatch pass settles progressed
  orders (`:2452-2490`).
- The observation reports capacity counters (`observe.ts:2262-2274`) and the
  capacity tool reports hours (`tools/registry/scheduler.ts:199-211`).
- Workforce/payroll state persists hires (`labor.ts:316-343`), and machinery
  persists machines with delivery stamps (`machinery.ts:1177-1252`).

## What works

The settlement path is real, and capacity is state-derived all year, so a
purchase's effect persists across the season rather than decaying to a snapshot.

## What is broken or missing

- No committed season-scale artifact exists for a capacity change; no scripted
  scenario in `src/farmbench/runner/scenario-library.ts` is named for capacity
  rebinding.
- Because reported machine slots can exceed bindable machines in a zero-fleet
  state (F4), a season report could overstate capacity without any order
  benefiting.
- Profitability attribution is outside this lens and was not measured.

## How to fix

1. Add a fixed-seed scripted scenario: baseline season; same seed with a
   `hire_worker` on day 20 and a `buy_machine` on day 40; record per-phase
   `progressed` order counts, completed ids, capacity hours and end-of-year NAV
   into `prompt_results/` (never a new golden without the explicit update
   procedure, `scripts/check-golden-updates.ts`).
2. Add unit tests: (a) empty fleet -> machine count 0; (b) after appending a
   delivered serviceable machine, `capacityResourcesForState(...).machines`
   increases by one; (c) after hiring, `crew` increases by one and
   `phaseCapacity.crewHours` increases.

## Runtime status

Not re-probed. No 365-day run, dispatcher probe or model provider was executed.
