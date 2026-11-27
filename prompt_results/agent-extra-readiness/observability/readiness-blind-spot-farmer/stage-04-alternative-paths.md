# Stage 4 — Alternative paths

**Claim under test:** when a capability is blocked, readiness names a usable alternative rather than a dead end.

**Source-verified.** The repository *has* the alternative-path idiom, but it is implemented on other observation slices, not on readiness:
- `lat.md/community-welfare.md#Owner work capacity`: `ownerStatusPayload` publishes `blockedCapabilities` to `get_owner_status`, and `buildObservation` adds an `owner` view with `blockedCapabilities` and `alternatives` (`observe.ts#Observation.owner`, lines 2130–2139); the dispatcher blocks owner-only tools via `OWNER_CAPABILITY_TOOLS` and offers `assign_task`, `delegate_work_order`, `hire_worker`.
- `lat.md/tools.md#Observations`: a `paused_operator` order with reason `machine breakdown` produces an alert naming both `repair_machine` and `activate_work_order`; `AlertObservation.enablingTool` is inferred in `src/farmbench/engine/observe-views.ts` lines 2916–2927.
- `CrewReadinessObservation.blockedHauls` (observe.ts lines 1074–1080) does carry an `enablingTool` for blocked hauls.

But `HerdCareObservation` has no `blockedCapabilities`/`alternatives` field, and `buildObservationContext#herdCare` (observe-views.ts lines 2617–2662) performs no capability check. A herd with `feed_reserve_empty` is told nothing about `buy_input`/`deliver_input`/ration tools. `lat.md/tools.md#Observations` mentions `pendingInputs` for "paid-but-undelivered input orders with their due day", which is the closest thing to an alternative, but it is a separate slice, not linked from readiness.

**Runtime-probed.** `--seed 1` day 1: `pendingInputs` exists as a separate field; `readiness.herdCare[0]` had no pointer to it and no enabling tool.

**Verdict:** FAIL — alternatives exist in the observation surface but are not reachable from crew/herd readiness. Finding F3.
