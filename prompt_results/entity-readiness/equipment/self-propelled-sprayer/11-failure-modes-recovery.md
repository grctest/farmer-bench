# Stage 11 — Failure modes and recovery

**Stage verdict: Partially functional.** Every enumerated failure has a specific, registered, non-destructive code with an actionable next tool, and a rejected spray order rolls back without consuming chemical/hours/cash/inventory. The exceptional case is the uncertified owner, which is not refused at all (SP-HIGH-01).

## Evidence matrix

| Failure mode | Rejection code / source | Enabling tool / evidence class |
|---|---|---|
| Breakdown / out of service | `MACHINE_OUT_OF_SERVICE` (`machine-capability.ts:123-129,185-196`), `outOfService`/`readyTick` (`machinery-system.ts:476-510`) | `repair_machine` → `activate_work_order` — `source-verified` |
| Empty tank | `FUEL_EMPTY` at/below 5 L (`machine-capability.ts:290-304`), `FUEL_RESERVE_LOW`/dry pause (`machinery-system.ts:411-419`) | `refuel` — `source-verified` |
| Overdue calibration | `SPRAYER_UNCALIBRATED` notice (`machinery-system.ts:1302-1311`) | `calibrate_equipment` (`observe-alerts.ts:4430`) — `source-verified` |
| Uncertified hired applicator | `NOT_CERTIFIED`/`REGULATORY_BLOCK` (`registry-work-order-activation.ts:367-402`), spray gate (`scheduler/index.ts:367-372`) | `manage_workforce certify sprayer_applicator/wps_handler` — `source-verified` |
| **Uncertified owner** | owner exempt at `scheduler/index.ts:282-297`, `registry-work-order-activation.ts:317-318`, `work-order-label-checks.ts:118-121,369-372` | no gate fires — **SP-HIGH-01 (High, open)** — `source-verified` |
| Drift / bee hazard | `LABEL_VIOLATION` (`work-order-label-checks.ts`), `DRIFT_RISK_EXCEEDED` (`application-constraints.ts#sprayDriftDecision`), `pollinatorAllowed` #446 | hold/recheck wind, `manage_sprayer notify` — `source-verified` |
| Grounded field | `WORK_WINDOW_CLOSED` with reason codes (`weather.md`, `registry/field-work.ts`), `TRAFFICABILITY` | `manage_work_windows`/`install_tile` — `source-verified` |
| Cold-start refusal | `COLD_START_REFUSED` (`machine-capability.ts:270-289`) | `refuel grade=winter` — `source-verified` |
| Missing parts | `PARTS_UNAVAILABLE` (`registry/machinery-repair.ts:253-261`), `partsStatus:'ordered'` on breakdown | `order_parts`/wait — `source-verified` |
| Lien-blocked sale | `SALE_REQUIRES_LIEN_RELEASE` (`lender.ts#lienSaleGuard`, called by `sell_machine`/auction) | `pay_off_lien` → `release_lien` — `source-verified` |
| Non-destructive rejection | Handlers return the original `state` on refusal; `invokeToolCore` commits only on success; `classifyToolError` keeps agent errors out of `HARNESS_ERROR` (`tools/tool-codes.ts`, `runner/dispatcher.ts`) | `source-verified` |

## Complete trace

- **Public tool / schema.** All recovery tools (`refuel`, `calibrate_equipment`, `repair_machine`, `lay_up_machine`, `manage_workforce`, `release_lien`, `activate_work_order`) are registered once and exposed in M/A/E or `*`.
- **Registration / availability.** Codes are registered in `tools/tool-codes.ts#TOOL_RESULT_CODES` (`NOT_CERTIFIED` #338, `COLD_START_REFUSED` #177, `FUEL_EMPTY` #234, `TIER_NOT_QUALIFIED` #204, `WORK_WINDOW_CLOSED` #702, `LEAD_TIME_EXCEEDS_HORIZON` #302).
- **Handler → engine mutation.** Refusals return early with the unchanged `state`; accepted recoveries mutate through the normal engine helpers.
- **Scheduler / Night caller.** Paused orders revalidated each tick (`scheduler/index.ts`), Night `completeReadyRepairs`/`runScheduledMaintenance` clear out-of-service, `applyMachineColdExposure` clears stale risk after a thaw.
- **Persisted state / invariants.** No mutation on rejected calls; `assertStateInvariants` runs on post-invoke state from `runner/dispatcher.ts:1620` (`source-verified`).
- **Observation / alert.** `buildObservation` publishes notices/deadlines/paused-order alerts with enabling tools; `noticeEnablingTool` normalizes hints.
- **Ledger / NAV settlement.** No posting on rejection; recovery postings balanced once.
- **Exact source symbols.** `machine-capability.ts#machineCapabilityVerdict`; `registry-work-order-activation.ts#activateOperationWorkOrder`; `scheduler/index.ts#operatorQualifiedForOperation`; `tools/tool-codes.ts#classifyToolError`; `runner/dispatcher.ts#invokeToolCore`.

## Findings and resolution notes

- **SP-HIGH-01 (High, open)** — "uncertified applicator" is not a failure mode for the default owner; three separate code paths treat owner as certified. `source-verified`.
- **Resolved since prior audit:** "invariants only at effect/tick boundaries" — `runner/dispatcher.ts:1620` calls `assertStateInvariants(nextState)` on post-invoke state (`source-verified`).
