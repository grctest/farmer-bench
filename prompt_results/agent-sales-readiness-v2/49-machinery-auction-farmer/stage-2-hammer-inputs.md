# Stage 2 — Hammer inputs

Question: trace `auctionRealisedGrossCents`; do book, condition, hours, age and
seeded noise all move the hammer?

## Verdict

**Works, with two gaps.** Book, condition, hours and seeded noise all move the
hammer. Age moves it only when the machine carries both `acquisitionYearIndex` and
`acquisitionDay`; every opening-fleet machine lacks both stamps, so age is inert for
the starting fleet. The valuation is also capped after the fact by the persisted
resale mark, which can override the hammer basis.

## Source trace and live callers

`src/farmbench/engine/machinery.ts#auctionRealisedGrossCents` (line 2058):

- `conditionFactor = clamp(condition, 0, 100) / 100`, applied once via
  `appraisalResaleCents({ appraisalCents: bookCents * conditionFactor, ... })`.
- `engineHours` depreciation is inside `appraisalResaleCents`
  (`src/farmbench/engine/transaction-friction.ts`): `wear = min(0.6, hours/5000)`.
- `ageYears = machineAgeYearsAt(...)` only when both acquisition stamps exist; with
  either missing it is neutral `0` (the code comment says this is deliberate to
  avoid double-counting hours).
- `haircutPct = USED_MACHINE_SALE_HAIRCUT_PCT` (0.25).
- Noise: `uniform(seed, 'machinery.auction', day, rngPhaseCoordinate(...machineId), 0)`
  mapped to `±AUCTION_MARKET_NOISE_PCT` (0.10).

Live caller chain (no dead seam):

- `src/farmbench/tools/registry/machinery-auction.ts#machineryAuctionQuoteFor`
  calls `auctionRealisedGrossCents`, then caps the result at
  `persisted resaleValueCents × 1.1`.
- `machineryAuctionQuoteFor` is called by
  `src/farmbench/tools/registry/machinery-auction.ts#auctionToolEntries`
  (`settle_machine_auction`) and
  `src/farmbench/tools/registry/quotes.ts#get_auction_quote`.
- `src/farmbench/engine/machinery.ts#auctionHammerWithReserve` also calls
  `auctionRealisedGrossCents` and is used by `src/farmbench/engine/observe-views.ts`
  (observation slice).

## Runtime probe (`--seed 1`, direct engine call)

Input `bookCents 1,000,000`, `condition 60`, `engineHours 3000`,
`acquisition 0:1`, `yearIndex 0`, `day 1`, `machineId planter_8row`:

| variation | grossCents | noisePct |
|---|---:|---:|
| base | 176,562 | −0.0191 |
| `bookCents 1,200,000` | 211,874 | −0.0191 |
| `condition 90` | 264,843 | −0.0191 |
| `day 2` (noise only) | 165,276 | −0.0818 |
| `seed '9'` (noise only) | 191,376 | +0.0632 |
| `yearIndex 4` (age 4) | 83,538 | −0.0718 |
| no acquisition stamp | 176,562 (age ignored) | −0.0191 |

Hours curve (`book 1,000,000`, condition 60): `0h → 441,405`, `2500h → 220,703`,
`3000h → 176,562`, `6000h → 176,562` — the wear term saturates at `0.6` at 3,000
hours, so more hours above 3,000 no longer move the hammer.

## Opening-fleet gaps

- All 10 opening machines have `acquisitionYearIndex`/`acquisitionDay` undefined
  (probed), so `machineAgeYearsAt` is never consulted in the hammer path and age
  contributes `0` regardless of the calendar; the `hours` proxy is deliberately
  replaced by `0` when unstamped.
- `machineryAuctionQuoteFor` caps the realisation by the persisted
  `resaleValueCents`, which for an idle opening machine is not recomputed as the
  calendar advances. For `grain_truck_25t` (resale 165,000; hours 6,500) the raw
  hammer was 626,538 and the settled gross was capped to 181,500.
- Book basis used by the hammer is `fullConditionValueCents(machine)`, whereas NAV
  and the direct-sale quote use `resaleValueCents`; the cap is what keeps the auction
  from liquidating above NAV.

## Fixes

1. Stamp opening-fleet machines with an opening acquisition date (or fall back to a
   calendar-derived ownership age) so the age input is live for the starting fleet.
2. Recompute the persisted `resaleValueCents` in the machinery night pass (it only
   moves on condition changes today), otherwise the authority cap is stale as hours
   and age accumulate.
3. Expose `wear` saturation (`5000h → 0.6`) and the authority cap on the quote
   (`cappedByAuthority` already exists) so the agent can explain a capped hammer.

