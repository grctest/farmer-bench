# Findings and fixes — soil-erosion runoff farmer

Severity-ranked, source-verified findings.

## H-1 (High) — Agent-visible runoff ignores slope; it cannot match settled loss
**Evidence:** `src/farmbench/engine/observe-views.ts:1798-1809` calls `phosphorusPotassiumRunoffKgHa` with `slopePct: 0` and `coverPct: (residueKgHa ?? 0) > 0 ? 60 : 0`. Settlement uses class-derived slope (C=6/B=3/else 1%) and `coverPct = 0.1|0.6 + residue/20000` (`src/farmbench/engine/agronomy-field-weather.ts:120-124, 249-251, 297-317`).
**Why blocking:** an agent cannot see which fields are actually losing P/K on sloping ground, so the conservation choice is made from a misleading number.
**Fix:** export a shared `runoffForField(state, field, weather, view)` seam used by both `settleFieldWeatherAndSoil` and the observation view, with real slope and cover.

## M-1 (Medium-High) — `applyErosionSoilDebit` is dead code
**Evidence:** `src/farmbench/engine/soil.ts#applyErosionSoilDebit:1302-1350` has no production caller (grep across `src/` finds only its definition and public re-exports). The live path uses private `applyNightlyErosionLoss` (`agronomy.ts:728-747`) with a 0.2% cap (`:1032`).
**Fix:** either route nightly settlement through the enriched pool-aware debit or delete the unused helper and its barrel exports so docs do not imply the richer mechanic is live.

## M-2 (Medium) — Waterway sediment bypasses the conveyance-aware seam
**Evidence:** `agronomy.ts:1014-1024` calls `tile-drainage.ts#waterwaySedimentLossKgHa`; `#waterwaySedimentLossForField` (`:626-641`), which applies `waterwayConveyanceShare`, is not called in production.
**Fix:** call `waterwaySedimentLossForField` from the agronomy settlement so maintained grassed waterways actually reduce sediment loss.

## M-3 (Medium) — No profitable erosion-aware fixed-seed proof
**Evidence:** `docs/reference/scripted-year-baseline.json` seed 1 unprofitable; no lens counterfactual driver.
**Fix:** publish a deterministic tillage/residue counterfactual with scored NAV and standing outcomes.

## L-1 (Low) — Observation `soilLostKgHa` mixes stand and field sources
**Evidence:** `observe-views.ts:1795` prefers `field.cropStand?.soilLostKgHa` over `field.erosionLossKgHa`, which are different units/snapshots.
**Fix:** label them separately (`standSoilLostKgHa` vs `fieldErosionLossKgHa`).

## Verified as working
Rain/slope/cover/tillage drive `erosionLossKgHaPerYear` (`agronomy.ts:1006-1012`); P/K pools are really debited (`agronomy-field-weather.ts:301-317`); `runoff` complaints are causal and standing-affecting (`community.ts:721-748, 1119-1122`, wired at `finance/lifecycle-night.ts:24`); soil memory applies up to 15% yield drag (`yield.ts:365`, `agronomy.ts:1261`); tillage systems are reachable (`field-work.ts:1177`).
