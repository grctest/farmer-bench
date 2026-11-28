# Stage 8: Harvest timing: right, too early, too late — corn (field)

**Stage verdict: Fully functional.** Moisture, drydown, dockage, shatter and lodging are published and consumed at settlement.

Evidence classes: **source-verified** = direct read of current `src/` symbol; **committed-artifact** = dated repository artifact; **runtime-probed** = fixed-seed dispatcher probe (none were run); **historical** = prior-audit claim. All claims below are **source-verified** unless labelled otherwise.

## Evidence matrix

| Claim | Exact source symbol | Class | Result |
|---|---|---|---|
| Window | `src/farmbench/catalog/data/crops/corn.json:45-57` | source-verified | Sep 20-Nov 10, year_offset 0 |
| Moisture math | `src/farmbench/engine/harvest-moisture.ts#estimateFieldHarvestMoisturePct:30 / harvest.ts#drydownMoisture:148/#moistureDiscountCents:193` | source-verified | 20-28% field, 13-15% safe, severe near 22% |
| Observability | `src/farmbench/tools/registry/observability.ts:1528-1561` | source-verified | drydown forecast and moisture published before the combine is booked |

## Complete end-to-end trace

- Harvest: `src/farmbench/engine/harvest.ts#harvestToInventory:547` with `combineLossFromSettings:248`, `headerMismatchOutcome:347` (18%), `rockIngestionOutcome:410` (25,000¢ + 2 downtime days), `drydownMoisture:148`, `moistureDiscountCents:193`; machine gates `src/farmbench/engine/machinery.ts#checkMachineConfigure:701`/`#headerCoversCrop:797` and `src/farmbench/engine/machinery-system.ts#applyCombineLoss:1205`.
- `lodgingLossFactor` is advisory; live lodged-stand loss is `yield.ts#lodgingStressFactor` through settlement.

## Findings at this stage

CR-03: advisory-only `lodgingLossFactor` documented but not live.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.
