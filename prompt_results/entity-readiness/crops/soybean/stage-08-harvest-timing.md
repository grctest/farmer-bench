# Stage 8: Harvest timing: right, too early, too late — soybean

**Stage verdict: Fully functional.** Sep 25-Nov 15 window, 60 lb/bu, 18% severe gate, 3¢ shrink and the 0.5 bu/ac shatter rule are live.

Evidence classes: **source-verified** = direct read of current `src/` symbol; **committed-artifact** = dated repository artifact; **runtime-probed** = fixed-seed dispatcher probe (none were run); **historical** = prior-audit claim. All claims below are **source-verified** unless labelled otherwise.

## Evidence matrix

| Claim | Exact source symbol | Class | Result |
|---|---|---|---|
| Window | `src/farmbench/catalog/data/crops/soybean.json:45-57` | source-verified | Sep 25-Nov 15, year_offset 0 |
| Moisture | `src/farmbench/engine/harvest-moisture.ts:30,373 / harvest.ts#drydownMoisture:148/#moistureDiscountCents:193` | source-verified | 13-18% field, 11-13% safe, 18% severe, 3¢/pt shrink |
| Shatter | `src/farmbench/engine/calibrated-weather.ts#soybeanShatterBushelsPerAcre / timing-curves.ts#shatterLossFactor` | source-verified | 0.5 bu/ac shatter rule consumed at settlement |

## Complete end-to-end trace

- Harvest: `src/farmbench/engine/harvest.ts#harvestToInventory:547` with `combineLossFromSettings:248`, `headerMismatchOutcome:347` (18%), `rockIngestionOutcome:410` (25,000¢ + 2 downtime days), `drydownMoisture:148`, `moistureDiscountCents:193`; machine gates `src/farmbench/engine/machinery.ts#checkMachineConfigure:701`/`#headerCoversCrop:797` and `src/farmbench/engine/machinery-system.ts#applyCombineLoss:1205`.

## Findings at this stage

No defect.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.
