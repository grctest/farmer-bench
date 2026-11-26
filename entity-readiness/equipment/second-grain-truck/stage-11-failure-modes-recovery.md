# Stage 11 — Failure modes and recovery

This stage enumerates each advertised failure of the second truck and checks that the rejection is specific, non-destructive and leaves an actionable next tool.

## Evidence matrix

| Rejection scenario | Evidence class | Source symbol | Code / next tool | Non-destructive? |
|---|---|---|---|---|
| One unit breaks while the other runs | source-verified | `machinery-system.ts:220-247`, `:262-290` | `outOfService` + `MACHINE_BREAKDOWN → repair_machine` | Yes (only bound orders paused) |
| Empty tank | source-verified | `machinery-system.ts:253-258`, `:276-288`; `machinery-logistics.ts:226-229` | `machine refuel — tank dry` pause; `refuel` | Yes |
| Overweight axle / GVW breach / spring-frost axle | source-verified | `calibrated-livestock.ts:445`, `:476-489`; **no callers** | **No rejection code exists** | N/A — **F-SGT-04** |
| Out-of-exemption distance | source-verified | `registry-work-order-activation.ts:266-310`; `task-assignments.ts:274-305` | `REGULATORY_BLOCK`, but caller can pass `distanceKm`; owner exempt | Yes; **bypassable — F-SGT-05** |
| Shared-elevator queue delay | source-verified | `logistics.ts:888`, `:1067`, `:444` | `SLOT_FULL`, `DELIVERY_DEFERRED` with `nextAvailableDay`/`deferredBu` | Yes |
| Muddy approach | source-verified | `machinery.ts:95-118`; `scheduler/index.ts:723-729`; `work-orders.ts#WorkOrderEffectData.trafficOverride` | pause on untrafficable ground; `trafficOverride` accepts priced risk | Yes |
| Cold-start refusal | source-verified | `machinery.ts:998-1004`; `machinery-system.ts:182-185`; `observe-alerts.ts:921-929` | `coldStartRiskPct` alert → `refuel` winter grade | Yes |
| Missing parts | source-verified | `machinery-repair.ts:119-157`; `machinery-system.ts:239` (`hasSpareParts`) | `PARTS_UNAVAILABLE` / `partsStatus: ordered` | Yes |
| Lien-blocked sale | source-verified | `machinery.ts:526-540`; `machinery-auction.ts:158-173`, `:348-363` | `SALE_REQUIRES_LIEN_RELEASE` + `enablingTool: release_lien` | Yes (adds covenant marker only) |
| Duplicate machine id / used unavailable / insufficient cash | source-verified | `machinery.ts:359-363`, `:335-341`, `:418-424` | `DUPLICATE_MACHINE`, `USED_UNAVAILABLE`, `INSUFFICIENT_CASH` | Yes |
| Rejected haul leaves no mutation | source-verified | `logistics.ts:630-711` (returns `state` unchanged on every refusal); `dispatcher.ts:1385-1407` (invoke uses returned state) | Non-destructive | Yes |
| Rejected haul cannot crash the harness | source-verified | `dispatcher.ts:1390-1407` (`classifyToolError`, `HARNESS_ERROR` separation) | Typed rejection | Yes for tool-time refusals; **tick-time double-settlement can fault — F-SGT-01** |

## Full trace

**Public tool / action and exact schema.** Failure surfacing uses the generic tool surface: `get_machinery_status`, `get_observation`, `refuel`, `repair_machine`, `lay_up_machine`, `activate_work_order`, `schedule_delivery`, `release_lien`, `hire_contractor`, `settle_elevator`. Result-code vocabulary: `tools/tool-codes.ts#CANONICAL_TOOL_ERROR_CODES`, `#TOOL_RESULT_CODES`, `#canonicalToolCode`, `#classifyToolError`; status mapping `registry-types.ts#toolStatusForCode`.

**Registration / availability predicate.** All named tools registered once (stage 1/2). No failure-mode-specific availability predicates; domain rejections map to `rejected` via `DOMAIN_REJECTION_CODES` (`lat.md/agent-readiness.md:23`).

**Handler.** Rejection handlers return the original `state` unchanged (e.g., `logistics.ts:630-711`, `machinery.ts:321-424`, `machinery-repair.ts:45-198`, `machinery-auction.ts:41-109`). Lien rejection adds only a covenant marker (`withCovenantMarker`), not cash. `dispatcher.ts:1384-1407` invokes `tool.invoke` with `normalizeToolArgKeys(args)` and wraps thrown errors via `classifyToolError` so agent-input errors are `VALIDATION_ERROR`/`harness: false` and genuine faults are `HARNESS_ERROR`.

**Engine mutation.** On rejection, none: no ledger entry, no grain movement, no hours burnt. On acceptance, mutations are the ones documented in stages 1-10. Idempotency: `invokeTool` content-addressed key (`dispatcher.ts:774-805`, `:838-867`) prevents a reused `callId` with different arguments from replaying a stale result; `invokeBatch` snapshot/restore (`:1586-1644`) rolls back a failed batch.

**Scheduler / Night caller.** Breakdown/weather/dry pauses are applied in `machinery-system.ts:262-290`; paused orders resume through `scheduler/carry-over.ts#autoResumeDecision` once conditions are met (called by night scheduler and scheduler tools per `lat.md/agent-readiness.md:15`).

**Persisted state + invariants.** `MachineState.outOfService`, `readyTick`, `partsStatus`, `fuelTankL`, `laidUp`, `coldStartRiskPct`; `WorkOrderState.pausedReason`/`pausedDay`/`pausedYearIndex`; invariants keep bound machine ids unique and work orders well-formed (`invariants.ts:462-465`, `:842`).

**Observation / alert.** `observe-alerts.ts` maps `MACHINE_BREAKDOWN → repair_machine` (`:1499`), `DUE_SERVICE → schedule_maintenance` (`:1515`), `GENERATOR_LOW_RESERVE → refuel_generator` (`:1523`), plus per-machine cold/laid-up/mud alerts (`:921-949`). Deadlines and enabling tools are in the compact observation (`lat.md/tools.md:21-24`).

**Ledger / NAV settlement.** No posting on rejection; acceptance postings are single and state-derived (stages 5-10).

## Gate assessment

- **Exposed / Reachable / Observable / Settled — pass** for all rejection paths that exist.
- **Executed — pass (source-verified).** **Effective — fail** for overweight/GVW/frost (no code at all) and partial for out-of-exemption distance (caller bypass).
- **Recoverable — partial:** every existing rejection names a next tool; the missing physical gates give the agent nothing to recover from.
- **Repeatable — partial:** guard paths for mud/dry/breakdown/cold recur safely; the double-settlement defect is a tick-time fault risk.

Evidence class: **source-verified**; runtime **not re-probed**.
