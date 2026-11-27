# Stage 5 — Harvest and postharvest

**Question:** Do `harvest_field`, `build_postharvest_line`, `process_harvest_lot` and status produce positive-quantity `*-GRADED` lots with daily capacity, labor/energy, trim loss, grade-table pricing and caller-price rejection?

## Evidence matrix

| Claim | Source | Class | Status |
|---|---|---|---|
| `buildPostharvestLine` / `processHarvestLot` exported and tool-backed | `src/farmbench/engine/postharvest.ts` lines 320,397; `cropAnimalExpansionToolEntries` lines 80,106 | source-verified | Pass |
| Source-lot consumption and graded-lot mint | `postharvest.ts#processHarvestLot`; v2 fix in `lat.md/agent-readiness.md` (mints a graded saleable lot) | source-verified | Pass |
| `settledLotPriceCents` is the sale authority; caller prices ignored | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` line 205; `tools/registry/markets-specialty.ts:1299` echoes caller price as unused | source-verified | Pass |
| Grade table and energy/labor are live | `engine/postharvest.ts` grade table and labour derivation; `advancePostharvestNight` in `labor-system.ts` | source-verified | Pass |
| Capacity is per-day and bounded | `postharvest.ts` capacity checks in `buildPostharvestLine`/`processHarvestLot` | source-verified | Pass |
| State invariants cover expansion assets | `engine/state/invariants-extra.ts#assertExpansionState` line 110 | source-verified | Pass |

## Trace

- **Public tools:** `harvest_field` (work order), `build_postharvest_line`, `process_harvest_lot`, `get_postharvest_status`, `get_inventory`.
- **Handler:** harvest completion mints a raw graded lot; `processHarvestLot` consumes the source lot, applies trim loss and daily line capacity, and mints a positive-quantity `*-GRADED` lot with a grade stamp.
- **Engine mutation:** inventory lots, line capacity used, labor/energy charges, grade table value.
- **Night caller:** `advancePostharvestNight` in `labor-system.ts#runNightDomainPasses`.
- **Observation:** line status shows capacity remaining and lots; sale previews use `settledLotPriceCents`.
- **Ledger/NAV:** labor/energy post at processing; graded lots valued in NAV and at sale.

## What works

The postharvest chain is a real value-adding step: raw lots are consumed once, graded lots are minted with positive quantities, and the engine price authority is used at sale so a caller cannot overprice a bunch or specialty lot.

## What is broken or missing

Daily line capacity can block a large harvest lot, leaving raw inventory to decay; no single view projects `capacityLbPerDay` against the pending raw lots. `processHarvestLot` consumes its source lot (v2 fix minted the graded lot), so a mis-targeted call destroys provenance. No runtime probe verified positive-quantity lots across a full season.

## Fix

Add `pendingRawLb`, `capacityLbPerDay` and `projectedProcessingDays` to `get_postharvest_status`, and require a `confirmLotId` on `process_harvest_lot` when multiple raw lots match a crop.

## Regression scenarios

- **Positive:** harvest 1,000 lb, process through a line with 500 lb/day → two positive `*-GRADED` lots over two nights, one labor/energy posting per batch.
- **Negative:** process a lot twice → `SOURCE_CONSUMED` with no second mint and no extra charge.
