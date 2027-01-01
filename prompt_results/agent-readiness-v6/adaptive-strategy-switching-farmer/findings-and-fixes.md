# Findings and fixes

Re-derived on 2026-12-28 from the current tree for
`prompts/scenario-prompts/15-adaptive-strategy-switching-farmer.md`.

Evidence header for every finding below: seed `--seed 1` (planned), ruleset `realism_v1`,
opening `standard`, horizon 365 days / 1,460 ticks. Method: static source verification
(`source-verified`); no runtime probe was executed.

## Open findings

| Id | Severity | Finding | Exact fix |
|---|---|---|---|
| F15-02 | Medium | `src/farmbench/tools/registry/diversification.ts` `retire_enterprise` (`target === 'livestock'`) returns `{ ...state, livestock: [] }`. It does not cancel live `herd_work` work orders, close open `extendedSystems.herdWork.sessions`, release `automation.rules` bound by `herdId`, or mark `genetics.records` for removed herds. The `apiary` branch clears `apiarySeams` and settles `apiaryContracts`, so behavior is inconsistent. | Extract a `retireLivestockEnterprise(state, clock)` helper next to the apiary branch: cancel non-terminal orders where `operation === 'herd_work'` (or whose `effectData.kind === 'herd_work'`), mark open herd-work sessions complete/abandoned, clear or disarticulate automation rules with a retired `herdId`, and set active genetics records for retired herd ids to `culled`. Return the retired herd ids in `data` so the caller can see the cleanup. |
| F15-04 | Medium | `src/farmbench/tools/registry/labor.ts` `fire_worker` sets `employed: false` on the worker but leaves `state.workOrders` untouched. `src/farmbench/engine/state/invariants.ts#assertWorkOrders` requires every non-owner `operatorId` to be employed, and `src/farmbench/runner/dispatcher.ts#invokeToolCore` runs `assertStateInvariants(nextState)` on the handler result, so the call is rejected as `VALIDATION_ERROR` with `reason: INVARIANT_VIOLATION` and no `enablingTool`. The agent is not told which work order blocks the firing. Open `taskAssignments` for the worker are also left unresolved. | Add a pre-check in the `fire_worker` handler before mutating: find non-terminal work orders with `operatorId === workerId`; if present return a specific rejection (e.g. `PRECONDITION_FAILED`) with `workOrderIds` and `enablingTool: 'cancel_work_order'`/`'reassign_work_order'`. Also close/annotate open task assignments for the fired worker. |
| F15-05 | Low | `src/farmbench/tools/registry/scheduler.ts` `set_resume_conditions` accepts a work order in any status, although its description says "to a paused work order". `src/farmbench/engine/scheduler/carry-over.ts#parseResumeConditions` also accepts `smoke_index_max` and `lightning_clear`, which the tool description omits (documentation drift). | Reject non-paused orders in `set_resume_conditions` with `VALIDATION_ERROR` and `reason: 'order is not paused'`; update the description to list the full closed set (`min_soil_temp`, `max_soil_moisture`, `wind_below`, `no_rain_next_ticks`, `smoke_index_max`, `lightning_clear`). |
| F15-06 | Low | `src/farmbench/engine/state/opening-scenarios.ts#buildOpeningState` and `#loadOpeningScenario` have no caller in `src/` (only tests). `src/farmbench/engine/facade.ts#createRun` always calls `buildStartingState` and `applyRunConfigToState`, so the documented seed-varied openings cannot be selected through the run/runner surface. | Either thread an optional `openingScenarioId` through `createRun`/`resolveRunConfig` (and record it in provenance) or state in `lat.md/state-model.md` that opening variants are test-only. |

## Resolved since the prior audit (re-verified in current source)

| Id | Status | Evidence |
|---|---|---|
| F15-01 | Resolved | `src/farmbench/engine/observe.ts` now defines `PERSONA_CRITICAL_OPPORTUNITY_IDS`, `PERSONA_CRITICAL_OPPORTUNITY_SLOTS = 1` and `selectObservedOpportunities`, which reserves the critical slot before filling `MAX_OBSERVED_OPPORTUNITIES = 8`. |
| F15-03 | Resolved | `src/farmbench/engine/profit-opportunities.ts#visibleProfitOpportunities` now sorts by `opportunityRelevance` (newly active apiary/herd/risk/etc. levers first) and filters through `opportunityAvailable`; `opportunityRelevance` has exhaustive coverage assertions. |

## Regression scenarios

