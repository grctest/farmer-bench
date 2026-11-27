# Findings and fixes — cross-domain-alert farmer

Evidence is source-verified file/symbol + live caller chains, or the stated `--seed 1` direct-observation probes. No dispatcher probe was run.

## F1 (High) — Late-domain critical alerts are advisory-only: no enabling tool
`src/farmbench/engine/realism/zone-observation.ts#zoneBriefingAlerts` lines 37–47 emits `{id, kind, message, severity}` only. The fan-in's inference in `src/farmbench/engine/observe-views.ts#buildObservationTail` lines 2916–2927 cannot recover a tool because the message contains no `call <tool>` phrase and the alert has no `requires`. `--seed 1` realism-style probe: `ZONE_STRESS_ALERT:F-001:Z1` and `PEN_HEALTH_ALERT:H-001:C1` had `severity:'high'` but no `enablingTool`/`requires`.
**Fix:** add `requires` and `enablingTool` to `ZoneAlert` (`zone-observability.ts#ZoneAlert`, lines 470–481) and propagate them through `zoneBriefingAlerts`: e.g. `ZONE_STRESS_ALERT → scout_field`/`scout_zone` plus a treatment tool, `PEN_HEALTH_ALERT → treat`/`isolate` tool, `WITHDRAWAL_ACTIVE →` the sale tool with explicit clean-animal selection. Validate names with `validateRegisteredToolReference`, as in `namedDeadlines` (`observe-alerts.ts` lines 422–434).

## F2 (Medium) — No id dedup in the alert fan-in
`observe-views.ts#buildObservationTail` lines 2867–2931 spreads ~35 feeds and sorts by `alertPriority`/`byId` with no `Set` or filter; `observe.ts#buildObservation` lines 2655–2659 appends `cashFlowAlerts` with no dedup. Day 1 probe had 16 unique ids (no duplicates observed), but the guarantee does not exist. A real duplicate id was observed in the sibling `deadlines` slice (`insurance:rma:dec10_cutoff` on days 284–350), confirming the assembly pattern is unsafe.
**Fix:** after all feeds and `cashFlowAlerts` are appended, collapse by `id` with a Map that keeps the highest `alertPriority` and, on a tie, merges non-empty `requires`/`enablingTool` fields while preserving distinct messages in a bounded `data.duplicates` array.

## F3 (Medium) — `cashFlowAlerts` appended after the severity sort
`observe.ts#buildObservation` line 2657 spreads `cashFlowAlerts` into `alerts` **after** the fan-in sort in `observe-views.ts` lines 2928–2931, with no re-sort. A high-severity cash alert can be placed below low-severity alerts, violating the severity-order promise. The probed state had `cashFlow.critical === false`, so this was source-verified but not runtime-observed.
**Fix:** move `cashFlowAlerts` into the `allAlerts` array in `buildObservationTail` (before the sort), or re-apply `alertPriority` + `byId` after the append in `buildObservation`.

## F4 (Low) — Adjacent duplicate deadline id can confuse id-keyed alert consumers
Not an alert-fan-in defect, but observed in the same observation object: two `insurance:rma:dec10_cutoff` deadlines (different `kind`) on days 284–350 under `--seed 1`. Agent code that keys observation items by id will collapse or double-count them.
**Fix:** remove the hardcoded RMA deadline block in `observe-views.ts#buildObservationTail` lines 2947–2960 and rely on `namedDeadlines` (`observe-alerts.ts#namedDeadlines` line 520).

## What works
- ~35 feeds are all spread into one list (`observe-views.ts` lines 2867–2915).
- `alertPriority` (`observe-alerts.ts` lines 2346–2351) gives high severity priority 0, and the primary sort uses it.
- Realism criticals reach the list (via `zoneBriefingAlerts` at observe-views.ts line 2871) and outrank warnings in the `--seed 1` probe.
- Cause chains survive into the observation message (`zone-observation.ts#zoneBriefingAlerts` line 40).
