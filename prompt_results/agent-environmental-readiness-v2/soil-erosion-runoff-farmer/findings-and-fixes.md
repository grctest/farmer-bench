# Findings and fixes — soil-erosion runoff farmer (re-run against current source)

Severity-ranked against current `src/`. Evidence: **[S]** source-verified, **[R]** runtime-probed, **[A]** committed-artifact.

## Current findings

### F1 — High [S][R] Dedicated erosion tool uses proxy slope and cover
`buildObservation` was repaired (`src/farmbench/engine/observe-views.ts:1566-1584` now uses class-derived slope 6/3/1% and `0.1|0.6 + residue/20000` cover), but `get_erosion_status` still passes `slopePct: 0` and `coverPct: (residue ?? 0) > 0 ? 60 : 0` (`tools/registry/observability.ts:2304-2310`). A runtime probe returned `runoffPKgHa=0` from the tool while the observation derives non-zero runoff on the same field. **Fix:** introduce one shared `runoffForField` seam used by `settleFieldWeatherAndSoil`, `buildObservation` and `get_erosion_status`.

### F2 — Medium-High [S] Settlement bypasses the conveyance-aware sediment seam
`agronomy.ts:991-1001` calls `waterwaySedimentLossKgHa` directly; `tile-drainage.ts#waterwaySedimentLossForField:633` (which applies `waterwayConveyanceShare`) is used only in `observability.ts:2252`. Maintained waterways reduce the *reported* loss but not the settled loss. **Fix:** call `waterwaySedimentLossForField` from settlement.

### F3 — Medium [S] `soilLostKgHa` conflates stand and field sources
`observe-views.ts:1562` and `observability.ts:2317` prefer `field.cropStand?.soilLostKgHa` over `field.erosionLossKgHa` under a single key. **Fix:** publish `standSoilLostKgHa` and `fieldErosionLossKgHa` separately.

### F4 — Medium [S][A] Counterfactual is a generic soil proxy; no profitable year
`lensCounterfactuals.soil-erosion-runoff-farmer` (`scripted-year-baseline.json:431-438`, seed 3, delta 142,479, pass true) is `soilLens(..., FERTILE, DEPLETED, ['conserved','eroded'])` (`lifecycle-drivers-environmental.ts:705-711`), not a tillage/residue/slope experiment; hashes match five other lenses and all three reference seeds are unprofitable (`:21,:31,:41`). **Fix:** tillage/residue-driven counterfactual at fixed slope plus a profitable seed.

## Now fixed since the previous audit

- **Former H-1 — agent-visible runoff ignored slope:** RESOLVED in `buildObservation` (`observe-views.ts:1566-1584`), matching `agronomy-field-weather.ts:249-251`. The residual named-tool gap is F1. [S]
- **Former F2 — `applyErosionSoilDebit` was dead code:** RESOLVED. `agronomy.ts:1005-1018` now calls it in nightly settlement with a 0.002 loss-fraction cap. [S]
- **Former proof gap:** a lens counterfactual is published; its weakness is retained as F4. [A]

## Verified working (not findings)

Rain, slope, cover and tillage drive `erosionLossKgHaPerYear` (`agronomy.ts:983-990`); P/K pools are really debited (`agronomy-field-weather.ts:301-317`); runoff complaints are causal and affect standing (`src/farmbench/engine/community.ts:738-746,1111`, complaint tools `file_complaint`/`respond_to_complaint`/`get_standing`); soil memory and grading drag settled yield (`yield.ts:365`, `crop-completion.ts`); tillage systems are reachable through `set_tillage_system` and work orders (`tillage-policy.ts:23`). No provider invoked; no source, config or artifact modified.
