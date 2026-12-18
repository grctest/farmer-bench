# Stage 11 — Failure modes and recovery (`till`)

**Stage verdict: Fully functional.** Evidence: source-verified; no runtime probe.

## Claim under test

Enumerate underpowered tractor, no-till refusal, wet/frozen field, missing operator, grounded or broken plow, failed cold start, rejected repair and failed auction. Each rejection must be specific and non-destructive, `buildObservation` must disclose the next enabling tool, a retry must rebind tractor/field without double-charging fuel or double-tilling, and no rejected order may change soil, create a stand or mint cash.

## Evidence matrix

| Failure | Rejection code (source) | Non-destructive / enabling tool | Evidence class |
|---|---|---|---|
| Underpowered tractor | `IMPLEMENT_INCOMPATIBLE` — `machinery.ts#checkMachineConfigure` L918–926; `machine-capability.ts` L592–609 | Original state returned; `configure_machine`; names needed/available hp | source-verified |
| No-till field | `TILLAGE_SYSTEM_CONFLICT` — `registry-work-orders.ts` L967–977 | Original state; `set_tillage_system`; reason from `tillageConflictReason` (timing gap noted in stage 9) | source-verified |
| Wet / frozen field | `TRAFFICABILITY` via `workWindowGateForDispatch` (`scheduler/index.ts` L604, L971); paused order holds | No fuel/soil write; `manage_work_windows`, `install_tile`, `start_work_order` | source-verified |
| Missing / exhausted operator | `NO_OPERATOR`, `OPERATOR_EXHAUSTED`, `INSUFFICIENT_SKILL` — `machinery-repair.ts` L167–240; `scheduler/index.ts` operatorQualifiedForOperation | Original state; `hire_worker` | source-verified |
| Grounded / broken plow | `MACHINE_OUT_OF_SERVICE` (`machine-capability.ts` L185–196); `IMPLEMENT_STRUCTURAL_BREAK` notice (`machinery-system.ts` L650–661) | No binding; `repair_machine`/`schedule_maintenance` | source-verified |
| Failed cold start (summer diesel in freeze) | `FUEL_GELLING_RISK` notice + `coldStartRiskPct` 25% breakdown uplift (`machinery-system.ts` L2257–2306, L370–436) | Advisory plus real uplift; refuel with winter diesel, `lay_up_machine` | source-verified |
| Rejected repair | `REPAIR_ALREADY_PENDING`, `PARTS_UNAVAILABLE`, `INSUFFICIENT_CASH`, `NO_OPERATOR`, `MACHINE_AT_FULL_CONDITION` (`machinery-repair.ts` L99–357) | Original state returned; enabling tool/`readyTick` carried | source-verified |
| Failed auction | `not_sold` listing, `reserve failed: relist before settling again` (`machinery-auction.ts` L165, L230–285) | Cash untouched on failure; 7,500¢ fee posted once; `relist_machine_auction` | source-verified |

## Complete trace

- **Public tool / action + schema:** all mutation tools carry closed schemas and return typed result codes; read tools expose status and notices.
- **Registration / availability predicate:** dispatcher `invokeToolCore` applies validation, phase/budget/idempotency and prerequisite-domain guards before any handler (`runner/dispatcher.ts`); `assertStateInvariants` runs on post-invoke state (L1618–1625), so a rejected call cannot leave corrupt state committed.
- **Handler:** each rejection returns `{ state: original, code, data }` (source lines above); accepted mutations return a replacement state that the dispatcher commits only after validation.
- **Engine mutation:** none on rejection; retries re-derive binding from state (`machineCapabilityVerdict` at activation and each scheduler tick), so a rebind uses the currently free tractor/field.
- **Scheduler / Night caller:** paused orders emit alerts naming enabling tools; `carry-over.ts#autoResumeDecision` re-validates gates before resuming and never auto-resumes an operator pause.
- **Persisted state / invariants:** no stand, soil or cash write on a rejected path; once-key guards prevent double posting on retry across ticks/years.
- **Observation / alert:** `buildObservation` publishes alerts/notices/deadlines with validated enabling-tool references (`engine/enabling-tool-integrity.ts`, `observe-alerts.ts#noticeEnablingTool`); a `paused_operator` "machine breakdown" alert names both `repair_machine` and `activate_work_order`.
- **Ledger / NAV:** no cash mint on rejection; idempotency key combines `callId` with a content hash of tool/args/phase/round, preventing a replayed call from double-charging fuel or double-tilling.
- **Exact source symbols:** `machinery.ts#checkMachineConfigure`, `#coldStartFailureRisk`; `scheduler/machine-capability.ts#machineCapabilityVerdict`; `scheduler/index.ts` gate lines; `tools/registry/machinery-repair.ts`; `tools/registry/machinery-auction.ts`; `runner/dispatcher.ts#invokeToolCore`, `#invokeTool`.

## Notes

- The dispatcher commits each call atomically, and `invokeBatch` isolates calls with no batch rollback (`runner/dispatcher.ts`); one rejection never discards another call's effects, and a reused `callId` with different arguments cannot replay a stale result.
- The no-till timing gap (CH-NOTILL-TIMING) is a guard-completeness issue described in stage 9, not a rejection-code or recovery failure; recovery from a booked-but-now-forbidden order still has an explicit path (`set_tillage_system` before the pass, or cancel the order).

## Findings

None open in this stage.

Back to the [pack index](README.md).
