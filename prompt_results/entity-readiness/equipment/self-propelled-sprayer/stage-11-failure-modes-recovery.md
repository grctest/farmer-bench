# Stage 11 — Failure modes and recovery

**Stage verdict: Partially functional** (source-verified; runtime not re-probed).

Every named sprayer failure has a specific non-destructive rejection code and an actionable next tool at the engine/tool layer, and a rejected spray order leaves chemical, hours, cash and inventory untouched. Two recovery disclosures are weak: `SPRAYER_UNCALIBRATED` (and several other machine notices) carry no `enablingTool`, so they are passive in observation (F-05), and the bee-hazard/pollinator hard rejection is not reachable in `standard` (F-11).

## Failure/recovery matrix

| Failure | Rejection code (exact) | Non-destructive? | Next tool | Source | Class |
|---|---|---|---|---|---|
| Breakdown / grounded | `MACHINE_OUT_OF_SERVICE` (`grounded_until_serviced`), `MACHINE_BREAKDOWN` notice | Yes — binding refused before state change | `repair_machine`, then `activate_work_order` | `tools/registry-work-order-activation.ts:113-128`; `engine/observe-alerts.ts:1499` | source-verified |
| Empty tank / reserve | `dry` tank draw, `FUEL_RESERVE_LOW`, paused reason `machine refuel — tank dry` | Yes — tank floors at 5 L, order paused not failed | `refuel` | `engine/machinery.ts#fuelBurnAgainstReserve:912`; `engine/machinery-system.ts:276-288, 923-951` | source-verified |
| Overdue calibration | `SPRAYER_UNCALIBRATED` notice + `crop_protection` waste | Yes — waste posts, pass still runs | `calibrate_equipment` (not disclosed by notice) | `engine/machinery-system.ts:645-689`; `engine/observe-alerts.ts:1495-1547` | source-verified |
| Uncertified applicator | `NOT_CERTIFIED` (`required: 'sprayer_applicator'`), `REGULATORY_BLOCK` for WPS | Yes — activation refused before state change | hire/train worker with certs | `tools/registry-work-order-activation.ts:216-252` | source-verified |
| Drift / bee hazard | `LABEL_VIOLATION` for blocking PHI/REI/PLANT_BACK/BUFFER; pollutant & bee cuts recorded as violations + efficacy cut in `standard` | Yes — creation refused on blocking cuts; priced otherwise | `get_spray_stop_status`, `manage_sprayer`, `hire_contractor` fallback (see F-03) | `tools/work-order-label-checks.ts:240-265`; `engine/crop-operations.ts:578-635` | source-verified |
| Grounded field | `FIELD_NOT_TRACTORABLE`-family code from `workWindowGate`, or pause reason `field not trafficable` | Yes — order paused/creation refused | `manage_work_windows`, `trafficOverride`, wait | `tools/registry-work-orders.ts:214-235`; `engine/scheduler/index.ts:549-565` | source-verified |
| Cold-start refusal | `coldStartRiskPct` 0.25, `FUEL_GELLING_RISK` / `MACHINE_COLD_EXPOSURE` notices | Condition loss applies once/night; not a hard refusal | `refuel grade:'winter'`, `lay_up_machine` | `engine/machinery.ts#coldStartFailureRisk:997`; `engine/machinery-system.ts:867-917, 1064-1136` | source-verified |
| Missing parts | `PARTS_UNAVAILABLE` (yard), `partsStatus:'ordered'` + peak delay (dealer) | Yes — handler refuses before posting | `manage_shop` / order spare-parts lot | `tools/registry/machinery-repair.ts:119-132`; `engine/machinery.ts#repairPartsDelayDays:540` | source-verified |
| Lien-blocked sale | `SALE_REQUIRES_LIEN_RELEASE` with `enablingTool:'release_lien'` | Yes — sale refused, `withCovenantMarker` stamped | `release_lien` | `tools/registry/machinery.ts:526-540`; `tools/registry/machinery-auction.ts:158-173` | source-verified |

## Evidence matrix (common gates)

