# Stage 3 — Storage conditions (honey-humidity storage)

**Intent.** Warm/humid storage should downgrade honey and cool storage crystallize it (`lat.md/livestock.md#Apiary`).

**Source-verified [S].** `dryStorageSuitability:206` adds loss for temp >30 °C, humidity >65 %, moisture >18.6 % and applies `sqrt(days)`; projected grade uses `crystallized: tempC < 10 && days > 90` (`:245`). `apiaryStorageQuality:299` returns grade/loss/price multiplier; `manageBeesStorage` revalues honey lots (`registry-livestock-bees-storage.ts:49-77`).

**Runtime probe [R].** Humid 32 °C / 85 % ×180 d → `lossPct 60`, grade `processing`, `keepable:false`. Cool 8 °C / 50 % ×180 d → crystallized flag true, grade `B`, loss 0. Grade genuinely responds to conditions — not fixed.

**Findings.**
- **Low (F35-02, partially resolved) [S]** — `manageBeesStorage:57-64` now seeds defaults per colony from state (prior hardcoded-overwrite claim fixed), but still broadcasts one chosen condition set to all colonies and allows caller args to override weather-derived values. **Fix:** keep per-colony conditions; ignore/bound caller `days`.
- **Low (F35-04) [S]** — stored grade/loss absent from `get_apiary_quality`. **Fix:** add to quality row.

**Resolved:** crystallization and humidity downgrade mechanics are live and price-relevant.
