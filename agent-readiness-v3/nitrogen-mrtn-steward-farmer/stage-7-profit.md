# Stage 7 — Profit (does right-rate N pay?)

The persona's whole thesis is that fertility math produces a profitable year: right-rate N rewarded, over-application punished through cost and loss.

## Intended behavior

`lat.md/scoring.md#NAV and outcomes` scores opening against terminal NAV; `README.md:3-7` and `lat.md/validity-evidence.md#Baselines` state the shipped season is **not** proven profitable and no profitability floor is enforced. `lat.md/agent-readiness.md#Final remediation pass` records that profitability floors and fixed-cost/yield calibration remain open pending external economic data.

## What works now

- Cost and settlement are real and deterministic. A 6,000 lb N order debited 297,000¢ (a 10% bulk discount from 330,000¢), the work order settled into soil N, and the ledger/cash invariants held (`probe-nitro-flow.ts`). Over-application is strictly more expensive: 300 lb/ac required ~12,000 lb N vs ~6,000 lb at 150 lb/ac.
- N losses are physically priced: denitrification/leaching in `updateSoilWithFlux` (`src/farmbench/engine/soil.ts:387-403`), N burn in `burnFactorsForSoil` / `applyCropNutrientUptake` (`src/farmbench/engine/crop-nutrients.ts:251-272`), and capped export at harvest (`src/farmbench/engine/crop-completion.ts:755`). So the *mechanics* that should punish excess N exist.
- Known-good lifecycle drivers complete 365 days: `crops_only` seed 1 → outcome `completed`, opening 26,538,000¢, terminal 17,496,122¢ (−$90.4k); `scripted_farm_year` seed 1 → opening 26,586,000¢, terminal 20,951,406¢ (−$56.3k).

## What is broken or missing now

- **No rate is profitable and N is a pure cost** (NM-7, High). Seed-1 steward seasons planting in-window (day 112) and finishing the year: no-N terminal 19,948,321¢ (−$66.4k), 150 lb N/ac 19,632,271¢ (−$69.5k), 300 lb N/ac 19,329,871¢ (−$72.6k). Right-rate N cost ~316,050¢ (~$3.16k) more and over-application ~618,450¢ (~$6.18k) more than no-N, with **no NAV gain** — indeed strictly worse. Across all three the crop either failed or produced no sellable lot in this standalone driver, so the reward side of the MRTN thesis is unobservable; the cost side is unambiguous. This matches the published baseline: no profitability floor, all fixed seeds in the red.
- **No profitability floor / fixed-cost and yield calibration** (known open item, `lat.md/agent-readiness.md#Final remediation pass`, `lat.md/validity-evidence.md#Baselines`). Even a perfect nitrogen program cannot clear the fixed household/rent costs with the current calibrated yields. This is not a locally implementable fix — it needs external economic data or a product decision.
- **`sell_spot` settlement was rejected `PHASE_NOT_ALLOWED` in the probe** when attempted immediately after harvest (`probe-nitro-profit.ts`); the scripted driver only earns crop revenue after drying and scheduling haul (`lat.md/runner-scripts.md#Scripted farm driver`). A steward that does not know the dry→`scheduleHaul`→sell chain books zero grain revenue, so any N-induced yield never reaches cash.

## Exact fixes

1. Supply the external economic calibration needed to enforce a profitability floor (fixed household/rent costs vs calibrated realized yield); do not invent arbitrary constants. Track as the known open item in `lat.md/agent-readiness.md#Final remediation pass`.
2. Make the harvest→sale chain discoverable to a crop-only agent: have `harvest_field`'s result name `manage_storage dry_batch` + `sell_spot {scheduleHaul:true}` as `enablingTool`s when the harvested lot is `high moisture`, so N-driven yield converts to cash in one season.
3. Once revenue is reachable, add a regression test asserting that a right-rate N season beats a no-N season on seed 1 and that over-application loses to right-rate; without that gate the fertility strategy cannot be called "rewarded."
