# 06 — Sale: does a condemned lot block sale, and does clean honey settle to cash?

## What the design says

`lat.md/livestock.md` (Apiary) says honey is harvested into a saleable lot via
`harvestApiaryHoney`, honey gets withdrawal holds, and the buyer-standing and
residue gates run through `honeyTradeBlocked` /
`apiarySaleBlocked`. `lat.md/compliance-trade.md` covers the food-safety
traceability gate for residue-tested products.

## What the code does (source-verified)

- `manage_bees action=harvest` calls `harvestApiaryHoney`
  (`src/farmbench/tools/livestock/registry-apiary-harvest.ts:64`). It builds
  the `honey_extracted` lot with `id`, `productId`, `quantity` (floored lb),
  `unit`, `valueCents`, `grade` and optional hold/oversupply fields
  (`:340-365`). **It stamps no `origin`, `seedLot`, `harvestReport` or
  `processedFromLotId` field.**
- Honey is residue-tested: `honey_extracted` is in `RESIDUE_TESTED_PRODUCTS`
  (`src/farmbench/engine/food-safety.ts:17-29`). `sell_product` therefore
  requires `traceabilityComplete(lot)` (`food-safety.ts:463`) for every lot
  with quantity > 0 (`registry-livestock-sales.ts:850-862`).
- A sale is also blocked by `apiarySaleBlocked` (`food-safety.ts:1060`):
  unresolved residue `HONEY_RESIDUE_VIOLATION`, or an active treatment
  withdrawal `HONEY_WITHDRAWAL_ACTIVE` (`registry-apiary-harvest.ts:41-62`,
  `registry-livestock-sales.ts:558`).
- The existing unit test works around this by manually injecting an `origin`
  into the harvested lot before selling
  (`tests/unit/runner/apiary-tools.test.ts:48-55`).

## Runtime probe (seed 1)

- Day 240 harvest of the untreated colony: `OK`, lot `HNY-0-240-evening-3`,
  13 lb, `valueCents 5850`, grade `B`. The persisted lot has **no** origin or
  lineage field.
- `sell_product { product: 'honey_extracted', quantity: 13 }` →
  `TRACEABILITY_INCOMPLETE` with `lotIds: ['HNY-0-240-evening-3']` and
  `enablingTool: 'manage_livestock action:inspect'`.
- `sample_lot` on the lot → `UNKNOWN_PROGRAMME` (it is a specialty-contract
  tool, not a lineage stamp). Re-selling still returned
  `TRACEABILITY_INCOMPLETE`.
- After a forced treatment the state-level residue flag blocks sale with
  `HONEY_RESIDUE_VIOLATION` (`enablingTool: 'clear_honey_residue'`), including
  lots harvested before the treatment.
- During the 56-day withdrawal the sale/harvest paths correctly block with
  `HONEY_WITHDRAWAL_ACTIVE`.

**Verdict: condemned lots do block sale, but clean honey does NOT settle to
cash.** The harvested-lot traceability gap breaks the only honey revenue outlet
on the public tool surface.

## What works

- Withdrawal and residue holds are enforced at every honey outlet (spot,
  auction, processor) and cannot be bypassed by caller arguments.
- `clear_honey_residue` exists with a persisted-evidence precondition
  (`food-safety-residue-lab.ts:458`).

## What is broken or missing for an AI agent

1. **No traceability lineage is stamped on harvested honey**, so every
   `sell_product` call on honey is rejected. The test's manual `origin`
   injection shows the intended shape but is not wired into the harvest
   action. This blocks the whole profit loop.
2. The `TRACEABILITY_INCOMPLETE` error's `enablingTool` points at
   `manage_livestock action:inspect` / `sample_lot`, neither of which can fix
   the lot; the agent is left in a dead end.
3. After a forced treatment, the residue flag blocks **all** farm honey,
   including lots extracted before the treatment; the agent is not warned
   about that blast radius (see [04-forced-treatment.md](04-forced-treatment.md)).

## Fixes

- In `harvestApiaryHoney` (`registry-apiary-harvest.ts:349-365`) stamp a
  lineage field on the new lot, e.g.
  `origin: { herdId: 'apiary', day: state.clock.day, yearIndex: state.clock.yearIndex }`
  (with the colony id and lot id available in `chainAudit`).
- Extend `traceabilityComplete` (`food-safety.ts:463-485`) to accept an apiary
  origin/colony-id lineage field, and publish `sample_lot` only for products
  that actually support it.
- Add a regression test that harvests and sells honey **without** manually
  injecting an origin.
