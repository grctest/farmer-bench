# Stage 8: Harvest timing: right, too early, too late — winter wheat

**Stage verdict: Partially functional.** Jul 5-20 year-2 moisture and sprout paths are defined, but unreachable within 365 days.

Evidence classes: **source-verified** = direct read of current `src/` symbol; **committed-artifact** = dated repository artifact; **runtime-probed** = fixed-seed dispatcher probe (none were run); **historical** = prior-audit claim. All claims below are **source-verified** unless labelled otherwise.

## Evidence matrix

| Claim | Exact source symbol | Class | Result |
|---|---|---|---|
| Window | `src/farmbench/catalog/data/crops/winter_wheat.json:45-58` | source-verified | Jul 5-20 with year_offset 1; 18-23% field, 12-13.5% safe, 60 lb/bu, 16% severe |
| Sprout/moisture | `src/farmbench/engine/harvest-moisture.ts:30,373 / harvest.ts#drydownMoisture:148` | source-verified | sprout damage and drydown forecast consumed at settlement and published |
| Boundary | `src/farmbench/engine/clock.ts:122-130 / observability.ts:1693-1707` | source-verified | a 365-day run ends at year 2/day 1 with the stand mature but unharvested |

## Complete end-to-end trace

- Harvest: `src/farmbench/engine/harvest.ts#harvestToInventory:547` with `combineLossFromSettings:248`, `headerMismatchOutcome:347` (18%), `rockIngestionOutcome:410` (25,000¢ + 2 downtime days), `drydownMoisture:148`, `moistureDiscountCents:193`; machine gates `src/farmbench/engine/machinery.ts#checkMachineConfigure:701`/`#headerCoversCrop:797` and `src/farmbench/engine/machinery-system.ts#applyCombineLoss:1205`.

## Findings at this stage

WW-01 applies: the source-derived horizon impossibility is a valid Critical finding.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.
