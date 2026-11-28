# Findings and fixes — readiness-blind-spot-farmer

**Lens:** Do crew and herd readiness name the exact due chore, its due day and the enabling tool?
**Verdict:** PARTIAL / FAIL — advisory-only readiness remains.
**Finding count:** 5 open (2 High, 2 Medium, 1 Low)
Severity order: High > Medium > Low. Every finding cites a file/symbol pair with its live-caller chain, a fixed-seed `--seed 1` dispatcher/observation probe, or both.

## F1 (High) — Herd readiness omits the due day

`HerdCareObservation` (`src/farmbench/engine/observe.ts#HerdCareObservation`, 1172–1185) has `due`, `neglected`, `withdrawalTicks`, `disease`, `housingHeadroom`, `beddingAgeDays` — no `dueDay`. Its producer `src/farmbench/engine/observe-views.ts#buildObservationContext#herdCare` (2666–2711) copies `careStatus(...).reasons` into `due`. `src/farmbench/engine/care.ts#careStatus` (274–323) computes only "days since" values. The `--seed 1` probe returned H-001 with `due:["feed_reserve_empty","water_reserve_empty"]` and no date.

**Fix:** Add `dueDay`/`nextDueDay` to `CareStatus` and `HerdCareObservation`, derived from the last-done date plus `CARE_TASK_SPECS` interval; populate in `observe-views.ts#herdCare`. Keep `neglected` semantics unchanged.

**Evidence:** source-verified (file/symbol + live-caller chain) and runtime-probed (`--seed 1` `get_observation`).

## F2 (High) — Herd readiness omits the enabling tool

`HerdCareObservation` has no `enablingTool`/`requires`, unlike `AlertObservation` and `Observation.owner`. `observe-views.ts#herdCare` builds the object without any capability check, so a reserve-gap reason does not name an input-order or feed chore tool.

**Fix:** Map each `careStatus.reason` to a chore tool via one authority (e.g. `CARE_TASK_SPECS[task].enablingTool`), validate with `validateRegisteredToolReference` as in `profit-opportunities.ts#visibleProfitOpportunities` (793), and publish on `HerdCareObservation`.

**Evidence:** source-verified (`engine/observe.ts#HerdCareObservation`, `engine/observe-views.ts#buildObservationContext`).

## F3 (Medium) — Crew readiness names duties but not the due day or tool

`CrewReadinessObservation.standingDuties` (`observe.ts` 1060–1065) contains `{id, task, intervalDays}` and `overdueDutyIds` is a coarse id list. The absolute due day is computed in `observe-views.ts` 2518–2526 then discarded; only `blockedHauls` carries `enablingTool`. `--seed 1` had zero employed hands, so this is source-verified only.

**Fix:** Add `dueDay` to `standingDuties` using the existing formula and attach the chore tool from `TASK_KIND_SPECS` in `engine/task-assignments.ts`.

**Evidence:** source-verified (`engine/observe.ts#CrewReadinessObservation`, `engine/observe-views.ts#buildObservationContext`).

## F4 (Medium) — No blocked-capability alternative link in readiness

`Observation.owner` publishes `blockedCapabilities`/`alternatives` (`observe.ts` 2168–2169) and the dispatcher offers `assign_task`/`delegate_work_order`/`hire_worker`, but neither readiness slice has these fields.

**Fix:** Reuse the owner-view alternatives helper for `herdCare` and `crew`, adding `blockedCapabilities` plus validated enabling tools.

**Evidence:** source-verified (`engine/observe.ts#Observation.owner` vs `#readiness`; `engine/observe-views.ts` 2717–2740).

## F5 (Low) — Documented promise is narrower than the audit lens

`lat.md/tools.md#Observations` promises "per-herd care-due reasons" — which is exactly what ships. The gap is an unimplemented extension, not a documented lie.

**Fix:** Update `lat.md/tools.md#Observations` when F1–F4 land, stating precisely which readiness fields are actionable.

**Evidence:** committed-artifact (`lat.md/tools.md#Observations`) plus source-verified comparison.

## Now-fixed items (verified against current source; stale findings removed)
- Stale finding "observe tool not exposed" — resolved: `observeToolEntries` registered in `TOOL_REGISTRY`, `--seed 1` `get_observation` OK.
- Stale finding "careStatus has no live caller" — resolved: five live callers verified (observe-views, animal-care, foundation, livestock-tick, livestock-welfare).
- Stale finding "readiness never refreshes" — resolved: `buildObservation` rebuilds readiness from current state each round with a state-identity cache key.
- Stale finding `get_owner_status` has no alternatives — resolved: owner view publishes `blockedCapabilities`/`alternatives` and dispatcher enforces `OWNER_CAPABILITY_TOOLS` (`lat.md/community-welfare.md#Owner work capacity`).
- Stale line-number citations from the earlier pack were regenerated against the refactored source (observation context now lives in `observe-views.ts`).

## Re-run note
This document replaces the previous audit pack. Every previously claimed gap was re-checked against current `src/`; items resolved by recent changes are recorded above as **now-fixed** and are no longer counted as open findings.
