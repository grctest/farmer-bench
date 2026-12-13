# Gate 10 - Repeatable and economical

A second pond cycle must reach terminal state without harness faults; guard paths
must fail safely; support cost must stay separate from economic viability.

## Complete trace tuple

| Element | Value |
|---|---|
| Public tool/action and schema | Harvest, then `stock_fish_pond` again on the same pond; `build_fish_pond` up to `MAX_FISH_PONDS` |
| Registration/availability predicate | Pond unstocked after harvest; pond count below 20 |
| Handler | `stockFishPond`, `harvestFishPond`, `buildFishPond` |
| Engine mutation | Harvest clears cycle fields (not stocking stamps); restock rewrites fingerlings and resets growth/health/survival |
| Scheduler/Night caller | `advanceAquacultureNight` |
| Persisted state | Pond record persists across cycles; structure remains |
| Observation/alert | Status and notices
| Recovery action | Restock
| Buyer/disposal gate | Sale gate per lot |
| Ledger/NAV settlement | Second cycle repeats the same postings; the prior basis was never relieved, so it compounds on `livestock`
| Exact source symbol | `animal-enterprises.ts#harvestFishPond` (:1386-1444), `#stockFishPond` (:1202-1281) |
| Evidence class | source-verified (no runtime)

## Assessment

**Not verifiable without runtime; source support partial.** Guards fail safely with
codes before charging (`POND_NOT_STOCKED`, `ALREADY_STOCKED`, `OUT_OF_SEASON`,
`FINGERLING_CAP_EXCEEDED`, `INVALID_QUANTITY`, `INSUFFICIENT_FUNDS`). But the second cycle
inherits the unrelieved first-cycle basis and stale `stockedYearIndex` (F6), and the
provisional fish price (500c/lb, `FISH_PROVISIONAL_PRICE`) is not a verified
economic result. Support cost (capital 400,000c/acre, fingerlings 200c + feed 100c,
care 500c/day, repair 400c/point) is separate from any asserted margin.
