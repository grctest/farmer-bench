# Findings and fixes - apiary-orchard pollination-grade farmer

Resolved items in the prompt (`rentedHivesForField`, `contractBloomSpray` live; graded-lot NAV single authority) are not re-reported.

## F106-01 - Standard orchard blocks cannot bear inside 365 days (Medium)

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/perennial-blocks.ts#PERENNIAL_PROFILES` - apple `bearingAgeYears: 4` (114-121), grape 3 (130-137), peach 3 (146-153), cherry 5 (162-169), strawberry 1 (183-190); `#harvestBlock` refuses `NOT_BEARING` (981); `#perennialBlockView` publishes `yearsToBearing` and `bearsWithinHorizon` (1521-1560).
- **Why:** the orchard half of this persona is impossible in one season for every block except strawberry; renting hives to an apple block cannot change a grade that is never harvested.
- **Fix:** add a fast-bearing orchard profile (or a one-year nursery-to-fruit path) with explicit provisional tags, and keep the horizon flag for the rest.
- **Positive regression:** a strawberry block plus rented hives harvests in-season; an apple block reports `bearsWithinHorizon: false`.
- **Negative regression:** non-bearing blocks still refuse harvest with `NOT_BEARING`.

## F106-02 - Bloom-spray breach never docks fruit grade (Medium)

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/apiary-gates.ts#contractBloomSpray` (144-174) and its only consumer `src/farmbench/engine/bees.ts` contract settlement (~1711). No call from `perennial-blocks.ts#harvestBlock` or `#perennialBlockFactor`.
- **Why:** the breach prices only the apiary fee; the orchard's grade is unaffected, so the persona's premise (breach changes the fruit grade) is not implemented.
- **Fix:** thread a persisted bloom-spray breach record onto the block (or read the same helper at harvest) and apply a bounded grade or yield penalty in `harvestBlock`, symmetric with the pollination benefit.
- **Positive regression:** spraying during bloom beside rented hives lowers the harvested fruit grade or yield.
- **Negative regression:** a coordinated spray (pollinator notice) or no hives leaves the grade unchanged.

## F106-03 - Orchard+apiary margin unproven (High, economic)

- **Evidence class:** committed-artifact (absence).
- **Where:** no orchard-only or orchard+apiary attempt; mixed reference unprofitable on seeds 1-3.
- **Fix:** add a strawberry-block + apiary driver with paired evidence and a provisional band.
- **Positive regression:** 365-day attempt completes with invariants holding.
- **Negative regression:** no-op golden hash unchanged.
