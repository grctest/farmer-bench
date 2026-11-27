# Stage 10: Failure modes and recovery

## Claim under audit

Force each guard: no worker, unqualified worker, no-show, over-shift hours, missing PPE, dangerous heat, rejected filing, unpaid payroll, over-capacity cooler.

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| Hour cap / overtime | source-verified | `dailyLaborCycle` caps at `shiftHours × DAILY_SHIFT_CAP_MULTIPLIER` and reports `excessHoursIgnored` (`labor-system.ts:138-163`). |
| PPE/heat/filing/injury gates | source-verified | `labour-compliance.ts`, `safety-system.ts`, `registry/compliance.ts:811,842` — specific codes and enabling tools. |
| `assertStateInvariants` | source-verified | `tick.ts#runTick` validates every tick; no flower-specific invariant exists. |
| Runtime probe status | not-probed | No fixed-seed public-dispatcher probe was run (no explicit operator authorization); all runtime-success claims are not re-probed. |

## End-to-end trace

| Gate | Public tool / schema | Registration & availability | Handler → engine mutation | Scheduler / Night caller | Persisted state & invariant | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Guards | work-order activation and payroll tools | registry gated | specific rejection codes; no mutation on refusal | Night labor/finance passes | state unchanged on rejection | notices with enabling tools | no cash mint on failure | `labor-system.ts#dailyLaborCycle`, `invariants.ts#assertStateInvariants` | source-verified |

## Verdict

**Partially functional (recovery).** Guards are specific and non-destructive source-verified, but a zero-hour cut currently has no guard, which is the Critical defect. No runtime probe.

## Findings raised by this stage

### F-01 — Critical — A flower cut books no per-cut hours and has no cut-rate derivation

No `stemCutRate`/cut-rate symbol exists anywhere in `src/farmbench` (repository-wide search returned none). `applyFlowerHarvestCompletion` (`crop-completion.ts:1250-1427`) derives bunches from `biologicalYieldPerAcre × field.acres` and persists grade/bunches but never charges hours; the only live hour path is the generic `HOURS_PER_ORDER_PHASE_TICK=2` in `labor-system.ts:746` plus `dailyLaborCycle(worker, bookedHours)` at `:880-898`. A cut can therefore complete with zero flower-specific hours, so skill/fatigue/PPE do not govern whether the cut happens.

**Fix:** Add a `flower_cut` work-order operation with `stemCutRate` and per-cut hours = `acres × stemsPerAcre / stemsPerHour`; bind those hours into `dailyLaborCycle` in `labor-system.ts#createLaborSystem` and refuse completion when bookedHours is 0.

**Positive regression:** A four-window cut books positive, capped hours and fatigue rises per cut.

**Negative regression:** A flower cut completes with zero booked hours; the test must fail after the fix.

## Regression scenarios

Positive: every forced guard returns a specific code and leaves state unchanged. Negative: a zero-hour cut is accepted; test must fail after F-01 lands.

## Audit frame

Seed `farmbench-audit-052`; ruleset `standard`; opening `buildStartingState(catalog) default opening, day 1 morning`; horizon 365 days / 1460 phase ticks. Runtime was not re-probed; see the evidence matrix.
