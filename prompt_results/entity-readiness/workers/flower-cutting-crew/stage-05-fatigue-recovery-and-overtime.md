# Stage 5: Fatigue, recovery and overtime

## Claim under audit

Verify per-cut fatigue, Night recovery and overtime multipliers change cut outcomes across four bloom windows.

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `fatigueGainForHours` / `NIGHT_FATIGUE_RECOVERY_POINTS` | source-verified | `labor.ts:104,141` — 12 points recovered at Night; `workerAvailable` cuts off at fatigue 90. |
| Overtime | source-verified | `OWNER_OPERATOR_BANDS.overtimeMultiplier` (`labor.ts:289`) applied by `dailyLaborCycle` (`:147-151`) and `updateWorkerDay` (`:116-122`). |
| Fatigue→value | source-verified | `workerSkillFactor` applies a fatigue debit (`workforce.ts:1124-1131`) used by `applyFlowerHarvestCompletion` (`crop-completion.ts:1363`). |
| Runtime probe status | not-probed | No fixed-seed public-dispatcher probe was run (no explicit operator authorization); all runtime-success claims are not re-probed. |

## End-to-end trace

| Gate | Public tool / schema | Registration & availability | Handler → engine mutation | Scheduler / Night caller | Persisted state & invariant | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Fatigue | no cut-specific tool | n/a | generic hours drive fatigue; cut value uses the same worker seam | labor-system Night (`labor-system.ts:868,1024`) | worker.fatigue persists; invariants hold | crew readiness readback | wage premium posted | `labor.ts#fatigueGainForHours`, `workforce.ts#workerSkillFactor` | source-verified |

## Verdict

**Partially functional (fatigue).** Fatigue, recovery, overtime and a fatigue→value link are live source-verified; accumulation across four cut windows cannot be proven because no cut books per-cut hours. No runtime probe.

## Findings raised by this stage

### F-01 — Critical — A flower cut books no per-cut hours and has no cut-rate derivation

No `stemCutRate`/cut-rate symbol exists anywhere in `src/farmbench` (repository-wide search returned none). `applyFlowerHarvestCompletion` (`crop-completion.ts:1250-1427`) derives bunches from `biologicalYieldPerAcre × field.acres` and persists grade/bunches but never charges hours; the only live hour path is the generic `HOURS_PER_ORDER_PHASE_TICK=2` in `labor-system.ts:746` plus `dailyLaborCycle(worker, bookedHours)` at `:880-898`. A cut can therefore complete with zero flower-specific hours, so skill/fatigue/PPE do not govern whether the cut happens.

**Fix:** Add a `flower_cut` work-order operation with `stemCutRate` and per-cut hours = `acres × stemsPerAcre / stemsPerHour`; bind those hours into `dailyLaborCycle` in `labor-system.ts#createLaborSystem` and refuse completion when bookedHours is 0.

**Positive regression:** A four-window cut books positive, capped hours and fatigue rises per cut.

**Negative regression:** A flower cut completes with zero booked hours; the test must fail after the fix.

### F-06 — Low — Flower cut completion uses generic observation bandwidth rather than crew hours

`applyFlowerHarvestCompletion` consumes `workerSkillFactor(state, order.operatorId)` (`crop-completion.ts:1358-1365`) so fatigue/skill change bunch value, but `workerSkillFactor` is a value multiplier (`workforce.ts:1114-1132`), not a booking of hours. The cut therefore has a quality consequence without an hours consequence.

**Fix:** After F-01 lands, derive `workerSkillFactor` for cut value from the same per-cut hours used by `dailyLaborCycle`.

**Positive regression:** A fatigued crew slows the cut and lowers value through one shared hours source.

**Negative regression:** Fatigue changes value but not booked hours; the test must fail after the fix.

## Regression scenarios

Positive: four cuts accumulate fatigue with Night recovery between them. Negative: four cuts leave fatigue unchanged; test must fail after F-01 lands.

## Audit frame

Seed `farmbench-audit-052`; ruleset `standard`; opening `buildStartingState(catalog) default opening, day 1 morning`; horizon 365 days / 1460 phase ticks. Runtime was not re-probed; see the evidence matrix.
