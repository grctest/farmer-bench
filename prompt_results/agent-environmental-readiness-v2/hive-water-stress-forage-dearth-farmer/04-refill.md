# Stage 4 — Refill

Question: does the water action restore the reserve once with a real cost, and can it be repeated under a unique id?

## What works

- **source-verified** `manage_bees action=water` hauls `quantityL` at `colonyWaterHaulCostCents` (2 cents/L, capped at 300 L per call), posts a balanced `utilities`/`cash` entry, checks cash, and refuses an inactive colony.
- **source-verified** the posting carries an idempotency key `colony-water-haul:<year>:<day>:<colonyId>:<actionId>`, so a repeat on the same day is `ALREADY_APPLIED`, while a new `actionId` (or a new day) allows another haul - idempotent and repeatable.
- **source-verified** the haul is a direct-charge chore with apiary chore capacity accounting.

## Gaps

- **source-verified** `costCents` is computed from the requested `quantityL`, but the stored water is `min(maxWaterL, current + quantityL)` (`registry-livestock-bees-actions.ts:525`). A near-full tank charges for litres it cannot hold (prompt caveat confirmed).
- There is no automatic water source (pond, trough, stream) for the apiary - every litre is hauled at a flat rate regardless of water proximity, even though a `water_point` site is scored as nearby water.
- The price is a flat constant, not tied to distance or source.

## Fix

- Charge on `newWater − current` (the litres actually added), or refuse a request above remaining capacity with the max.
- Credit free/natural refill when the colony sits near a water body or a filled trough, using the geography basis already computed at placement.
