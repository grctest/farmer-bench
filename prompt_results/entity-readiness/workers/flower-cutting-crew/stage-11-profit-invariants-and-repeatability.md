# Stage 11: Profit, invariants and repeatability

## Claim under audit

Reconcile a seeded year of hiring, per-cut wages, overtime, PPE, filings and penalties against four graded bunch cuts, then repeat to prove crew state persists.

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `runTick` / invariants | source-verified | `runTick()` advances the clock, runs the 16 systems in `CANONICAL_SYSTEM_ORDER` and asserts invariants (`tick.ts:64-96`); `createStandardSystems` includes `createLaborSystem` and `createFinanceSystem` (`systems.ts:165-224`). |
| Persistence | source-verified | worker fatigue/skill/reliability, cut count and task seams persist in state and are re-validated by `assertStateInvariants` each tick. |
| Economics | source-verified | `scoreFarmRun` sees wage/owner-labour costs through the ledger; no flower-specific profit bucket. |
| Prompt expectation | source-verified | The prompt states the current source has no flower-cutting specialty and no per-cut crew booking; both are confirmed source-verified. |
| Runtime probe status | not-probed | No fixed-seed public-dispatcher probe was run (no explicit operator authorization); all runtime-success claims are not re-probed. |

## End-to-end trace

| Gate | Public tool / schema | Registration & availability | Handler → engine mutation | Scheduler / Night caller | Persisted state & invariant | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Repeat | same tool set both seasons | registry immutable | generic labor/finance Night passes run every day | 16-system tick | worker/cut state survives year boundary | observation refreshed | net margin includes wage costs | `tick.ts#runTick`, `labor-system.ts#createLaborSystem` | source-verified |

## Verdict

**Technical support: not functional** — the core crewed cut has no specialty and no per-cut hours. **Economics: not verifiable** — no fixed-seed 365-day cut-season probe was run, and owner labour is currently costed at zero, so net margin is not a valid basis for crew profitability.

## Findings raised by this stage

### F-01 — Critical — A flower cut books no per-cut hours and has no cut-rate derivation

No `stemCutRate`/cut-rate symbol exists anywhere in `src/farmbench` (repository-wide search returned none). `applyFlowerHarvestCompletion` (`crop-completion.ts:1250-1427`) derives bunches from `biologicalYieldPerAcre × field.acres` and persists grade/bunches but never charges hours; the only live hour path is the generic `HOURS_PER_ORDER_PHASE_TICK=2` in `labor-system.ts:746` plus `dailyLaborCycle(worker, bookedHours)` at `:880-898`. A cut can therefore complete with zero flower-specific hours, so skill/fatigue/PPE do not govern whether the cut happens.

**Fix:** Add a `flower_cut` work-order operation with `stemCutRate` and per-cut hours = `acres × stemsPerAcre / stemsPerHour`; bind those hours into `dailyLaborCycle` in `labor-system.ts#createLaborSystem` and refuse completion when bookedHours is 0.

**Positive regression:** A four-window cut books positive, capped hours and fatigue rises per cut.

**Negative regression:** A flower cut completes with zero booked hours; the test must fail after the fix.

### F-03 — High — Owner labour is posted at zero hours at Night

`labor-system.ts:835-840` resets the owner worker's `payAccruedCents` to 0 and sets `lastSettledPayCents = ownerLaborCostCents(0)`. The only live call to `ownerLaborCostCents` passes zero, so owner cutting time is silently free at the Night settlement even though `ownerLaborCostCents(hours)` exists (`labor.ts:414`) and `HOURS_PER_ORDER_PHASE_TICK`/`operatorHoursWorkedOnDay` are available at `:746,883-889`.

**Fix:** Pass `operatorHoursWorkedOnDay(...)` (or the new per-cut booked hours) into `ownerLaborCostCents` at `labor-system.ts:839` and post the result through `postLedgerEntry`.

**Positive regression:** An owner-only flower cut produces a positive owner-labour cost in the ledger and net margin.

**Negative regression:** Owner cut hours produce zero cost; the test must fail after the fix.

## Regression scenarios

Positive: four cut windows produce four booked hour charges and a positive owner-labour cost. Negative: no hour charges and zero owner cost; test must fail after F-01/F-03 land.

## Audit frame

Seed `farmbench-audit-052`; ruleset `standard`; opening `buildStartingState(catalog) default opening, day 1 morning`; horizon 365 days / 1460 phase ticks. Runtime was not re-probed; see the evidence matrix.
