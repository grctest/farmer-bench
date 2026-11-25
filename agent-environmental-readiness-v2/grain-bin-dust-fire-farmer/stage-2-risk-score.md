# Stage 2 — Risk score

**Question:** does hot humid grain raise a real, actionable score (`binDustFireRisk`)?

## What works

- `binDustFireRisk` (`src/farmbench/engine/bin-entry.ts:45-59`) computes `mycotoxinRiskIndex(moisturePct, grainTemperatureC, wetHoldingHours)` and multiplies by a humidity factor (1.15 when RH ≥ 70%, 0.9 when RH < 40%, else 1), clamped to 100. So hot, wet, long-held grain in humid air genuinely reads higher.
- Thresholds are published: advisory >40 (`bin-entry.ts:32,160`), loss >60 (`BIN_DUST_FIRE_LOSS_THRESHOLD`, `:30,161`), sale suspicion ≥50 (`drying.ts#...SAMPLE_GRADE_MYCOTOXIN_THRESHOLD`, used at `markets-tool-sell-spot.ts:391` and `registry/logistics.ts:1026`).
- The score is consumed by both consequences: `performBinEntry` passes it to `recordBinEntry` (`bin-entry.ts:86-103`), and `get_bin_safety_status`/`binDustRisk` expose it before entry.

## What is broken / missing for an agent

- Dust-fire risk is **not an independent model**: it is a humidity scalar on the mycotoxin curve (`bin-entry.ts:51-58`; `drying.ts#mycotoxinRiskIndex:539+`). The docstring acknowledges this ("the mycotoxin curve remains the shared underlying response"), but the persona's two distinct hazards (dust explosion vs mold) are not differentiated — an ideal dust-fire driver would include drying/aeration state and confined-space loading, not just moisture/temperature.
- Sale and observation paths still hardcode `grainTemperatureC = 20` (`markets-tool-sell-spot.ts:386-389`; `observe-views.ts:340-344`), so a hot bin's risk is understated at the moment of sale, even though the entry path uses lot temperature when present (F-51-02).
- No `riskUnavailable` state: missing moisture/wet hours silently score low via `?? 14` / `?? 0` (`bin-entry.ts:51-55`), which an agent could misread as safe.

## How to fix

Persist `grainTemperatureC`/`grainHumidityPct` on the lot/structure seam (augment `InventoryLot`) and use them at sale and in observation; split `binDustFireRisk` into an independent dust-loading curve with a documented threshold set; return `riskUnavailable: true` when probe data is missing.

**Docs:** `lat.md/crops.md#Yield and harvest`, `lat.md/environmental-systems.md#Worker safety`.
