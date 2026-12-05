# Verification — feed-hazard auditor (77)

Method: source-first; **not re-probed** (no tests/lint/typecheck/`lat check`/scripts/providers/shell; no dispatcher probe authorized). Runtime success never claimed.

| Claim | Class | Evidence |
|---|---|---|
| Feed refusal `FEED_HAZARD_REFUSED` + unchanged state for assay-moldy/copper (old F1 resolved) | source-verified | `registry-livestock.ts:689-708` (returns input `state`) |
| `moldRisk=max(assay,caller)` (old F2 resolved) | source-verified | `registry-livestock.ts:666-688` |
| `allowHazard:true` bypasses refusal; suspect masks copper | source-verified | `registry-livestock.ts:690`; `livestock-ration.ts:397-424` early return |
| Ingredient-threshold `feedHazard()` not used by feed handler for real SKUs | source-verified | handler uses `assessFeedHazard` (:683); thresholds `livestock-depth.ts:215-252` match literal names only |
| Night downgrade zeroes feedQuality (2× and 4×), +2hp penalty, +0.02 mortality rate | source-verified arithmetic | `livestock-tick.ts:1414-1423`; `livestock-health.ts:256-269` (factor clamped ≥0); `livestock-tick-helpers.ts:442` |
| `FEED_HAZARD_LOT` unreachable for wet/damp/spoilage/copper; no alert projection (old F4) | source-verified | `livestock-depth.ts:91-142`; grep `FEED_HAZARD_LOT` only in that file |
| Quarantine handler exists (`sample/hold/release/dispose/replace`) but needs `feedSafetyAction`; not advertised (old F3) | source-verified | `registry-livestock-followups.ts:1215-1433`; `MANAGE_LIVESTOCK_ACTIONS:3258-3289`; description `livestock.ts:91` |
| `replace` merges any non-quarantined lot qty+value, no checks/posting | source-verified | `registry-livestock-followups.ts:1302-1331` |
| Assay stamp returned verbatim forever; release ≠ re-assay | source-verified | `livestock-depth.ts:475`; followups :1242-1264 |
| Wet clocks live caller (market tick); stored quality Night caller (agronomy) | source-verified (grep) | `market-system.ts:407`; `agronomy.ts:2090-2097` |
| Dry path bu-only ⇒ kg feed lots `NON_GRAIN_LOT` | source-verified | `tools/registry/storage.ts:761-772` |
| `mix_tmr` contaminant-at-mix refusal | not probed / not verified | mix tool located `registry/inputs.ts:606`; end-to-end assay-at-mix not traced to a refusal — no claim made |
| Fixed-seed 365d hazard-free profitability | not re-probed | no probe authorized; stage 07 economics are mechanism arithmetic only |
| Provider schema key set for `manage_livestock` (exact exported keys) | partially verified | handler reads + prompt note agree `feedSafetyAction` absent from advertised keys; exported schema not executed (no runtime) |

Lat: `lat_locate` no matches for named sections; direct reads used (see README). Named map files absent under `lat.md/` (glob) — drift noted, not used as evidence.