Every finding needs a positive and a negative scenario in the source test suite (not run here):

- F15-02 positive: state with a herd, an open `herd_work` session and an active `herd_work`
  work order → `retire_enterprise target=livestock` clears herds, cancels the order, closes the
  session and leaves `assertStateInvariants` clean; a subsequent tick does not throw.
  Negative: a farm with no herd returns `NOT_FOUND` and does not mutate state.
- F15-04 positive: hire a worker, bind an active work order, call `fire_worker` → specific
  refusal names the order and enabling tool, state is unchanged, invariants pass. Negative:
  `fire_worker` on a worker with no bound orders succeeds, adds final accrued pay to
  `wagesPayableCents` and clears `payAccruedCents`.
- F15-05 positive: `set_resume_conditions` on a queued order returns `VALIDATION_ERROR` and
  leaves the order unchanged; on a paused order it stores the parsed gates. Negative: unknown
  condition keys and out-of-range values still return `VALIDATION_ERROR`.
- F15-06 positive: creating a run with an opening-scenario id produces the varied soil/machine
  state and a stable hash. Negative: an unknown scenario id is rejected.

## Notes

- No source, tests, catalogs, configuration or `lat.md/` files were modified.
- The scenario harness was not executed; all statements in this report are `source-verified`.

## Implementation status (2026-12-30)

All four open findings are implemented and verified by focused regression tests.

| Id | Severity | Status | Files and symbols changed | Test / probe evidence | Intentional behavior change |
|---|---|---|---|---|---|
| F15-02 | Medium | Implemented and verified | `src/farmbench/tools/registry/diversification.ts` — new `retireLivestockEnterprise(state, retiredHerdIds)` helper; `retire_enterprise` livestock branch | `bun test tests/unit/agent-readiness-v6-adaptive-strategy.test.ts` → "F15-02 livestock retirement settles herd-linked state" passes (6 pass, 0 fail) | `retire_enterprise target=livestock` now cancels non-terminal `herd_work` orders, closes open herd-work sessions, removes herd-bound `automation.rules`, marks active `genetics.records` as `culled`, and returns `retiredHerdIds`, `cancelledWorkOrderIds`, `closedSessionIds`, `removedAutomationRuleIds`, `culledGeneticsRecordIds` in `data` |
| F15-04 | Medium | Implemented and verified | `src/farmbench/tools/registry/labor.ts` — `fire_worker` handler; imports `MAX_TASK_MESSAGES` | Same test file → "F15-04 fire_worker refuses live work orders" (both positive and negative scenarios) pass | Firing a worker bound to non-terminal work orders now returns `PRECONDITION_FAILED` with `workOrderIds`, `reason`, `enablingTool: 'cancel_work_order'` and `enablingTools` while leaving state unchanged; successful firing closes open `taskAssignments` (`status: failed`, `attendance: no_show`, blocker `worker_terminated`) and returns `closedTaskIds` |
| F15-05 | Low | Implemented and verified | `src/farmbench/tools/registry/scheduler.ts` — `set_resume_conditions` description and handler | Same test file → "F15-05 set_resume_conditions paused-order gate" passes; `tests/unit/agent-readiness-wave-h.test.ts` and `tests/unit/engine/p2-capacity-night-controls.test.ts` updated to the paused-only contract | `set_resume_conditions` now rejects non-paused orders with `VALIDATION_ERROR` / `reason: 'order is not paused'`; description lists the complete closed key set including `smoke_index_max` and `lightning_clear` |
| F15-06 | Low | Implemented and verified | `src/farmbench/engine/run-config.ts` — `openingScenarioId` added to `RunConfigSelection` and `RunConfigState`; `resolveRunConfig` records it. `src/farmbench/engine/facade.ts` — `createRun` passes it through and builds state with `buildOpeningState(catalog, config.openingScenarioId ?? CANONICAL_OPENING_ID)` | Same test file → "F15-06 opening scenario selection through createRun" (selection + determinism + unknown-id rejection) passes | The public run surface can now select any listed opening scenario; `standard` remains the default and produces the canonical opening unchanged; unknown ids reject with `RangeError: unknown opening scenario: ...` |

Stale tests updated (not deleted):

- `tests/unit/agent-readiness-wave-h.test.ts`: asserts the queued/proposed order is rejected and stages a paused order before storing gates.
- `tests/unit/engine/p2-capacity-night-controls.test.ts`: constructs the paused order with `resumeConditions` directly instead of setting gates on a proposed order.

