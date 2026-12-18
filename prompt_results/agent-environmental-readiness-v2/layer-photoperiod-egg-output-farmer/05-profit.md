# Stage 5 — Profit

**Question:** does a fixed-seed season show a real revenue difference between maintained and short-day lighting, with molt correctly suppressing output?

**Answer:** The mechanics imply a large, monotone revenue difference (statically derived, **not** runtime-probed). Molt suppresses output at the productive setting but not at short days, because it replaces the light factor. No paired lighting/molt counterfactual is published, so there is no committed NAV/cash delta for this lens.

## What works (source-verified)

- Same-seed, same-flock derivation: `daily_product_units_per_head = 0.85` (`catalog/data/animals/animals.json:15`) × `layerLayMultiplier` (`poultry.ts:642`) → 0.85 eggs/head/day at 14 h, ~0.425 at 12 h, 0 at 8–10 h, before `herdDiscipline` quantity factors. At 100 layers that is ~85 vs ~42.5 vs 0 eggs/day.
- Eggs are sellable through `sell_product` / `manage_livestock action=sell`: `registry-livestock-sales.ts#sellLivestockProduct` (`:476`) prices each dozen at the catalog anchor 320¢ (`catalog/data/products/livestock.json:6–12`) via `market-sale-paths.ts#settledLotPriceCents` (`:476`) and the grade/shell/housing multipliers (`:651–740`), posting balanced cash/sales entries. `scoring.ts#collectRawSums`/`computeNav` (`:771`, `:1032`) carry unsold lots into NAV.
- No lighting input appears in the feed, housing or labour cost paths, so the 14 h-vs-8 h difference is almost entirely a revenue/profit difference — which is precisely why lighting needs a cost (stage 2).
- A forced molt is a real 2,500¢ posted cost (`poultry.ts#startForcedMolt:587–638`, `MOLT_COST_CENTS`), and its 45-day recovery is persisted and advanced nightly (`advanceLayerProgramNight:853–865`), so a molt season has a measurable cost and a suppressed-output window at 14 h.

## Gaps

- **No paired lens.** `src/farmbench/runner/lifecycle-drivers-environmental.ts#COUNTERFACTUAL_LENSES` contains `cropLens('sunlight-day-length-farmer', …)` at `:832` (crop day length) and only one egg lens, `saleLens('19-egg-shell-quality-farmer', …)` at `:1235–1244` (sound-shell vs broken-shell lot value). There is no `layer_long_day` / `layer_short_day` or molt pair, and no layer-photoperiod lens in `docs/reference/scripted-year-baseline.json` (the egg-shell lens appears at line 1070). `lat.md/scoring.md#NAV and counterfactual evidence` describes the 120-entry committed lens set; this lens is absent from it.
- **Molt does not multiply the light factor** (`poultry.ts#layerProductionFactor:714`): a molted short-day flock produces more than an unmolted short-day flock, so "molt suppresses it further" is false at 8–10 h.
- **Lighting is free**, so there is no optimal light level to discover — weakly "more is better" until 14 h, then flat.
- The seed's laying batch is backdated by the rearing window with an `ageOffsetDays` clamp (`registerPoultryCycle:170–201`), so paired arms starting at different calendar days could still differ on `layerAgeFactor`; a lens must control placement stamp and clock, not just hours.
- Runtime revenue delta was **not** re-probed: the operator forbade tests and a fixed-seed dispatcher probe. All numbers above are source-derived, not measured.

## Fix

- Add lens pairs to `lifecycle-drivers-environmental.ts#COUNTERFACTUAL_LENSES`: `layer_long_day` (14 h) vs `layer_short_day` (8–10 h) with metric `nav` or `cash`, using an opening-state transform that sets `photoperiodHours` on the seeded laying batch while holding placement/age constant; and `layer_molted` vs `layer_not_molted` keyed on `moltDay`. Then regenerate `docs/reference/scripted-year-baseline.json` via the reference-year checker.
- Fix the molt composition in `layerProductionFactor` (stage 3) before publishing the molt lens, otherwise the counterfactual will encode the wrong sign at short day lengths.
- Price light (stage 2) so the paired comparison shows a genuine profit optimum rather than a free monotone gain.

## Evidence

source-verified for mechanics; committed-artifact for the missing lens (`docs/reference/scripted-year-baseline.json`, `lifecycle-drivers-environmental.ts`). No runtime delta.
