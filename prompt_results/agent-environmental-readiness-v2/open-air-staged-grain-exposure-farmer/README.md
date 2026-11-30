# open-air-staged-grain-exposure-farmer — agentic readiness audit (v2, renewed 2026-11-30)

## Verdict

**Hourly wet-bin spoilage, one-time Night shrink posting and stored-lot readouts are live in current source; those prior items stay resolved. Three gaps remain (2 High, 1 Low): the cover/vermin multipliers are effectively dead because no staged-lot cover state or covering tool exists, there is no staged-lot cover state at all, and no paired covered/promptly-binned counterfactual lens exists.**

Evidence: **source-verified** (current `src/` / `lat.md` reads) and **committed-artifact** (checked-in runner/lens/baseline config). No live provider, no test suite and no runtime probe this pass; no files outside the assigned folder modified.

## Lens

One narrow environmental lens: harvested grain left staged outdoors overnight suffers uncovered and vermin multipliers plus wet-bin spoilage, rather than sitting inert between field and bin

## Design docs read first

`lat.md/crops.md#Yield and harvest` — harvest-to-bin hand-off and shrink. `lat.md/machinery-labor.md#Machinery, labor, and stores` — grain carts and storage. `lat.md/weather.md#Daily weather` — rain during staging. `lat.md/finance.md#Night settlement` — nightly shrink posting. root `README.md`.

## Key source symbols (source-verified)

- drying.ts#openAirExposureLossBu (:232), #OPEN_AIR_UNCOVERED_MULTIPLIER=1.5 (:190), #OPEN_AIR_VERMIN_MULTIPLIER=1.4 (:192), #WET_BIN_SPOILAGE_RATE_PER_HOUR=0.001 (:273), #grainNightShrinkLoss (:376)
- drying.ts#openAirSpoilageBu/#openAirLossBu aliases (:419-421); market-system.ts:445
- finance-system.ts#INVENTORY_CARRY_RATE_PER_DAY (:65); lender.ts#recordWarehouseReceipt (:159)
- scoring.ts#computeNav

## Stage documents

1. [Orientation](stage-1-orientation.md) · 2. [Exposure](stage-2-exposure.md) · 3. [Wet Bin](stage-3-wet-bin.md) · 4. [Night Writer](stage-4-night-writer.md) · 5. [Profit](stage-5-profit.md)

## Finding count: 3 (2 High, 1 Low); 1 resolved since the prior audit

1. **High** — Cover/vermin multipliers have no staged-lot state to read.
2. **High** — No staged-lot cover state or covering tool.
3. **Low** — No paired covered/promptly-binned counterfactual lens.
- **Resolved:** Flat wet-bin hours / one-time Night posting / stored-lot readouts.

Full ranking, exact fixes and positive/negative regression scenarios: [findings-and-fixes.md](findings-and-fixes.md).
