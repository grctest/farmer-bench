# 13 Findings and fixes
All source-verified in current source unless marked historical. Runtime not re-probed; regression scenarios are **proposed only**.

## F13-01 (Low, still open — prompt lead re-verified)
`feedForGainKg` engine/calibrated-livestock.ts:144 has no live caller: grep over `src/` returns only the definition and a re-export in engine/livestock.ts:6. Published FCR helper is dead; live growth uses `weightAtAgeKg`/ration paths instead.
- Fix: in `src/farmbench/engine/calibrated-livestock.ts#feedForGainKg`, either wire it into the swine feed-draw/grade path (e.g. feedlot/swine FCR read in livestock-processing grade) or delete it and its re-export in `src/farmbench/engine/livestock.ts`, keeping `SPECIES_LIFECYCLE_BASELINES` as the single FCR source.
- Proposed positive regression: unit scenario asserts a named consumer's output changes when `SPECIES_LIFECYCLE_BASELINES.swine_finish.feedConversionRatio` changes.
- Proposed negative regression: grep/orphan-export check in CI fails if `feedForGainKg` has zero callers outside its definition/re-export.

## F13-02 (Medium) — advertised `manage_livestock` enum/description omit handled actions
`MANAGE_LIVESTOCK_ACTIONS` tools/livestock/registry-livestock.ts:3258-3289 and the tool description tools/livestock/livestock.ts:91 omit `auction` (handled registry-livestock-depth.ts:261), `castrate`/`tag_id`/`hoof_trim`/`dehorn`/`dental` (registry-livestock-husbandry.ts:1571-1575), and aliases `give_colostrum`/`feed_colostrum` (registry-livestock-followups.ts:1424-1425). `exportToolSchemas` (registry.ts:837) projects schemas from the minified fallback bridge, so provider parity for these actions is Not verifiable by read tools — but the exported enum that lat/docs cite is demonstrably narrower than the handler tables. An agent relying on the enum will never discover auction/routine procedures.
- Fix: add the handled action strings to `MANAGE_LIVESTOCK_ACTIONS` in registry-livestock.ts and to the description in livestock.ts (`auction (headCount)`, `castrate/tag_id (skill-gated routine procedures)`, `give_colostrum alias of colostrum`); regenerate `tools/input-schema-fallbacks.json` via the schema migration script so `exportToolSchemas` admits them.
- Proposed positive regression: dispatcher scenario calls `manage_livestock action=auction` and `action=castrate` (skilled operator) through `invokeTool` and expects OK, not VALIDATION_ERROR.
- Proposed negative regression: `action=castrate` with operator skill below `applyRoutineProcedure` minimum (routine-husbandry.ts:236) expects the skill rejection and no state hash change; unknown action still rejected.

## F13-03 (Medium) — `send_to_processing` cannot target a specific herd
tools/registry/markets.ts:1230-1232 selects `findIndex(herd.speciesId===species && herd.head>=headCount)` — the first matching swine herd. With a sow herd and a finisher herd both present, the agent cannot choose the finisher; the gate/weight/grade of the wrong herd are used (returned `herdId` in errors mitigates observability only after the fact).
- Fix: in `send_to_processing` invoke (markets.ts:1186ff), accept optional `herdId` and select that herd (validate species/head), falling back to current first-match only when absent; echo ignored `herdId` handling for unknown ids as UNKNOWN_ID.
- Proposed positive regression: two swine herds (different avgWeightKg), `send_to_processing {species:swine, headCount, herdId:<finisher>}` books the finisher's weight/grade and decrements only it.
- Proposed negative regression: unknown `herdId` returns UNKNOWN_ID with state unchanged; herdId pointing at a feedlot-expecting species mismatch returns VALIDATION_ERROR.
