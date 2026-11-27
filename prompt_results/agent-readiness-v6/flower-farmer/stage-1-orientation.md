# Stage 1 — Orientation (flower farmer)

**Stage verdict:** Partially functional. Seed 1 (header only, **not executed**), `standard` ruleset, default opening, 365-day horizon. Evidence: **source-verified** unless noted.

**Scope:** `get_field_status`, `get_crop_guide`, `get_inventory`, `get_profit_levers`, `get_observation`: can the agent discover a bloom-capable crop id, a stem/bunch unit, a cooler asset, a florist channel, and the next enabling tool before buying seed?

## Evidence matrix

| Link | Current source (file#symbol:line) | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry.ts#TOOL_REGISTRY:578`; `src/farmbench/tools/registry/observability.ts#observabilityToolEntries:2536`; `src/farmbench/tools/registry/profit-levers.ts#profitLeversToolEntries:16` | source-verified | Read tools registered once; duplicate names rejected at `registry.ts#TOOL_BY_NAME:638-640`. |
| Provider schema / aliases | `src/farmbench/tools/registry.ts#providerVisibleTools:736`, `#exportToolSchemas:802`; `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME:226` | source-verified | Read tools provider-visible; generated schemas admit handler args. |
| Dispatcher validation | `src/farmbench/runner/tool-validation.ts#validateToolArgs:39`; `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys:325`; `src/farmbench/runner/dispatcher.ts#invokeTool:832` | source-verified | Read-only dispatch path; no phase mutation. |
| Handler | `src/farmbench/tools/registry/observability.ts#observabilityToolEntries:2536` (`get_field_status`, `get_inventory`); `src/farmbench/engine/observe.ts#buildObservation:2280` | source-verified | Returns stand/inventory state and opportunities/deadlines. |
| Engine mutation | none (read-only) | source-verified | No state write in orientation. |
| Scheduler / Night caller | not applicable | source-verified | — |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants:102`; `src/farmbench/engine/state/invariants-extra.ts#assertHistoryAndGradedLots:1910` | source-verified | Reads guarded by hub. |
| Observation | `src/farmbench/engine/observe.ts#buildObservation:2280`; `src/farmbench/engine/observe-alerts.ts#domainObservationAlerts:1717` | source-verified | Alerts/opportunities published. |
| Ledger / NAV / scoring | `src/farmbench/engine/scoring.ts#scoreFarmRun:968`, `#computeDetailedNav:1484`; `src/farmbench/engine/state/nav.ts#detailedNavSync:78` | source-verified | NAV buckets exist; no flower bucket. |
| Crop identity | `src/farmbench/catalog/schemas.ts#CROP_IDS:43-59` | source-verified | Closed union: corn, corn_early, soybean, winter_wheat, oats, sorghum, **sunflower**, canola, pumpkin, dry_bean, barley, potato, sugar_beet, alfalfa, cover_mix. **No flower id.** |
| Unit discovery | `src/farmbench/engine/state/storage-state.ts#InventoryLotState:35-39` (`unit: string`), `src/farmbench/catalog/schemas.ts:101-107` (`bu`/`lb`/`cwt`/`t`/`acre`) | source-verified | No stem or bunch unit is published anywhere. |
| Channel discovery | `src/farmbench/catalog/data/markets/markets.json#channels:3-115` | source-verified | `spot_elevator`, `coop_contract`, `direct_local`, `direct_csa`, `food_hub`; no florist. |

## Positive path

All five orientation tools are registered exactly once, provider-visible, and dispatch through the validated read path. `get_field_status` returns stand state, `get_crop_guide` returns crop guidance, `get_inventory` returns lot units, `get_profit_levers` publishes levers with prerequisite tools (`profit-levers.ts:16-20`), and `buildObservation` publishes labelled opportunities and deadlines — so a correct agent can orient generically. `floweringHeatGroup` covers a `flowering` stage concept for corn/soybean/sorghum/sunflower/pumpkin/canola/small grains (`crop-zones.ts#floweringHeatGroup:1201-1235`) and `stageForGdd` labels a `flowering` window (`phenology.ts#stageForGdd:374-388`, `#FLOWERING_GDD_FRACTION:127`), so the word "flowering" is discoverable in advisories.

## Negative / guard path

The flower-specific discovery test fails: no crop id names a bloom crop (`schemas.ts#CROP_IDS:43-59`), no unit names a stem or bunch (`storage-state.ts:35-39`, `schemas.ts:101-107`), no channel names a florist (`markets.json:3-115`), and no structure profile names a flower cooler (`postharvest.ts#POSTHARVEST_LINES:29-71` has `hydro_cooler`/`forced_air_cooler` only). `get_profit_levers` has no flower lever; `buildObservation` has no flower opportunity. The agent cannot learn the missing capabilities from status, only from a chain of `UNKNOWN_*` rejections. `floweringHeatGroup('flower')` returns `undefined` (`crop-zones.ts:1235`), so even the advisory flowering window is unavailable to the persona.

## Findings

- **FF-01 (Critical):** no flower crop id blocks naming a bloom stand at orientation — see [findings-and-fixes.md](findings-and-fixes.md).
- **FF-02 (Critical):** no stem/bunch unit — see [findings-and-fixes.md](findings-and-fixes.md).
- **FF-04 (Critical):** no florist channel — see [findings-and-fixes.md](findings-and-fixes.md).
- **FF-07 (Medium):** `get_field_status`/`get_profit_levers` do not publish flower eligibility or next enabling tool; discovery is by rejection only.
