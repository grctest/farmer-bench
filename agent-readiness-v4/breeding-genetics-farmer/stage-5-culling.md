# Stage 5 — Culling (v4)

## Intended behavior

`prompts/47` §3.5 requires cull values, arrival standstills on resale, and sale-gate checks on improved animals.

## Current state

**Works — BG-08 FIXED.** `cull_livestock` now runs the full gate chain before payout: `arrivalStandstill`, `herdQuarantined`, `checkLivestockSaleAllowed` and `saleGateForHerd` (`src/farmbench/tools/registry/animal-care.ts:637-671,883-905`), matching `manage_livestock sell`/`auction` (`src/farmbench/tools/livestock/registry-livestock.ts:1346-1389`, `registry-livestock-depth.ts:223-245`). The v3 same-day cull payout bypass is closed. Cull value derives from `cullValueCents`/weight × condition × catalog price (`src/farmbench/engine/livestock-breeding.ts:136-155`).

**Broken/missing.** BG-13 still-open: no EPD premium or inbreeding discount reaches the cull/auction settlement, so a genetically improved animal sells for the same price as an unimproved one. Source-verified, runtime cull-gate probe not re-probed in v4.

## Fix

None for the gate chain; add a catalog-backed EPD premium/inbreeding discount to sale settlement under BG-13.

## Verdict

Culling is now properly gated; the genetic value of the animal is still ignored by pricing.
