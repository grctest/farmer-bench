# Stage 2 - Hammer inputs

Question: trace `auctionRealisedGrossCents`; do book, condition, hours, age and
seeded noise all move the hammer?

## Design intent

`lat.md/machinery-labor.md#Acquisition and auctions` says auction outcomes depend
on `machineAgeYears`, `USED_MACHINE_CONDITION` and `AUCTION_COMMISSION_RATE`,
with `auctionMeetsReserve` and `auctionRealisedGrossCents` deciding the sale.
`auctionRealisedGrossCents` is documented as gross before the fees
`auctionSettlement` applies. The prompt's Lens also names book, condition,
hours, age and seeded noise.

## Code trace

`src/farmbench/engine/machinery.ts#auctionRealisedGrossCents` (lines 1954-2010):

```
conditionFactor = clamp(condition, 0, 100) / 100
hoursFactor     = 1 / (1 + engineHours / AUCTION_HOURS_SCALE)     // scale 4000
ageYears        = machineAgeYearsAt(input, { yearIndex, day })     // date, else hours/1000
ageFactor       = max(AUCTION_MIN_AGE_FACTOR, 1 - ageYears * 0.04) // floor 0.4
draw            = uniform(seed, 'machinery.auction', day,
                          rngPhaseCoordinate(yearIndex, 'auction', 'machine', machineId), 0)
noisePct        = round((draw - 0.5) * 2 * 0.1, 4)                 // ±10%
grossCents      = round(bookCents * conditionFactor * hoursFactor * ageFactor * (1 + noisePct))
```

Live callers (not advisory-only):

- `src/farmbench/tools/registry/machinery-auction.ts#settle_machine_auction`
  (lines 213-229) with `bookCents = fullConditionValueCents(machine)`, the
  persisted acquisition date when present, and `seed = context.seed`.
- `src/farmbench/tools/registry/quotes.ts#getAuctionQuote` (lines 553-586), the
  read-only pre-listing quote - unreachable for `machineId` through the
  dispatcher (see stage 1 / F49-01).
- `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices`
  (lines 1509-1518) through `auctionHammerWithReserve`
  (`src/farmbench/engine/machinery.ts`, lines 2033-2050).

## Probe (`--seed 1`, opening utility tractor, book 2,769,231c, condition 65, 3,200 h)

```json
{
  "base":          { "grossCents": 934384, "noisePct": 0.0618 },
  "doubleBook":    { "grossCents": 1868768, "noisePct": 0.0618 },
  "condition50":   { "grossCents": 718757, "noisePct": 0.0618 },
  "hours8000":     { "grossCents": 433214, "noisePct": 0.0618 },
  "acqDateSameDay": { "grossCents": 1061800, "noisePct": 0.0618 },
  "nextDayNoise":  { "grossCents": 960344, "noisePct": 0.0913 },
  "otherSeedNoise":{ "grossCents": 814000, "noisePct": -0.075 }
}
```

All five named inputs move the hammer:

| Input | Evidence |
|---|---|
| Book | doubled book doubles gross exactly (`934,384` -> `1,868,768`) |
| Condition | `65 -> 50` gives `718,757` (= base x 50/65) |
| Hours | `3,200 -> 8,000` gives `433,214` |
| Age | a persisted same-day acquisition date (0 years) gives `1,061,800` instead of the 3-year hours proxy |
| Noise | day 2 gives `+9.13%`; seed 2 gives `-7.5%` |

## Observations for an agent

- Hours move the hammer through **two** multiplicative channels when no
  acquisition date is stamped: `hoursFactor` and the age fallback
  `machineAgeYears(engineHours)`. The same machine at 8,000 h is penalised twice
  (F49-14, low severity; documented as a "provisional age" fallback in
  `machinery.ts#machineAgeYears`).
- The noise is keyed by `(seed, day, yearIndex, machineId)` only. Phase, listing
  id and attempt number are absent, so a relist and a second settlement on the
  same day reproduce the identical draw (F49-06; probed in stage 7).
- `AUCTION_MARKET_NOISE_PCT` is 0.1, so a hammer is always within ±10% of the
  deterministic part; the reserve decision still has an irreducible 10% band
  unless the estimate is read on the settlement day (which the observation
  does supply for open lots).

## Verdict

**Works.** The hammer is a real, deterministic, multi-factor engine value with
three live callers; no input is cosmetic.
