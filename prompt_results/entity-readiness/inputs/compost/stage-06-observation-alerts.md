# Stage — Observation and alerts (compost (Finished compost, 4,200¢/acre))

`get_amendment_status` and `amendmentAlerts` disclose active records, uptake/water/N factors and expiry/over-application warnings. One defect: alerts advertise an unregistered enabling tool (finding toolname).

## Evidence matrix

| Aspect | Source symbol (current) | Evidence class | Verdict |
|---|---|---|---|
| Status tool | registry/soil-amendments.ts#get_amendment_status (:49-73) | source-verified | present |
| Alerts | amendmentAlerts (soil-amendments.ts:251-294) ← observe-views.ts | source-verified | present |
| Enabling tool | alerts emit `apply_amendment`; registered tool is `apply_soil_amendment` (:21) | source-verified | defect |
| Opportunities | `buildObservation` (src/farmbench/engine/observe.ts:2377) publishes alerts, deadlines and up-to-eight relevance-ranked opportunities; `noticeEnablingTool`/`namedDeadlines` (src/farmbench/engine/observe-alerts.ts) carry enabling-tool strings. `MAX_OBSERVED_NOTICES`/`NEAR_TERM_DEADLINE_DAYS` gate the slice. | source-verified | present |

## End-to-end trace

- **Public tool/action:** `get_amendment_status` (read-only); alerts surfaced through `buildObservation`.
- **Registration/availability:** `TOOL_REGISTRY` (src/farmbench/tools/registry.ts:578) is the single ordered registry; `providerVisibleTools` (:736) and `exportToolSchemas` (:802) expose the provider surface; `availableToolsForState` (:714) applies the state/phase predicate and `findTool` (:674) resolves names. The dispatcher (`invokeTool`, src/farmbench/runner/dispatcher.ts:835; `availableToolsForState` call at :496) validates (`validateToolArgs`) and normalizes (`normalizeToolArgKeys`) arguments before dispatch.
- **Handler:** Status maps records → factors via soil-amendments helpers (:68-71).
- **Engine mutation:** None (read-only).
- **Scheduler/Night:** Alerts computed from clock each observation build.
- **Persisted state/invariants:** Uses `durationDays`, not the capped stamp, for remaining time (:269).
- **Observation:** `buildObservation` (src/farmbench/engine/observe.ts:2377) publishes alerts, deadlines and up-to-eight relevance-ranked opportunities; `noticeEnablingTool`/`namedDeadlines` (src/farmbench/engine/observe-alerts.ts) carry enabling-tool strings. `MAX_OBSERVED_NOTICES`/`NEAR_TERM_DEADLINE_DAYS` gate the slice.
- **Ledger/NAV:** None.

## Related findings

- F toolname (unregistered enabling string).

## Resolved / now-fixed since prior audit

**Confirmed already fixed (source-verified pass):** the long-duration expiry work is present — `durationDays`, `untilYearIndex`, `amendmentDurationDays` and `amendmentEndOrdinal` (soil-amendments.ts:94-130) keep a 730-day record from shrinking to the 730-capped `untilDay` stamp. No stale finding was newly resolved in this re-run; the findings indexed in `findings-and-fixes.md` remain open in current source.

## Evidence class note

All claims here are **source-verified** against current `src/` unless explicitly marked `committed-artifact` (dated reference only) or `historical`. No dispatcher run, `bun test`, full check chain or live provider was executed; no operator authorization for a probe was given, so runtime behavior is **not re-probed**. No fixed-seed 365-day run success is claimed.

Back: [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)