| Gate | Evidence | Source | Class | Result |
|---|---|---|---|---|
| Exposed | All rejection codes are registered via `isKnownToolCode`/`CANONICAL_TOOL_ERROR_CODES`; domain codes map to `status:'rejected'` | `tools/tool-codes.ts:302, 551`; `tools/registry-types.ts#toolStatusForCode:334-352` | source-verified | Pass |
| Reachable | Guards run at creation and activation before any mutation; batch failure restores a session snapshot | `tools/registry-work-orders.ts:893-1173`; `tools/registry-work-order-activation.ts:98-252`; `runner/dispatcher.ts#invokeBatch:1586-1618` | source-verified | Pass |
| Executed | Throw path classified by `classifyToolError`; handler codes narrowed by `requireToolResultCode` | `runner/dispatcher.ts:1384-1421`; `core/errors.ts#classifyToolError` | source-verified | Pass |
| Effective | Paused orders carry reason + enabling tools; `MACHINE_BREAKDOWN` alert names both repair and activation | `engine/observe-alerts.ts:1499`; `engine/observe-views.ts:2212-2236` | source-verified | Partial |
| Observable/recoverable | Notice enabling map omits `SPRAYER_UNCALIBRATED`, `FUEL_RESERVE_LOW`, `MACHINE_COLD_EXPOSURE`, `MACHINE_DELIVERED`, `REPAIR_COMPLETED` | `engine/observe-alerts.ts:1495-1547` | source-verified | Fail for those codes (F-05) |
| Settled/durable | Rejected handler returns `{state, code, ...}` unchanged; dispatcher commits only `code === 'OK'` state; batch rollback restores mutable session | `runner/dispatcher.ts:1439-1459, 1586-1618` | source-verified | Pass |
| Repeatable/economical | Retry uses content-addressed idempotency key; a rejected call is not cached as success | `runner/dispatcher.ts#idempotencyKey:775-793`, `:1384-1421` | source-verified | Pass |

## Complete trace

- **Public tool/action + exact schema.** As stages 2–10. The recovery tools are `refuel`, `calibrate_equipment`, `repair_machine`, `lay_up_machine`, `configure_machine`, `activate_work_order`, `hire_contractor`, `release_lien`, `manage_work_windows`, `manage_shop`.
- **Registration / availability predicate.** Single registrations; `activate_work_order` in scheduler domain; machinery recovery tools in machinery domain; `hire_contractor` gated by `externalLaborAllowed`.
- **Handler.** Failure early-returns listed in the matrix; `maybeActivateCropWorkOrder` converts a failed activation into a `QUEUED` result with `queuedReason` and `enablingTool: 'activate_work_order'` (`tools/registry-work-orders.ts:1514-1532`) rather than charging a `proposed` no-op.
- **Engine mutation.** None on rejection paths (handlers return their input `state` object); `withCovenantMarker` is a deliberate non-cash marker on lien-blocked sale (`tools/registry/machinery.ts:532`). Breakdown/fuel-dry paths mutate machine and work-order state only through the normal machinery system.
- **Scheduler/Night caller.** `runScheduler` re-validates every bound operator and machine on each tick and pauses instead of progressing (`engine/scheduler/index.ts:475-586`); Night resume plan re-validates gates with engine-derived observations (`:1477-1499`).
- **Persisted state + invariants.** `pausedReason`, `pausedDay`, `pausedYearIndex`, `resumeConditions` persist; `assertStateInvariants` holds after `runScheduler` (`:884`).
- **Observation/alert.** `NOTICE_TOOL_BY_CODE` maps only a subset of machine notice codes to enabling tools (`engine/observe-alerts.ts:1495-1547`), so several recovery notices are passive and can be dropped under the notice cap (`engine/observe-views.ts:2231-2237`).
- **Ledger/NAV settlement.** No posting on rejection; batch rollback also restores store writes/transcript tail (`runner/dispatcher.ts:1614-1617`).
- **Exact source symbols.** `tools/registry-work-orders.ts#createSprayWorkOrder:893`, `#maybeActivateCropWorkOrder:1453`; `tools/registry-work-order-activation.ts:98-252`; `tools/registry/machinery-repair.ts:119-132`; `tools/registry/machinery-auction.ts:158-173`; `runner/dispatcher.ts#invokeBatch:1557`; `engine/observe-alerts.ts#NOTICE_TOOL_BY_CODE:1495`.
- **Evidence class.** **source-verified**. No **runtime-probed** claim; therefore "cannot crash the harness" is supported by the typed error-classification structure, not by an executed probe.

## Notes / caveats

- Bee/pollinator hazard is a priced violation in `standard`; a *hard rejection* exists only in strict zoned mode and `strict`/`strictLabelMode` are not in the `spray_field` provider schema (F-11).
- The contractor spray "fallback" fails safe in the sense that it does not apply chemical for free — it applies nothing (F-03). The safe and useful fallback would be a real crop-protection effect.
