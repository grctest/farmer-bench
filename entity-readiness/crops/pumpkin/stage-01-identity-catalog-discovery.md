# Stage 1 — Identity, catalog and discovery (pumpkin)

Verdict: **Partially functional**. Catalog identity/seed/population/pollination flag are live; discovery of window/deadline/produce profile is incomplete. Finding IDs: PF-01, PF-02, PF-03, PF-05.

## Evidence matrix

| Claim | Evidence | Source symbol / file:line | Class |
|---|---|---|---|
| `pumpkin` / "Pumpkins" catalog ID and name load | Pass | `catalog/crops.ts#loadCropCatalog` 10-38; `data/crops/pumpkin.json:2-3` | source-verified |
| `CROP_IDS` includes pumpkin; schema validates | Pass | `catalog/schemas.ts#CROP_IDS` 43-59 (line 52); `CropCatalogSchema` 244-251 requires 15 crops | source-verified |
| `findCropDefinition` resolves pumpkin | Pass | `catalog/crops.ts#findCropDefinition` 164-170 | source-verified |
| 1.5 lb/ac seed population accepted | Pass | `catalog/seed-populations.ts#seedPopulationForCrop` 207-243; row `pumpkin` 73; band 136-140 → 1.5×3500=5250 seeds/ac within 2500–12000; final stand 4462.5 | source-verified |
| `pollination_dependent` flag matches `pollination_effect: "strong"` | Pass | `pumpkin.json:71-72`; `catalog/loader.ts:422-426` consistency check | source-verified |
| Strongest pollination effect is live, not descriptive | Pass | `engine/bees.ts#CROP_POLLINATION` 457-473 (`pumpkin: [1,1]`, max sensitivity); `#pollinationFactor` 498-523; `agronomy.ts:722-733`, `crop-completion.ts:1124-1147` | source-verified |
| `CONTRACT_GATED_CROPS` includes pumpkin, consumed | Partial | `engine/timing-curves.ts#CONTRACT_GATED_CROPS` 797-802; `contractSettlementMode` 813-819; `crop-completion.ts:950-955` → **0.8 fallback, not a gate** (PF-02) | source-verified |
| Final planting day 160 published | Partial | `timing-curves.ts#FINAL_PLANTING_DAYS` 721-753 (`pumpkin:160` line 733); consumed at `tools/work-order-planning.ts#plantingWindowsForCrop:174-184`, `registry-work-order-planting.ts:1102`, `crop-completion.ts:508-513`; the observation helper `plantingWindowDeadlines` (`work-order-planning.ts:202-219`) has no callers | source-verified |
| Produce profile (fruit water, 10–13 °C/70–75% RH, 7–14 d, chill <10 °C) modelled | Fail | `catalog/data/grain-handling.json:247-268` exists but no live consumer for pumpkin (PF-01) | source-verified |
| `get_crop_guide` / `get_field_status` expose window, stages, forecast | Partial | `tools/registry/observability.ts#getCropGuide` 774-881 (generic stages 825-832, gddTarget from `crop-zones.ts:123`); `#getFieldStatus` 182-376 (no pollination, no window) (PF-05) | source-verified |
| Pumpkin specialty programme terms exist | Fail | `engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS` 584-693 has no pumpkin entry; generic direct channels do include pumpkin (`catalog/data/markets/markets.json` channels 2/3/4) (PF-03) | source-verified |

## Full trace

- **Public tool/action + exact schema.** `get_crop_guide` (`domain: observe`, `action: get_crop_guide`, `phase: '*'`), args via fallback schema (`crop`/`cropId`/`crop_id`, registered in `tools/input-schema-fallbacks.ts`, projected by `tools/registry.ts#exportToolSchemas:586-645`). `get_field_status` (`action: get_field_status`, `phase: '*'`, `field_ids[]`/`fieldId`, `cursor`, `limit`, `include_zones` — `observability.ts:182-211`).
- **Registration/availability predicate.** Both wired through `tools/registry.ts#orderedTools` (line 116 `...observabilityToolEntries`); names unique (`:432-441`); phase `'*'` passes `isToolAvailableInPhase`; no availability predicate beyond phase.
- **Handler.** `getCropGuide.invoke` (`observability.ts:783-879`) returns `gddTarget`, generic `bulletin.stages`, zone guidance; `getFieldStatus.invoke` (`:191-374`) builds a per-field row.
- **Engine mutation.** None (both read-only).
- **Scheduler/Night caller.** None required; read tools callable in all phases.
- **Persisted state + invariants.** Reads `FarmState.fields`, `catalog.crops`, `catalog.grainHandling`; no mutation. `assertStateInvariants` (`engine/state/invariants.ts#assertStateInvariants:89`) validates ids/quantities on commit.
- **Observation/alert.** `get_field_status` publishes soil, stand stage, `predictedFloweringDay` (`:303`), water/N via soil values; no pollination observation (PF-05). `plantingWindowDeadlines` would publish the day-160 deadline but is unwired.
- **Ledger/NAV settlement.** None (discovery tools).
- **Source symbols.** `catalog/crops.ts#loadCropCatalog:10`, `#findCropDefinition:164`; `catalog/schemas.ts#CROP_IDS:43`; `catalog/seed-populations.ts#seedPopulationForCrop:207`; `engine/bees.ts#CROP_POLLINATION:457`, `#pollinationFactor:498`; `engine/timing-curves.ts#CONTRACT_GATED_CROPS:797`, `#FINAL_PLANTING_DAYS:744`; `engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS:584`; `tools/registry/observability.ts#getCropGuide:774`, `#getFieldStatus:182`.
- **Evidence class.** source-verified (all rows).
