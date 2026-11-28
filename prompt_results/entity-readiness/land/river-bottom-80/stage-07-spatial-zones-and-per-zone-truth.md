# Stage — Spatial zones and per-zone truth (river_bottom_80 (River bottom 80))

`assertFieldZones`, `FIELD_ZONES_MIN=1`/`MAX=6`, `ZONE_YIELD_POTENTIAL_MIN=0`/`MAX=200`, `ZONE_ACRES_TOLERANCE=0.01`, `buildFieldZonesFromSamples`/`FromPlan`, `rollupZoneScalars`, `fieldZonesYieldFactor`, `zoneHistories` and `realism/zone-nav.ts#zoneCropValues` are committed and observable via `zoneBriefingAlerts` under `realism_v1`; absent zone keys remain bit-identical under `standard`.

## Evidence matrix

| Aspect | Source symbol (current) | Evidence class | Verdict |
|---|---|---|---|
| Zone commit | field-zones.ts#assertFieldZones, #fieldZonesYieldFactor | source-verified | present |
| Zone observation | realism/zone-observation.ts#zoneBriefingAlerts | source-verified | present |
| Standard neutrality | provenance-standard flag exclusion | source-verified | present |

## End-to-end trace

- **Public tool/action:** zone tools, `get_field_status`.
- **Registration/availability:** `TOOL_REGISTRY` (registry.ts:578), `providerVisibleTools` (:736), `exportToolSchemas` (:802), `availableToolsForState` (:714), `findTool` (:674); dispatcher `invokeTool` (runner/dispatcher.ts:835) validates/normalizes before dispatch.
- **Handler:** Zone rollup.
- **Engine mutation:** Zones committed to state.
- **Scheduler/Night:** `postLedgerEntry` (ledger.ts:141), `accountBalanceCents` (:203), `assertStateInvariants` (state/invariants.ts:106), `runTick` (tick.ts:80), Night systems (finance/lending-night.ts, scheduler/index.ts), `scoreFarmRun` (scoring.ts:968), `computeNav` (:757), `computeDetailedNav` (:1484).
- **Persisted state/invariants:** `postLedgerEntry` (ledger.ts:141), `accountBalanceCents` (:203), `assertStateInvariants` (state/invariants.ts:106), `runTick` (tick.ts:80), Night systems (finance/lending-night.ts, scheduler/index.ts), `scoreFarmRun` (scoring.ts:968), `computeNav` (:757), `computeDetailedNav` (:1484).
- **Observation:** `buildObservation` (observe.ts:2377), `noticeEnablingTool`/`namedDeadlines` (observe-alerts.ts).
- **Ledger/NAV:** Zone yield factor at settlement.

## Related findings

- None: all applicable gates pass source-verified.

## Evidence class note

All claims here are **source-verified** against current `src/` unless explicitly marked `committed-artifact` (dated reference only) or `historical`. No dispatcher run, `bun test`, check chain or live provider was executed; no operator authorization for a probe was given, so runtime behavior is **not re-probed**. No fixed-seed 365-day run success is claimed.

Back: [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)
