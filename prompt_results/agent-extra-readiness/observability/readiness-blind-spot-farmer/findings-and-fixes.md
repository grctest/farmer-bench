# Findings and fixes — readiness-blind-spot farmer

Severity order: High > Medium > Low. Every finding cites a file/symbol pair and its live-caller chain, or a stated fixed-seed observation probe. No dispatcher probes were run and none are claimed.

## F1 (High) — Herd readiness omits the due day
`HerdCareObservation` (`src/farmbench/engine/observe.ts#HerdCareObservation`, lines 1154–1167) has `due: string[]` and `beddingAgeDays` but **no `dueDay`**. Producer: `src/farmbench/engine/observe-views.ts#buildObservationContext` line 2628 → `src/farmbench/engine/care.ts#careStatus` lines 274–323, which computes "days since" values but never a due-on day. `buildObservation` copies the slice unchanged at observe.ts line 2595. The agent sees `feed_reserve_empty` on day 1 (`--seed 1` probe) but not *when* feed was last due or when the reserve runs out.
**Fix:** extend `CareStatus` with `dueDay`/`nextDueDay` derived from the `CARE_TASK_SPECS` interval and the stored last-done date; add the same field to `HerdCareObservation` and populate it in `observe-views.ts#buildObservationContext#herdCare` (line 2628). Keep `neglected` semantics unchanged so golden hashes are unaffected.

## F2 (High) — Herd readiness omits the enabling tool
Same type (observe.ts lines 1154–1167) has no `enablingTool`/`requires`, unlike `AlertObservation` (observe.ts lines 1211–1244) and `Observation.owner` (lines 2130–2139). `observe-views.ts#herdCare` (lines 2638–2660) builds the object with no tool field. The `--seed 1` probe returned only the five keys previously listed.
**Fix:** map each `careStatus.reason` to a registered chore tool via a single authority (e.g. add `CARE_TASK_SPECS[task].enablingTool`, validated with `validateRegisteredToolReference` as in `profit-opportunities.ts#visibleProfitOpportunities` lines 793–795) and publish it on `HerdCareObservation`.

## F3 (Medium) — Crew readiness names duties but not the due day or tool
`CrewReadinessObservation.standingDuties` carries `{id, task, intervalDays}` and `overdueDutyIds` (`src/farmbench/engine/observe.ts` lines 1031–1047), produced in `src/farmbench/engine/observe-views.ts` lines 2465–2581. There is no per-duty `dueDay` and no `enablingTool` (only `blockedHauls` has one, lines 1074–1080). `--seed 1` opening had zero employed hands, so this is source-verified only.
**Fix:** add `dueDay` to `standingDuties` (compute `lastDoneYearIndex*365 + lastDoneDay + intervalDays` at lines 2470–2477) and attach the chore tool from `TASK_KIND_SPECS` in `src/farmbench/engine/task-assignments.ts`.

## F4 (Medium) — No blocked-capability/alternative link in readiness
`Observation.owner` publishes `blockedCapabilities`/`alternatives` (observe.ts lines 2130–2139) and the dispatcher enforces `OWNER_CAPABILITY_TOOLS` (`lat.md/community-welfare.md#Owner work capacity`), but `HerdCareObservation` has neither field and `observe-views.ts#herdCare` performs no capability check. An agent told `feed_reserve_empty` is not pointed at `pendingInputs` (observe.ts lines 1773–1779) or an input-order tool.
**Fix:** extend `HerdCareObservation` with `blockedCapabilities`/`alternatives`, reusing the owner-view helper rather than duplicating the logic, and add the input-delivery tool when a reserve reason is present.

## F5 (Low) — Doc promise is narrower than the implemented slice
`lat.md/tools.md#Observations` promises "per-herd care-due reasons" — which is exactly what ships — but the audit lens requires exact chore/day/tool. No stale symbol was found; the gap is an unimplemented extension, not a documented lie.
**Fix:** update `lat.md/tools.md#Observations` when F1–F4 land, describing precisely which readiness fields are actionable.

## What works
- `get_observation` is registered (`tools/registry/observe.ts#observeToolEntries` line 301 → `tools/registry.ts#TOOL_REGISTRY` line 125).
- `careStatus` is live in three call chains (observe-views.ts 2620/2628, animal-care.ts 740, foundation.ts 302).
- Readiness is rebuilt from current state each round (`observe.ts#buildObservation` line 2280), so reason strings do update after care records.
