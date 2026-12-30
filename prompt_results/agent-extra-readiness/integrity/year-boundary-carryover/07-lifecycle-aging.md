# 07 — Lifecycle aging

Stage goal: confirm `financialLifecyclesNight` carries calendar-keyed lifecycle records across the boundary instead of resetting them at year 1 day 1.

## Source chain (source-verified)

- `src/farmbench/engine/finance/lifecycle-night.ts:30` (`financialLifecyclesNight`) → `src/farmbench/engine/financial-lifecycle.ts:63` (`advanceFinancialLifecycles`), called from `finance-system.ts:158` at the start of every Night combo (`createFinanceSystem`).
- Calendar-keyed records and their comparators use `(yearIndex, day)` pairs, not a resetting index:
  - `options.ts:487` `optionExpired`: `yearIndex > expiresYearIndex || (yearIndex === expiresYearIndex && day >= expiresDay)`.
  - `ecosystem-markets.ts:930` `ecosystemRecordExpired`: same year+day comparison on `endsYearIndex`/`endsDay`.
  - `lease-engine.ts:1842` `expireRentRenegotiations`: `nowAbsolute = yearIndex * 365 + (day - 1)` compared against the persisted deadline.
  - `lease-engine.ts` `closeExpiredLandAuctions`: year+day comparison on `closesYearIndex`/`closesDay`.
- The Night composer also calls `communityComplaintsNight` and `disposalCompoundingNight` first (`lifecycle-night.ts:13-50`), matching `lat.md/finance-night.md#Lifecycle and structure wear`.

## Probe result (seed 1)

An open long-call option fixture `OPT-PROBE-1` (opened year 0 day 360, `expiresYearIndex: 1, expiresDay: 5`) was left in `options.positions` across the boundary:

| Clock | Option status | Notice |
|---|---|---|
| year 0 day 360 (fixture) | `open` | — |
| year 1 day 2 (7-day sleep crossed boundary) | `open` | — |
| year 1 day 16 (14 more days, includes the year 1 day 5 Night) | `expired` | `OPTION_AUTO_SETTLED` — "Option OPT-PROBE-1 expired automatically at 459 cents" |

The option did **not** expire at the boundary, did not reset its expiry, and settled on the exact `expiresYearIndex 1 / expiresDay 5` Night. The settlement went through `settleOptionPosition` inside `advanceFinancialLifecycles` with the current `clock.yearIndex`/`clock.day`.

## Committed cross-year artifact

`docs/reference/consequence-wheat-730d-baseline.json` (seed 1, `days: 730`) declares the same boundary contract:
`boundary.dayOrdinal: 365`, pre-snapshot `yearIndex 0, day 365`, post-snapshot `yearIndex 1, day 1`, and an expected diff of "no diff except the clock advance".

## What works

- `financialLifecyclesNight` carries year-keyed lifecycle records across the crop-year boundary and settles them by year index + day.
- `structuresWearNight` continues to run weekly/monthly after the boundary.

## What is broken or missing

- **Monthly wear cadence (F5, low):** `structuresWearNight` gates on `ctx.clock.day % 30 !== 0` (`finance/structure-wear-night.ts:21`), where `clock.day` resets at 365. The interval from year 0 day 360 to year 1 day 30 is 35 days instead of 30, so the "monthly" decrement stretches across the boundary. Keying the cadence to `absoluteRunDay` (mod 30) would make it continuous.
- The option fixture had to be injected directly because there is no public tool that sells a far-dated option in this test; the live `financialLifecyclesNight` helper still processed it on the real Night path.

