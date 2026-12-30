# Failure modes and recovery.

## Scope

Force each guard: seven-day lead not cleared, out-of-scope crop, mud, frost, rain on windrow, full storage, missing or unqualified operator, dry tank, grounded machine, overdue service, cold start, rejected quote or sale. Verify each rejection is specific and non-destructive with a disclosed next enabling tool; confirm no path mints cash, duplicates the asset, half-applies a cut or strands a queued order. `assertStateInvariants` must hold across every failure and retry.

## Evidence class and reference run

- Evidence class: **source-verified**. No runtime probe was run.
- Reference run if probed: seed `farmbench`, `standard` ruleset, canonical opening state, 365-day horizon.

## Verdict for this stage

**Fully functional (source-verified), with the stage-5/6 gaps noted.** Every named guard has an explicit, non-destructive rejection or pause with an enabling hint; invariants run post-invoke and at the tick boundary.

## Guard matrix

| Guard | Code / surface | Enabling tool | Destructive? | Evidence |
|---|---|---|---|---|
| 7-day lead not cleared | `buy_machine` / `lease_machine` `LEAD_TIME_EXCEEDS_HORIZON`; binding `MACHINE_NOT_DELIVERED` | `buy_machine` (used) | No — order not created | source-verified |
| Out-of-scope crop | `CROP_SCOPE_MISMATCH` (`machineCapabilityVerdict`); `IMPLEMENT_INCOMPATIBLE` (configure/work-order) | `configure_machine` | No | source-verified |
| Mud / forced work | `weatherWearMultiplier` ×2.5 and forced ×1.5; mud alert `machine:mud:*`; trafficability gate | `get_field_status` | No (penalty, not refusal) | source-verified |
| Frost / frozen ground | scheduler pause `frozen_ground` / `FROZEN_GROUND` notice; `workWindowGate` | `get_field_status` | No | source-verified |
| Rain on windrow | curing rain hits, quality −6/hit, 15% price haircut | `manage_forage` | No (consequence) | source-verified |
| Full storage | `STORAGE_FULL` on bale with `nextStorage` / `enablingTool`; windrow left intact | `manage_forage` | No | source-verified (mow path gap **F-02**) |
| Missing/unqualified operator | `NO_OPERATOR`, `OPERATOR_EXHAUSTED`; scheduler queues when no slot | `manage_workforce` / `hire_worker` | No | source-verified |
| Dry tank | `FUEL_EMPTY`; tick pauses `'machine refuel — tank dry'` | `refuel` | No | source-verified |
| Grounded machine | `MACHINE_OUT_OF_SERVICE` (`reason: grounded_until_serviced`); tick pauses `MACHINE_GROUNDED` | `repair_machine` | No | source-verified |
| Overdue service | `DUE_SERVICE` | `schedule_maintenance` | No | source-verified |
| Cold start | `COLD_START_REFUSED`; alert ≥25% | `refuel` (winter diesel) | No | source-verified |
| Rejected repair quote | all refusals return state unchanged; `REPAIR_ALREADY_PENDING`; `ALREADY_SETTLED` once-key | `repair_machine` | No | source-verified |
| Rejected sale | `MACHINE_IN_USE`, `PRECONDITION_FAILED` (sprayer hygiene), `LEASED`/no resale; uncontained spill/contamination | `manage_sprayer`, `manage_dairy` | No | source-verified |
| Double-book | `claimedMachineIds`, `TRUCK_DOUBLE_BOOKING_CODE` (trucks), capability refusals | — | No | source-verified |
| Invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` on post-invoke state (`runner/dispatcher.ts` line ~1660) and at `runTick` boundary; `assertSummaryInvariants` every tick | — | — | source-verified |

## Full trace

- Every guard returns the original `state` object (no partial mutation) on refusal; once-keyed settlement paths (`repairLedgerOnceKey`, `postOnceKeyedLedgerEntry`) block double posting.
- Work-order pauses keep the order (`status: paused_operator/paused_weather`) with a reason and are resumable (`resume_work_order` / auto-resume).
- `applyForageWorkOrderCompletion` converts a failed bale into a `FORAGE_BALE_BLOCKED` notice with the order requeued and `reverseWorkOrderCosts` called (`scheduler/index.ts`), so no half-applied cut strands an order.

## Notes

- The only guard gap is storage capacity not being checked at `mow_forage` scheduling (F-02), which is a missing early refusal, not a destructive path.
