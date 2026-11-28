# Stage 9: Harvest execution and quality grading — winter wheat

**Stage verdict: Fully functional.** Small-grain header/combine gates, sprout marking and straw byproduct lot are live.

Evidence classes: **source-verified** = direct read of current `src/` symbol; **committed-artifact** = dated repository artifact; **runtime-probed** = fixed-seed dispatcher probe (none were run); **historical** = prior-audit claim. All claims below are **source-verified** unless labelled otherwise.

## Evidence matrix

| Claim | Exact source symbol | Class | Result |
|---|---|---|---|
| Machine gates | `src/farmbench/engine/machinery.ts#checkMachineConfigure:701/#headerCoversCrop:797 / harvest.ts#combineLossFromSettings:248` | source-verified | concave/fan/speed windows; mismatch and rock outcomes |
| Lot integrity | `src/farmbench/engine/harvest.ts#harvestToInventory:547 / crop-quality.ts` | source-verified | integer bushels, 60 lb/bu, 16% severe gate, sprout/grade/dockage persisted |
| Straw | `src/farmbench/engine/harvest-logistics.ts#setStrawFate / crop-completion.ts` | source-verified | `straw_yielding` produces a real byproduct lot with its own quantity |

## Complete end-to-end trace

- Harvest: `src/farmbench/engine/harvest.ts#harvestToInventory:547` with `combineLossFromSettings:248`, `headerMismatchOutcome:347` (18%), `rockIngestionOutcome:410` (25,000¢ + 2 downtime days), `drydownMoisture:148`, `moistureDiscountCents:193`; machine gates `src/farmbench/engine/machinery.ts#checkMachineConfigure:701`/`#headerCoversCrop:797` and `src/farmbench/engine/machinery-system.ts#applyCombineLoss:1205`.
- The annual harvest-window gate currently covers only dry_bean/sugar_beet (`registry-work-order-harvest.ts:171-192`), so winter wheat relies on maturity/trafficability/frost gating.

## Findings at this stage

No double-count path between grain and straw lots.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat needs a 730-day horizon for its `year_offset=1` harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not proof of entity profitability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime is **not re-probed**.
