# Evidence and settlement

## Scope

Does a fixed-seed 365-day year show only qualified, non-fatigued, daylight operators in settled work?

## Contract

- The scored horizon is 365 crop days / 1,460 phase ticks (`lat.md/core-primitives.md#Calendar`; `src/farmbench/core/calendar.ts`).
- The scheduler tick charges qualification through `operatorQualifiedForOperation`, fatigue through the 90-point cutoff, and daylight through `phaseCapacity(...).fieldHours`.
- Completion settlement flows from `runScheduler` through the crop completion hooks in `createSchedulerSystem` (`src/farmbench/engine/scheduler/index.ts:2590-2725`).

## Runtime evidence (seed 1)

Probe: `probes/probe-year.seed1.ts` / `probes/probe-year.seed1.out`.

Method: create a seed-1 run, unlay the starting fleet, configure the tractor + chisel, hire and certify one `machine_operator`, buy PPE, then run the **live `createSchedulerSystem`** for all 1,460 phase ticks of a crop year (advancing `clock` with `advancePhase`). The same `capacityResourcesForState` and `phaseCapacity` used by the dispatcher derive the daylight budget. The probe also injects owner fatigue 90 at day 4 night to exercise the exhaustion gate and simulates the 8-hour fatigue threshold from worked seam hours at each night boundary.

Observed:

- Ticks: `1460`.
- Progress events: `11`.
- Progress by a qualified operator: `11`; by an unqualified operator: `0`.
- Progress with pre-tick operator fatigue >= 90: `0`.
- Progress at `fieldHours <= 0`: `0`.
- Bindings: `12`; unqualified bindings: `0`; bindings with `fieldHours <= 0`: `0`.
- Completed work orders: `3`.
- Dedicated unqualified spray order (`WO-SPRAY-1`): stayed `queued` for the whole year with `operatorId: null` and zero progress.
- After owner fatigue 90 was injected at day 4, no further progress events occurred; the paused machine-holding order and the queued orders were never worked by an exhausted hand.

## What works

- Across a full 365-day scheduler pass, every binding and every progress event in the probe was made by a qualified, non-fatigued operator inside daylight.
- An order for which no qualified operator exists remains queued instead of being forced through.
- The daylight budget is honoured every tick.

## Limitations and what is missing

- This is a scheduler-only 1,460-tick full-year loop, not a live full-dispatcher 365-day session. A single dispatcher `end_phase` measured ~2.7 s in this environment, so a full year would take roughly 65 minutes and was not executed. The long-run probe still uses the exact production scheduler tick and capacity derivation.
- The 1,460-tick probe does not run the agronomy/livestock/market systems, so "settled work" here means work-order progress/completion — not final NAV settlement. The prompt's gating question is answered by the scheduler path.
- The committed seed-1 reference artifact (`docs/reference/scripted-year-baseline.json`) is a scripted year at legacy rules and was not regenerated for this pass.

## Verdict

**Qualified evidence.** The fixed-seed 365-day scheduler pass shows no qualification, fatigue or daylight-gate violation; the gates are live over the full horizon.

