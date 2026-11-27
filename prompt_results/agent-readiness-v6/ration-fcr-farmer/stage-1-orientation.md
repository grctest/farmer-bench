# Stage 1 — Orientation (ration / FCR)

**Stage verdict:** Partially functional.

**Scope:** `get_herd_status`, `get_winter_ration`, `manage_livestock action=inspect/reserves/growth_curve`; ration completeness, feed/water cover, weight/condition reads and next-action naming.

## Evidence chain

| Link | Current symbol / entry | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry/foundation.ts#foundationToolEntries`, `src/farmbench/tools/registry/field-work.ts` (`get_winter_ration`), `src/farmbench/tools/livestock/livestock.ts#livestockToolEntries` | source-verified | `get_herd_status` and `manage_livestock` provider-visible M/A/E. |
| Provider schema / aliases | `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `#fallbackInputSchema` | source-verified | `action` aliases merged from shared fallback keys. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool`, `src/farmbench/runner/tool-validation.ts#validateToolArgs` | source-verified | Read actions are non-mutating. |
| Handler | `src/farmbench/tools/livestock/registry-livestock.ts#manageLivestock` (99–147) | source-verified | `inspect`/`reserves`/`growth_curve` route to detail handlers. |
| Engine mutation | `src/farmbench/engine/livestock-ration.ts#herdRationStatus` (1185), `#evaluateRation` (179) | source-verified | State-derived cover and completeness. |
| Scheduler / Night caller | `src/farmbench/engine/labor-system.ts#runNightDomainPasses` | source-verified | Night passes refresh reserves before reads. |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified | Herd reserve fields bounded. |
| Observation | `src/farmbench/engine/observe.ts` (243–249), `src/farmbench/engine/observe-alerts.ts#herdDecisionProjection` (1377–1383) | source-verified | `nutrition` now publishes `conditionScore`, feed/water days, frozen fraction, `readyForMarket`. |
| Ledger / NAV / scoring | `src/farmbench/engine/scoring.ts#collectRawSums` (443–456) | source-verified | Feed reserve value is an NAV bucket. |

## Positive path

`herdDecisionProjection` (observe-alerts.ts:1377–1383) derives feed/water days from `reserveQualityReport` and publishes condition, frozen-water fraction and market readiness; the stockperson sees a state-derived read on the next observation.

## Negative / guard path

The published `nutrition` slice omits `rationComplete`, per-ration completeness and any `gainPerKgFeed`/FCR score, so the agent cannot read whether the bin matches the species card without an on-demand `manage_livestock` call. `herdRationStatus`/`gainPerKgFeed` (livestock-ration.ts:1173,1185) are exported read helpers with no live observation caller.

## Findings

- RF-04 (Low): no FCR scoreboard in observation/NAV — [findings-and-fixes.md](findings-and-fixes.md).
