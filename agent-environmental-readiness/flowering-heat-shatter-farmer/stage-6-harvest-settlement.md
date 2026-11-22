# Stage 6 — Harvest settlement

The question here is whether heat and shatter factors flow into real harvested bushels and revenue. They partly do: a heat-killed stand carries a ~2 % yield into a graded inventory lot, and harvest moisture/delay genuinely reduces bushels. But those settlements run through generic paths, not the documented heat/shatter factors, and the agent gets no reconciliation showing what heat or dryness cost it.

## What works

- Heat kill mutates the stand into a low-value but still harvestable state: `stage: 'failed'`, `dailyQuality: 0`, `cumulativeQuality <= 0.02`, `deathCause: 'heat'` (`src/farmbench/engine/agronomy.ts:1109-1123`). Harvest computes `biologicalYieldPerAcre = biologicalYield(stand.yieldPotentialPerAcre, stand.cumulativeQuality)` (`src/farmbench/engine/crop-completion.ts:786-789`), so the heat loss is carried through to bushels rather than erased. [[lat.md/crops#Yield and harvest]]
- Harvest applies a real loss chain: `harvestLossPct` from `moistureCoupledHarvestLossPct` (`crop-completion.ts:801-813`) feeds `harvestedYield(biologicalYieldPerAcre, 1 - harvestLossPct/100, 1)` (`:814-818`), then nutrient export is settled against available soil (`settleCropNutrientsAtHarvest`, `:819-825`).
- Graded lots are minted and priced through the sale paths: `harvestToInventory` and `market-sale-paths` price the emitted grades (`crop-completion.ts` settlement tail; [[lat.md/marketing-channels#Elevator and freight]]). The scripted driver must dry and haul a wet lot before `sell_spot` will settle it (`src/farmbench/runner/scripted.ts`, [[lat.md/runner-scripts#Scripted farm driver]]).
- Dual-basis NAV scoring reads the resulting inventory/cash (`src/farmbench/engine/scoring.ts#scoreFarmRun`; [[lat.md/scoring#NAV and outcomes]]), and the invariant gate checks ledger/cash consistency (`invariants.ts#assertStateInvariants`).

## What is broken or missing for an AI agent

- **No heat or shatter reconciliation in the harvest result.** `floweringHeatYieldFactor` and `shatterLossFactor` are not called in `crop-completion.ts`, so there is no `heatLossPct`/`shatterLossPct` line in harvest data. The agent sees a smaller yield but cannot attribute it to anthesis heat or late dryness, which blocks learning across seeds.
- **Kill-vs-quality ambiguity.** A heat-killed stand reaches harvest with `cumulativeQuality <= 0.02`; a merely heat-stressed stand has a lower but continuous quality integral. Both surface as the same `crop.stage`/`cumulativeQuality` numbers because `deathCause` is unread (`agronomy.ts:1116`; `observe.ts:172-190`). [[lat.md/tools#Observations]]
- **Generic shatter threshold is miscalibrated relative to documentation.** `DRY_SHATTER_MOISTURE_PCT = 12` (`crop-completion.ts:97`) versus `CALIBRATED_DRYDOWN.soybean.shatterThresholdMoisturePct = 11` and 0.5 bu/ac per point below (`calibrated-weather.ts:359-360`), and the live loss is percentage points (`harvest-moisture.ts:248-250`), not bushels per acre. The documented 0.5 bu/ac shatter rule never reaches a lot. [[lat.md/crop-operations#Valuation and moisture]]
- **No pre-harvest decision support.** There is no `get_shatter_status` tool or `grainMoistureEstimatePct` observation, so the "harvest before shatter mounts" decision is made blind; the only tool lever is `harvest_field`, whose fallback key set exposes no moisture or shatter-risk argument (`input-schema-fallbacks.json`, `tools.harvest_field`). [[lat.md/tool-domains#Schema fallbacks]]
- **Profit still dominated by fixed costs** (see [stage-7](stage-7-profit.md)); even a correctly attributed heat/shatter saving does not make the reference year profitable.

## How to fix

- Add explicit `heatLossPct`, `shatterLossPct`, `daysDelayed` and `harvestMoisturePct` to the harvest work-order result data in `crop-completion.ts:786-818`, populated by the canonical heat and shatter functions (F-01/F-04), and echo them in `buildObservation` `yesterday` results.
- Surface `deathCause` in the field observation and in the harvested-lot provenance so the agent can distinguish a heat kill from chronic heat stress.
- Route the harvest shatter calculation through the calibrated soybean rule (`soybeanShatterBushelsPerAcre`, `calibrated-weather.ts:414-424`) for soybean and through `shatterLossFactor` for other grains, and align `DRY_SHATTER_MOISTURE_PCT` with `CALIBRATED_DRYDOWN`.
- Add a seeded property test comparing harvested bushels and NAV for: (a) heat at flowering vs control, (b) harvest on maturity vs delayed dry harvest, asserting the canonical factors move both.

## Evidence

Source-verified: `agronomy.ts:1109-1123`; `crop-completion.ts:97,786-825`; `harvest-moisture.ts:226-255`; `calibrated-weather.ts:355-365,414-424`; `observe.ts:172-190`; `scoring.ts#scoreFarmRun`; `invariants.ts#assertStateInvariants`; `input-schema-fallbacks.json` (`harvest_field`). Runtime dispatcher probe unavailable (environment EIO), see folder README.
