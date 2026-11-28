# Stage 9: Harvest execution and quality grading — corn early hybrid

**Stage verdict: Fully functional.** Corn-header scope includes `corn_early`; the 195 bu/ac ceiling bounds the lot.

Evidence classes: **source-verified** = direct read of current `src/` symbol; **committed-artifact** = dated repository artifact; **runtime-probed** = fixed-seed dispatcher probe (none were run); **historical** = prior-audit claim. All claims below are **source-verified** unless labelled otherwise.

## Evidence matrix

| Claim | Exact source symbol | Class | Result |
|---|---|---|---|
| Header | `src/farmbench/engine/machinery.ts#headerCoversCrop:797 / registry-work-order-harvest.ts:171` | source-verified | `corn_header_8row` crop scope includes early corn |
| Loss outcomes | `src/farmbench/engine/harvest.ts#combineLossFromSettings:248/#headerMismatchOutcome:347/#rockIngestionOutcome:410` | source-verified | settings losses, 18% mismatch, 25,000¢ rock damage |
| Ceiling/lot | `src/farmbench/catalog/data/crops/corn_early.json:59-62 / harvest.ts#harvestToInventory:547` | source-verified | 195 bu/ac ceiling bounds the lot; inherited 56 lb/bu and 22% severe gate |

## Complete end-to-end trace

- Harvest: `src/farmbench/engine/harvest.ts#harvestToInventory:547` with `combineLossFromSettings:248`, `headerMismatchOutcome:347` (18%), `rockIngestionOutcome:410` (25,000¢ + 2 downtime days), `drydownMoisture:148`, `moistureDiscountCents:193`; machine gates `src/farmbench/engine/machinery.ts#checkMachineConfigure:701`/`#headerCoversCrop:797` and `src/farmbench/engine/machinery-system.ts#applyCombineLoss:1205`.

## Findings at this stage

No defect.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.
