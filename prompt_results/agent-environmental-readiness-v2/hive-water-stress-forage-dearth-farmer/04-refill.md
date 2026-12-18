# Stage 4 — Refill

Question: does the water action restore the reserve once with a real cost, and can it be repeated
under a unique id?

**Answer: yes — a costed, once-keyed haul posts cash and refills the reserve, repeatable under a
new action id/day — but it charges requested litres rather than litres actually stored, and it
has no natural source.**

Design intent (`lat.md`): `lat.md/tool-plumbing.md#Bees and apiary` says bee watering is a
separate handler and that `manage_bees` wraps its ten direct-charge chores with
`withApiaryChoreCount`; it does not describe the haul price or capacity.

## What works

- **source-verified** dispatch is live and reachable from the public tool surface:
  `tools/livestock/apiary.ts#apiaryToolEntries` (order 82, `manage_bees`) →
  `tools/livestock/registry-livestock.ts:3644` re-export →
  `tools/livestock/registry-livestock-bees.ts#manageBees` (358–370) → `manageBeesCore` line 210
  (`action === 'water' → manageBeesWater`).
- **source-verified** `tools/livestock/registry-livestock-bees-actions.ts#manageBeesWater`
  (436–562) validates `quantityL` as finite, positive and ≤ 300 L (445–458), rejects an unknown
  or inactive colony (459–472), checks the worker/chore gate first (`beeChoreBlocked`, 66–88,
  line 442), and checks cash (512–524, with `borrow_operating_line` as enabling tool).
- **source-verified** the price is engine-owned: `bees.ts#colonyWaterHaulCostCents` (159–163)
  returns `round(min(300, quantityL) * WATER_HAUL_CENTS_PER_L)` with
  `WATER_HAUL_CENTS_PER_L = 2` (`bees.ts:97`).
- **source-verified** real settlement: a balanced `utilities` debit / `cash` credit ledger entry
  is posted (531–540) and `finance.cashCents` is re-derived from the ledger (541, 547). The once
  key is `colony-water-haul:<yearIndex>:<day>:<colonyId>:<actionId>` (488–494); a repeat returns
  `ALREADY_APPLIED` (495–511), while a new `actionId` (or new day) is accepted — so it is both
  idempotent and repeatable.
- **source-verified** the reserve is actually increased: `newWater = min(maxWaterL, (waterL ?? 0)
  + quantityL)` is written back to the colony (525–530), and `manageBees` records a per-phase
  `choreCount`/`choreCapacityBound` via `withApiaryChoreCount`
  (`registry-livestock-bees.ts:63–166,358–370`), matching
  `lat.md/tool-plumbing.md#Bees and apiary`.

## Gaps

- **source-verified — [Medium-High]** over-pricing near capacity: `costCents` is computed from the
  *requested* `quantityL` (line 473) but the stored amount is clamped to 300 L (line 525). A
  299 L tank topped up with 50 L pays for 50 L and stores 1 L. The response returns both
  `costCents` and `newWaterL` (551–559) but no overfill indicator (F2).
- **source-verified — [Medium]** no natural water source: every litre is hauled at a flat 2 c/L
  even when a `water_body` neighbour or `water_point` site is present. `observe-views.ts:4346–4355`
  already derives nearby water neighbours and `apiary-quality.ts#geographyForageFactor` scores
  siting, but neither affects the haul price (F5).
- **source-verified — [Low]** the flat rate ignores distance/source, so the only lever the agent
  has is "haul less", which conflicts with the draw it cannot forecast (`01-orientation.md`).
- **source-verified — [Low–Medium]** the agent cannot see `maxWaterL`/remaining capacity in the
  readout, so it is likely to hit the over-pricing case (F6).

## Fix

- `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts#manageBeesWater`: compute
  `current = colony.colony.waterL ?? 0`, `addedL = max(0, min(maxWaterL, current + quantityL) -
  current)`, then charge `colonyWaterHaulCostCents(addedL)`; reject `quantityL > maxWaterL - current`
  with `VALIDATION_ERROR` and `maxAddL`, or publish `addedL`/`overfillL` in the OK `data`. Keep the
  `colony-water-haul:` once key unchanged.
- For a natural source, gate a free/cheap daily allowance on the persisted `water_body`
  neighbour/geography basis in `observe-views.ts:4346–4355`, charging haul only above it; or
  parameterise `src/farmbench/engine/bees.ts#WATER_HAUL_CENTS_PER_L` by siting geography.
- Expose `maxWaterL`/`litresToFull` through `src/farmbench/engine/bees.ts#colonyWaterObservation`.

## Resolved since prior audit

Confirmed here: the water haul is costed, posts a balanced ledger entry, carries an idempotency
key, is repeatable under a unique id/day, and is dispatched from the public `manage_bees` tool.
The earlier "action missing / no cost" seams are resolved; only the capacity-pricing and
natural-source seams remain.

Evidence: **source-verified**; no runtime dispatcher probe or test executed.
