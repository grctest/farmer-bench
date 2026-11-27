# Stage 4: Per-cut hours and the work-order binding

## Claim under audit

Verify each flower cut books per-cut hours from acreage and a cut rate through `dailyLaborCycle`/`updateWorkerDay`, bounded by shift caps.

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| Repository-wide cut-rate search | source-verified | No `stemCutRate`, `stem_cut_rate` or equivalent symbol exists in `src/farmbench`. |
| `dailyLaborCycle` / `updateWorkerDay` | source-verified | `labor-system.ts:134-164` caps hours at `shiftHours × DAILY_SHIFT_CAP_MULTIPLIER`, charges fatigue and overtime; `labor.ts:112-132` accrues pay/fatigue; live call at `labor-system.ts:880-898`. |
| `HOURS_PER_ORDER_PHASE_TICK` / `operatorHoursWorkedOnDay` | source-verified | `labor.ts:295`; `labor-system.ts:746,883-889` — generic 2h-per-tick booking, not per-cut acreage math. |
| `applyFlowerHarvestCompletion` | source-verified | `crop-completion.ts:1250-1427` persists bunches/grade and cut count but books no hours. |
| Runtime probe status | not-probed | No fixed-seed public-dispatcher probe was run (no explicit operator authorization); all runtime-success claims are not re-probed. |

## End-to-end trace

| Gate | Public tool / schema | Registration & availability | Handler → engine mutation | Scheduler / Night caller | Persisted state & invariant | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Hours | work-order binding for `harvest` | registry gated | generic `HOURS_PER_ORDER_PHASE_TICK` charges 2h/tick; no cut-rate path | labor-system Night pass | worker fatigue/pay accrual; `assertWithholdingReconciled` | no cut-hour readback | wage accrual from generic hours | `labor-system.ts#dailyLaborCycle`, `labor.ts#updateWorkerDay` | source-verified (absent per-cut hours) |

## Verdict

**Not functional (per-cut hours).** A flower cut can complete with zero flower-specific hours source-verified — a Critical core-loop defect. No runtime probe.

## Findings raised by this stage

### F-01 — Critical — A flower cut books no per-cut hours and has no cut-rate derivation

No `stemCutRate`/cut-rate symbol exists anywhere in `src/farmbench` (repository-wide search returned none). `applyFlowerHarvestCompletion` (`crop-completion.ts:1250-1427`) derives bunches from `biologicalYieldPerAcre × field.acres` and persists grade/bunches but never charges hours; the only live hour path is the generic `HOURS_PER_ORDER_PHASE_TICK=2` in `labor-system.ts:746` plus `dailyLaborCycle(worker, bookedHours)` at `:880-898`. A cut can therefore complete with zero flower-specific hours, so skill/fatigue/PPE do not govern whether the cut happens.

**Fix:** Add a `flower_cut` work-order operation with `stemCutRate` and per-cut hours = `acres × stemsPerAcre / stemsPerHour`; bind those hours into `dailyLaborCycle` in `labor-system.ts#createLaborSystem` and refuse completion when bookedHours is 0.

**Positive regression:** A four-window cut books positive, capped hours and fatigue rises per cut.

**Negative regression:** A flower cut completes with zero booked hours; the test must fail after the fix.

## Regression scenarios

Positive: a 4-window cut books acreage/cut-rate hours each window. Negative: a cut completes with zero booked hours; the test must fail after F-01 lands.

## Audit frame

Seed `farmbench-audit-052`; ruleset `standard`; opening `buildStartingState(catalog) default opening, day 1 morning`; horizon 365 days / 1460 phase ticks. Runtime was not re-probed; see the evidence matrix.
