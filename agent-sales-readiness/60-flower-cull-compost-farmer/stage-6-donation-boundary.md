# Stage 6 — Donation boundary

`lotConsumptionBlock` and `UNSOUND_LOT_GRADES` must stop an unsound cull lot from being laundered through the food-bank donation outlet for standing credit. The gate is live and replay-safe; the flower cull grade is not on the unsound list.

## What works

- `lotConsumptionBlock` (`food-safety.ts:437` onward) returns named blocks with enabling tools: `RESIDUE_HOLD_ACTIVE` → `get_food_safety_status`, `UNSOUND_LOT` (quarantine or grade in `UNSOUND_LOT_GRADES`) → `sample_lot`, `TRACEABILITY_INCOMPLETE` → `record_chain_audit` (`:437-470`).
- `UNSOUND_LOT_GRADES` (`food-safety.ts:408-416`) is a lowercase set of seven unsound grades; `lotConsumptionBlock` lowercases the lot grade before the membership test (`:457`).
- The food-bank outlet calls the same gate (`community.ts:354`) with the caller's seed, so donation and neighbour sale cannot disagree. `deriveDonationTransferId` (`community.ts:253-259`) makes receipts replay-safe by clock/neighbour/lot id, and `FoodBankIntakeState` caps daily donations (`community.ts:240-242,283`).
- Donated standing is neutralized in NAV: `environmentalQualityBreakdown` subtracts donated points above the neutral baseline (`scoring.ts:408-418`), so a gift books no NAV credit.

## What is broken or missing for an AI agent

- **A `florist_cull` lot is not blocked.** `UNSOUND_LOT_GRADES` (`food-safety.ts:408-416`) does not include it; the lot passes the soundness check and only has to satisfy traceability (`:461-470`). An agent can donate a cull flower lot and receive standing points.
- `resolveDonationLot` (`community.ts:262-268`) falls back to a product-id match when no lot id is given; if a product mixes sound and cull lots, the donation may resolve to the wrong lot (F-06).
- The standing points are neutralized in **NAV only** (`scoring.ts:408-418`); `donationStandingPoints` still change neighbour standing, which feeds other priced access (`community.ts#communityStandingMultiplier`). There is no flower-specific "no standing for cull" rule.
- No regrade tool exists to clear a cull grade, so a wrongly blocked lot has no recovery path (`food-safety.ts:404-415` documents the requirement).

## How to fix

1. Add `florist_cull` (and `florist_cull`-style variants) to `UNSOUND_LOT_GRADES` (`food-safety.ts:408-416`) and assert the gate returns `UNSOUND_LOT` with `enablingTool: 'compost_flower_cull'` for such lots.
2. Require an explicit `lotId` for flower donations in `resolveDonationLot` (`community.ts:262-268`) rather than the product fallback.
3. Keep NAV neutralization (`scoring.ts:408-418`) but add a cull-specific standing exclusion at the donation handler.

## Evidence

- `src/farmbench/engine/food-safety.ts:404-470`; `engine/community.ts:240-242,253-283,354`; `engine/scoring.ts:408-418`; `tools/registry/community.ts:1228-1267`.
- Exact probe: `bun run farmbench run --driver scripted_farm_year --seed 1`, then `invokeTool('donate_product', { product: 'sunflower_flowers', lotId: '<cull-lot>', neighbourId: '<id>' })`. Fixed seed 1. Observed ledger delta: **not captured** — `bun` unavailable (F-10); source-predicted: no `UNSOUND_LOT` block because the grade is absent from `UNSOUND_LOT_GRADES`, so standing points accrue. [[lat.md/community-welfare#Community standing#Food-bank donation outlet]]
