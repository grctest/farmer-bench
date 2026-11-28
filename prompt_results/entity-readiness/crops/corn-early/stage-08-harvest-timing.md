# Stage 8: Harvest timing: right, too early, too late — corn early hybrid

**Stage verdict: Fully functional.** Earlier Sep 5-Oct 15 window, with the inherited corn grain-handling profile resolved at harvest.

Evidence classes: **source-verified** = direct read of current `src/` symbol; **committed-artifact** = dated repository artifact; **runtime-probed** = fixed-seed dispatcher probe (none were run); **historical** = prior-audit claim. All claims below are **source-verified** unless labelled otherwise.

## Evidence matrix

| Claim | Exact source symbol | Class | Result |
|---|---|---|---|
| Window | `src/farmbench/catalog/data/crops/corn_early.json:45-57` | source-verified | Sep 5-Oct 15, year_offset 0 |
| Inherited profile | `src/farmbench/engine/postharvest.ts:167 / crop-completion.ts:374,425` | source-verified | corn profile supplies 13-15% safe, 56 lb/bu, 22% severe, shrink and drying fee |
| Moisture | `src/farmbench/engine/harvest-moisture.ts#estimateFieldHarvestMoisturePct:30 / harvest.ts#drydownMoisture:148` | source-verified | drydown forecast published before the combine is booked |

## Complete end-to-end trace

- Harvest: `src/farmbench/engine/harvest.ts#harvestToInventory:547` with `combineLossFromSettings:248`, `headerMismatchOutcome:347` (18%), `rockIngestionOutcome:410` (25,000¢ + 2 downtime days), `drydownMoisture:148`, `moistureDiscountCents:193`; machine gates `src/farmbench/engine/machinery.ts#checkMachineConfigure:701`/`#headerCoversCrop:797` and `src/farmbench/engine/machinery-system.ts#applyCombineLoss:1205`.
- The shorter season reduces, but does not eliminate, late-frost exposure.

## Findings at this stage

No separate defect; the alias is a live resolution, not a missing profile.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.
