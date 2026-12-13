# Stage 4 - Refill

Does the water action restore the reserve once with a real cost, and can it be repeated
under a unique id?

**Verdict: YES for cost and idempotency, with two consistency defects.**

## Source path

`src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#manageBeesWater`
(lines 434-560), reached by `manage_bees action=water`
(`registry-livestock-bees.ts`, line 210).

- Cost: `colonyWaterHaulCostCents(quantityL)` at `WATER_HAUL_CENTS_PER_L = 2`
  (`src/farmbench/engine/bees.ts`, lines 160-164), capped at 300 L (600 cents), posted as
  `utilities` debit / `cash` credit with a once key (lines 529-538).
- Idempotency: key `colony-water-haul:<year>:<day>:<colonyId>:<actionId|default>`
  (lines 486-492); a repeat with the same key returns `ALREADY_APPLIED` before any posting
  (lines 493-509).
- Capacity: `newWater = min(300, (waterL ?? 0) + quantityL)` (line 523).
- Guards: active colony, worker chore capacity (`beeChoreBlocked(state, 'water', ...)`),
  funds, quantity bounds.

## Defect 1 - implicit reserve is dropped

The engine consumes from `waterL ?? 4` (`consumeColonyWater`, `bees.ts`, line 130) but the
refill adds to `waterL ?? 0` (line 523) and the status readout shows `waterL ?? 0`
(`registry-livestock-bees.ts`, line 196). Hauling 1 L to a never-watered colony takes it
from an effective 4 L to 1 L. This is HWS-02.

## Defect 2 - paying for water that is not delivered

The cost is computed from the requested `quantityL`, not from the headroom
`min(quantityL, 300 - current)`. A colony at 295 L that requests 100 L pays 200 cents and
receives 5 L. This is HWS-03.

## Repeatability

A second haul on the same day succeeds only with a different `actionId`; without one the
default key blocks it. That is a deliberate idempotency choice, but it means the same-day
repeat is controlled by an opaque caller string rather than by need, and multiple hauls can
be charged against a nearly full tank under distinct ids.

## References

- Design intent: `lat.md/livestock.md#Apiary`.
- Source: `src/farmbench/engine/bees.ts#colonyWaterHaulCostCents`,
  `src/farmbench/engine/bees.ts#WATER_HAUL_CENTS_PER_L`.
