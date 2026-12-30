# Stage 3 — Depreciation

## Scope

`AUCTION_AGE_DEPRECIATION_PER_YEAR`: does age actually reduce realised price at
settlement?

## Verdict

**Age does reduce realised price, but not through the named constant.**
`AUCTION_AGE_DEPRECIATION_PER_YEAR` is **dead**.

- `AUCTION_AGE_DEPRECIATION_PER_YEAR = 0.04` is declared at
  `src/farmbench/engine/machinery.ts#AUCTION_AGE_DEPRECIATION_PER_YEAR` and has
  **zero live callers** anywhere in `src/farmbench` or `tests` (grep returns only
  the declaration). Its siblings `AUCTION_HOURS_SCALE` and
  `AUCTION_MIN_AGE_FACTOR` are likewise unused; a comment above them says they
  were removed from the hammer.
- The live age curve is a hard-coded `0.05` per year inside
  `src/farmbench/engine/transaction-friction.ts#appraisalResaleCents`
  (`aging = Math.min(0.4, ageYears * 0.05)`), consumed through
  `realisticResaleValueCents`.

Live settlement chains that use age:

- `sell_machine` → `machineSaleQuoteCents(machine, state.clock)` →
  `realisticResaleValueCents(..., clock)` → `machineAgeYearsAt` → `appraisalResaleCents`.
- `auctionRealisedGrossCents` (`machinery.ts#auctionRealisedGrossCents`) passes
  `ageYears = 0` when unstamped (deliberate, to avoid double-counting hours) and
  otherwise `machineAgeYearsAt(..., {yearIndex, day})`.

## What works

- Age genuinely reduces a realised quote once a machine carries an acquisition
  date (probe: 1,140,000c at age 0 vs 712,500c at age 3 for the same machine).
- The age factor is capped at 0.4, so age can never zero a machine.

## What is broken

- The published constant that the docs and prompt name does nothing; the real
  curve is an undocumented magic number (`0.05`) in another module. Anyone
  auditing or tuning depreciation at `AUCTION_AGE_DEPRECIATION_PER_YEAR` changes
  nothing.
- For almost every machine the age input is inert because no acquisition date is
  stamped (see [stage-2-age-proxy.md](stage-2-age-proxy.md)); only `bulk_tank`
  ages on the calendar.

## Fixes

- Either delete `AUCTION_AGE_DEPRECIATION_PER_YEAR`, `AUCTION_HOURS_SCALE` and
  `AUCTION_MIN_AGE_FACTOR` from `src/farmbench/engine/machinery.ts`, or make
  `AUCTION_AGE_DEPRECIATION_PER_YEAR` the single constant imported by
  `transaction-friction.ts#appraisalResaleCents`'s `aging` term and delete the
  literal `0.05`.
- Fix the age-stamp reachability in `buy_machine`/`scenario.ts` so the depreciation
  path is live for the whole fleet.

## Evidence

| Claim | Evidence |
|---|---|
| `AUCTION_AGE_DEPRECIATION_PER_YEAR` has zero callers | `source-verified` — grep over `src/farmbench`, `tests` |
| Live age depreciation is `0.05`/yr in `appraisalResaleCents` | `source-verified` — `transaction-friction.ts` |
| Age lowers a stamped quote | `runtime-probed` (pure helper, seed 1) |
| Auction zeroes unstamped age | `source-verified` — `auctionRealisedGrossCents` |
