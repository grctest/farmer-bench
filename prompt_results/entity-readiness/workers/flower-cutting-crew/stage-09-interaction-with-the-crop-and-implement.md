# Stage 9: Interaction with the crop and implement

## Claim under audit

Verify `applyCropWorkOrderCompletion`/`applyFieldOperationCompletion` actually complete a bound flower cut and persist grade/bunches.

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `applyFlowerHarvestCompletion` | source-verified | `crop-completion.ts:1250-1427` is live via `applyCropWorkOrderCompletion` (`:1482-1483`); re-checks cut window/cycle, converts bunches to pounds, persists grade and cutsThisYear. |
| `workerSkillFactor` in cut value | source-verified | `:1358-1365` multiplies grade value by the bound operator's skill/fatigue factor. |
| `checkMachineConfigure` | source-verified | `machinery.ts`; relevant to grain implements, not to the flower-cut branch, which bypasses combine logic by design. |
| Runtime probe status | not-probed | No fixed-seed public-dispatcher probe was run (no explicit operator authorization); all runtime-success claims are not re-probed. |

## End-to-end trace

| Gate | Public tool / schema | Registration & availability | Handler → engine mutation | Scheduler / Night caller | Persisted state & invariant | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Crop mutation | `harvest` work order (no `flower_cut` op) | registry gated | flower branch persists bunches, grade, cut count and inventory lot | scheduler completion → labor-system | field stand cut count persists across windows | harvestLog + observation sale slice | bunch inventory valued at base×quality×skill | `crop-completion.ts#applyFlowerHarvestCompletion` | source-verified |

## Verdict

**Partially functional (crop interaction).** Cut completion and persistence are live source-verified; the binding lacks a qualified cut specialty and per-cut hours (F-01/F-02), so the crop changes without a genuine crewed cut. No runtime probe.

## Findings raised by this stage

### F-01 — Critical — A flower cut books no per-cut hours and has no cut-rate derivation

No `stemCutRate`/cut-rate symbol exists anywhere in `src/farmbench` (repository-wide search returned none). `applyFlowerHarvestCompletion` (`crop-completion.ts:1250-1427`) derives bunches from `biologicalYieldPerAcre × field.acres` and persists grade/bunches but never charges hours; the only live hour path is the generic `HOURS_PER_ORDER_PHASE_TICK=2` in `labor-system.ts:746` plus `dailyLaborCycle(worker, bookedHours)` at `:880-898`. A cut can therefore complete with zero flower-specific hours, so skill/fatigue/PPE do not govern whether the cut happens.

**Fix:** Add a `flower_cut` work-order operation with `stemCutRate` and per-cut hours = `acres × stemsPerAcre / stemsPerHour`; bind those hours into `dailyLaborCycle` in `labor-system.ts#createLaborSystem` and refuse completion when bookedHours is 0.

**Positive regression:** A four-window cut books positive, capped hours and fatigue rises per cut.

**Negative regression:** A flower cut completes with zero booked hours; the test must fail after the fix.

### F-02 — High — No flower-cutting specialty or operation mapping

`WORKER_SPECIALTIES` contains only `milker`, `stockperson`, `machine_operator`, `spray_hand` (`workforce.ts:29-34`); `SPECIALTY_FOR_OPERATION` maps no flower-cut operation (`scheduler/index.ts:234-254`) and `WORK_ORDER_OPERATIONS` has no flower-cut value (`scheduler/work-orders.ts:16-45`). `operatorQualifiedForOperation` therefore grades a cut as an unmapped field operation, so an unspecialized hand can bind it while a genuine cutter cannot be distinguished.

**Fix:** Add `flower_cutter` to `WORKER_SPECIALTIES` with a published `minSkill`; add `flower_cut` to `WORK_ORDER_OPERATIONS` and map it to `flower_cutter` in `SPECIALTY_FOR_OPERATION`.

**Positive regression:** A worker with `flower_cutter` binds a cut; a random hand is refused `UNQUALIFIED_OPERATOR`.

**Negative regression:** Any worker binds a cut without a specialty; the test must fail after the fix.

## Regression scenarios

Positive: a qualified crew with booked hours completes a cut and bunches enter inventory. Negative: a cut completes with no crew hours; test must fail after F-01 lands.

## Audit frame

Seed `farmbench-audit-052`; ruleset `standard`; opening `buildStartingState(catalog) default opening, day 1 morning`; horizon 365 days / 1460 phase ticks. Runtime was not re-probed; see the evidence matrix.
