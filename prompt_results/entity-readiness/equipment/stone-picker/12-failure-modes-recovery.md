# Stage 12: Failure modes and recovery

**Stage verdict: Fully functional.** Evidence class **source-verified**; no runtime probe. Every forced guard returns a specific, non-destructive code and names a live enabling tool (one Low disclosure polish item, ST-HINT).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | all guard codes are registered in `tools/tool-codes.ts` and reachable through handlers |
| Reachable | PASS | guards read persisted state; caller labels cannot forge success |
| Executed | PASS | rejections happen before `applyEffects`/state mutation; Night pauses preserve the order |
| Effective | PASS | no cash mint, asset duplication or half-applied pass on rejection paths |
| Observable and recoverable | PASS | codes + enabling tools + notices; retry after the enabling action succeeds |
| Settled and durable | PASS | `assertStateInvariants` on post-invoke state and on tick |
| Repeatable and economical | NOT VERIFIED | no fixed-seed run |

## Forced guards (source-verified)

| Guard | Rejection code / behaviour | Enabling tool | Non-destructive evidence |
|---|---|---|---|
| Mud / saturated | wear ×2.5; `STONE_PICK_POOR_CONDITION` with compaction | `manage_work_windows` | `weatherWearMultiplier` (`machinery.ts` line 179); `crop-operations.ts` lines 2052–2101 |
| Frozen / untrafficable | `FROZEN_GROUND` pause, no wear on the freeze tick | `get_field_status` (notice text) | `machinery-system.ts` lines 295–304, 532–540, 626–636 |
| Forced override | ×1.5 wear, disclosed `trafficOverride` | none (deliberate) | `FORCED_WORK_WEAR_MULTIPLIER` line 173 |
| Missing/unqualified power unit | `IMPLEMENT_INCOMPATIBLE` (hp/capability), `MACHINE_OUT_OF_SERVICE`, `NO_OPERATOR`, `INSUFFICIENT_SKILL` | `configure_machine`, `manage_workforce`, `buy_machine` | `machineCapabilityVerdict` lines 565–610, 764–799; activation lines 273–523 |
| Dry tank | `FUEL_RESERVE_INSUFFICIENT` pre-flight; Night "machine refuel — tank dry" pause | `refuel` | `registry-work-order-activation.ts` lines 961–996; `machinery-system.ts` lines 511–517 |
| Grounded picker | `MACHINE_OUT_OF_SERVICE` with `grounded_until_serviced`; Night `MACHINE_GROUNDED` pause | `repair_machine`, `schedule_maintenance` | `resolveFleetBinding` lines 103–115; `machinery-system.ts` lines 638–648 |
| Overdue service | `DUE_SERVICE` / `SERVICE_NOT_DUE`; `SERVICE_DUE` notice | `schedule_maintenance` | `machinery-configure.ts` 129–139; `machinery.ts` 1644–1661; `machinery-system.ts` 2694–2711 |
| Cold start | `COLD_START_REFUSED` (summer diesel, freezing) | `refuel` | `machine-capability.ts` lines 270–288 |
| Below stone ceiling | `BELOW_STONE_CEILING` before order commit | (none in data; ST-HINT) | `registry-work-orders.ts` lines 951–963 |
| Rejected quote / sale | `INSUFFICIENT_CASH`, `PARTS_UNAVAILABLE`, `ALREADY_SETTLED`, `LEASED_MACHINE`, `SALE_REQUIRES_LIEN_RELEASE`, `MACHINE_IN_USE` | `borrow_operating_line`, `manage_shop`, `cancel_work_order`, `terminate_lease`, `release_lien` | `machinery-repair.ts` lines 121–445; `machinery.ts` 1478–1518 |
| Laid-up hitch | `MACHINE_LAID_UP` | `unlay_machine` | `resolveFleetBinding` 91–101; activation 1331–1341 |

## Trace summary

- **Registration/availability:** codes registered in `tools/tool-codes.ts` (e.g. `BELOW_STONE_CEILING` lines 200/737, `COLD_START_REFUSED` lines 177/732) so enabling-tool validation accepts them.
- **Handler → engine mutation:** every handler above returns `{state, code, data}` *before* `applyEffects`; order pauses use `pauseWorkOrder` with `pausedReason`/`pausedDay` so the order is preserved, not destroyed.
- **Scheduler/Night caller:** `createMachinerySystem` pauses and notifies; `scheduler/carry-over.ts` bounds retention and re-validates resume conditions (`setResumeConditions`, `resumeConditionsMet`, `autoResumeDecision`).
- **Persisted state/invariants:** unchanged state on rejection; `assertStateInvariants(nextState)` post-invoke (`dispatcher.ts` line 1620) and post-tick (`tick.ts` lines 109–118).
- **Observation/alert:** notices carry stable ids (`addNoticeOnce`) and mostly carry `enablingTool`; ST-HINT covers the few that do not.
- **Ledger/NAV settlement:** no posting on rejection; retries post once via idempotency keys/once-keys.

## Entity-specific checks

- No path mints cash, duplicates the asset, half-applies a pass, or strands a queued order — **PASS** by source inspection of guard-before-post ordering and idempotent replay (`buy_machine` replay marker lines 927–957; repair `ALREADY_SETTLED`; auction once-fee).
- `assertStateInvariants` holds across failure and retry — **PASS** (post-invoke + post-tick calls), subject to no runtime probe.

## Findings

- [ST-HINT](findings-and-fixes.md#st-hint--some-stone-picker-refusalsalerts-omit-an-explicit-enablingtool-field) — Low (disclosure polish only; guards themselves are specific and safe).

## Resolved since prior audit

- Post-call invariants and `BELOW_STONE_CEILING` refusal (prompt note) — resolved and verified here.
- `COMMON-08` explicit lay-up codes are reachable in recovery (`lay_up_machine` NO_COVERED_STORAGE/SHED_FAILED/SHED_FULL).

Back to the [pack index](README.md).
