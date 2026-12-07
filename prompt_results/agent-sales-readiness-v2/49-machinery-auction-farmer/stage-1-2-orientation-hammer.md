# Stages 1-2 - Orientation and hammer inputs

## Stage 1 - Orientation
Does `buildObservation` surface auction lots, reserve guidance and hammer
estimates before listing?

**Result: mostly works, with a basis mismatch.**

| Gate | Evidence | Class |
|---|---|---|
| Open machine listings surfaced | `observe-views.ts:978-981` filters `state.machineAuctions` to `status === 'open'` | source-verified |
| Reserve shown | `observe-views.ts:1009` `reserveCents: listing.reservePriceCents ?? 0` | source-verified |
| Hammer estimate shown | `observe-views.ts:995-1004` calls `auctionHammerWithReserve(...)` | source-verified |
| reserveMet shown | `observe-views.ts:1012` | source-verified |
| Enabling tool named | `observe-views.ts:1013` `enablingTool: 'settle_machine_auction'` | source-verified |
| Estimate basis == settlement basis | **NO**: observe uses `machineBookValueCents` (`observe-views.ts:993-994`), settle uses `fullConditionValueCents` (`machinery-auction.ts:198`) | source-verified |
| Pre-listing quote | `list_machine_auction` returns `dealerQuote` (`machinery-auction.ts:111-115`) | source-verified |

The auctions slice only appears once a listing exists, so an agent gets no
hammer/reserve guidance *before* it lists. That is acceptable because the
reserve is a listing argument, but the displayed estimate can disagree with the
settled hammer (see finding MA-2).

## Stage 2 - Hammer inputs
Trace `auctionRealisedGrossCents`: do book, condition, hours, age and seeded
noise all move the hammer?

`src/farmbench/engine/machinery.ts:1822-1878`:

| Input | Term | Evidence |
|---|---|---|
| book | `bookCents * ...` | `machinery.ts:1873` |
| condition | `conditionFactor = clamp(condition,0,100)/100` | `machinery.ts:1853` |
| engine hours | `hoursFactor = 1/(1 + hours/AUCTION_HOURS_SCALE)` (`AUCTION_HOURS_SCALE = 4000`) | `machinery.ts:1700,1854` |
| age | `ageFactor = max(0.4, 1 - ageYears*AUCTION_AGE_DEPRECIATION_PER_YEAR)` (`0.04`, floor `0.4`) | `machinery.ts:1703-1705,1855-1859` |
| seeded noise | `uniform(seed,'machinery.auction',day,rngPhaseCoordinate(yearIndex,'auction','machine',machineId),0)` → `noisePct` in ±10% | `machinery.ts:1694,1860-1868` |

**Result: fully functional.** Every named input changes the hammer. Age comes
from `machineAgeYearsAt` (calendar age when an acquisition date is stamped,
otherwise the `machineAgeYears` hours proxy at 1,000 h/yr), so hours also feed
age indirectly when no date exists (`machinery.ts:1712-1758`).

## Trace summary
- Public action: `list_machine_auction` (`machinery-auction.ts:29`), `settle_machine_auction` (`:123`).
- Handler: `machinery-auction.ts:35-117`, `:129-350`.
- Engine: `auctionRealisedGrossCents`, `auctionHammerWithReserve`, `auctionSettlement`.
- Persisted state: `state.machineAuctions` listing rows; machine removed on sale.
- Observation: `auctions` slice (`observe-views.ts:986-1037`).
- Ledger/NAV: cash debit on settle (`machinery-auction.ts:268-305`); NAV machinery bucket `scoring.ts:574-577`.
- Runtime: **not re-probed**.
