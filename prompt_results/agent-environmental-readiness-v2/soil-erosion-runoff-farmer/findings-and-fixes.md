# Findings and fixes — soil-erosion runoff farmer (current re-audit)

Severity-ranked against current `src/`. Evidence: **S** source-verified, **A** committed-artifact. Resolved items are kept only to make the re-audit explicit.

## F-1 (High) — Dedicated erosion tool uses proxy slope/cover [S]
`buildObservation` was repaired (`observe-views.ts:1835-1849` uses class-derived slope and real residue cover), but `get_erosion_status` still passes `slopePct: 0` and `coverPct: (residue ?? 0) > 0 ? 60 : 0` (`tools/registry/observability.ts:2304-2310`). The agent reading the named erosion tool sees a different number from settlement. **Fix:** introduce a shared `runoffForField` seam used by `settleFieldWeatherAndSoil`, `observe-views.ts` and `get_erosion_status`.

## F-2 (Medium-High) — `applyErosionSoilDebit` remains dead code [S]
`soil.ts#applyErosionSoilDebit:1302` has no production caller; the live path is private `applyNightlyErosionLoss` (`agronomy.ts:728,1035`) with a 0.002 loss-fraction cap (`:1032`). **Fix:** route nightly settlement through the pool-aware debit or delete the unused helper and its barrel exports and correct the docs.

## F-3 (Medium) — Settlement bypasses conveyance-aware sediment seam [S]
`agronomy.ts:1014-1024` calls `waterwaySedimentLossKgHa` directly; `tile-drainage.ts#waterwaySedimentLossForField:626` (with `waterwayConveyanceShare`) is used only in `observability.ts:2252`. Maintained waterways reduce the *reported* loss but not the settled loss. **Fix:** call `waterwaySedimentLossForField` from `agronomy.ts` settlement.

## F-4 (Medium) — Counterfactual is a generic soil proxy; no profitable year [S,A]
`lensCounterfactuals.soil-erosion-runoff-farmer` (scripted-year-baseline.json, seed 3, delta 142479, pass true) comes from `soilLens(..., FERTILE, DEPLETED, ['conserved','eroded'])` (`lifecycle-drivers-environmental.ts:702-708`), not a tillage/residue/slope experiment; hashes match six other lenses and all reference seeds are unprofitable. **Fix:** tillage/residue-driven counterfactual on a fixed slope, plus a profitable seed.

## F-5 (Low) — `soilLostKgHa` conflates stand and field sources [S]
`observe-views.ts:1831` and `observability.ts:2317` prefer `field.cropStand?.soilLostKgHa` over `field.erosionLossKgHa` under one key. **Fix:** publish `standSoilLostKgHa` and `fieldErosionLossKgHa` separately.

## Resolved (previously reported, no longer reproduces)
- **Old H-1 — agent-visible runoff ignores slope:** RESOLVED in `buildObservation`: `observe-views.ts:1835-1849` now uses class-derived slope and `0.1/0.6 + residue/20000` cover, matching `agronomy-field-weather.ts:249-251`. The residual gap in the named tool is F-1.
- **Old M-3 — no erosion-aware proof at all:** RESOLVED at artifact level (counterfactual published); its weakness is F-4.

## Verified working (not findings)
Rain/slope/cover/tillage drive `erosionLossKgHaPerYear` (`agronomy.ts:1006-1012`); P/K pools are really debited (`agronomy-field-weather.ts:301-317`); runoff complaints are causal and standing-affecting (`community.ts:516,860,1119`, `tools/registry/community.ts:1388-1404`); soil memory and grading drag settled yield (`yield.ts:365`, `crop-completion.ts:1742`); tillage systems are reachable (`tillage-policy.ts:23`, registry work orders).
