# 02 — Offer generation

Stage goal: pollination offers are generated with real timing (`nextPollinationOffer`).

## Current symbol

`nextPollinationOffer` does not exist in the current tree. The implementation is the
module-local `pollinationOffers` (`src/farmbench/tools/livestock/registry-apiary-contracts.ts:61`),
called by `manageApiaryContracts` for `offers` and `accept_contract`.

## How offers are built (source-verified)

For each field with a stand (optionally filtered by `fieldId`/`cropId`):

1. A `failed` stand or a crop with `pollinationSensitivity(cropId) <= 0` publishes no offer.
2. Daily GDD uses the stand's own `baseTempC`/`upperTempC` and the current day's weather
   (`weatherForRunDay` + `gddForDay`).
3. The window is the 50%–70% of `gddTarget` band:
   - `startOffset = ceil((gddTarget * 0.5 - gddAccrued) / dailyGdd)`
   - `endOffset   = ceil((gddTarget * 0.7 - gddAccrued) / dailyGdd)`
   - `startDay` and `endDay` are clamped to `[1, 365]`, with negative offsets floored to
     `-7`/`+14`.
4. The offer binds `fieldId`, `cropId`, `acres`, and `requiredHives`
   (`ceil(acres * requiredHivesPerAcre(cropId))`).
5. `settlementRisk` is one of `crop in bloom`, `projected bloom from <stage>`,
   `projected window elapsed`, `calendar bloom fallback`, or `nectar season fallback`.
6. `observationOnly: true` is set when the window has already started (`startDay <= today`).
7. `maxHives` is the count of live, healthy, unreserved colonies.

If no field stand produces a bloom window, the fallback is the catalog nectar-season window
`nectar_season_start_day`..`nectar_season_end_day` with no field binding, and
`settlementRisk` reports `calendar bloom fallback` or `nectar season fallback`.

The offer ID is `POLL-<yearIndex>-<fieldId>-<startDay>-<endDay>` (or
`POLL-<yearIndex>-<startDay>-<endDay>` for the fallback). `feeCentsPerHive` is
`pollinationOfferFeeCentsPerHive(seed, yearIndex)` — the calibrated fee times a seeded ±10% bid
factor (`bees.ts:469`).

## What works

- Offers are genuinely crop-phased: they are computed from the stand's own `gddTarget` and
  accumulated GDD, not a fixed calendar for planted crops.
- `requiredHivesPerAcre` and the hive-density table come from one authority
  (`src/farmbench/engine/pollination-crops.ts#CROP_POLLINATION`), and the same density is used
  at settlement for coverage.
- Probe: with a pumpkin stand planted day 1 (`gddTarget` 1100), offers reported a
  field-bound window; re-reading `offers` after the stand advanced moved the projected window to
  the true bloom (e.g. `POLL-0-F-001-91-109` on day 72 for an actual day ~90–110 bloom).
- `STALE_OFFER` returns the fresh `offerId` when a previously-published ID no longer resolves.

## What is broken or missing

- **Mutable offer IDs (Medium).** The `offerId` embeds GDD-derived `startDay`/`endDay`. Any
  weather shift or daily GDD change yields a different `offerId` for the same field/year. The
  ledger keys normalize this through `pollinationOfferKey`
  (`src/farmbench/engine/apiary-booking-fee.ts:10`), but the *published* ID is not stable. An
  agent that caches an offer ID and comes back next morning gets `STALE_OFFER` and must re-read
  the list. The day-1 probe illustrates how far the projected window can move (day 1 projection
  182–254 vs actual ~90–110).
- **Point-in-time projection (Low).** The projection extrapolates today's `gddForDay` for all
  remaining days instead of a forecast or seasonal average, so early-season projections can be
  far off. Same-day weather is used for the whole remaining window.
- **No `nextPollinationOffer` alias** for the prompt's named symbol (documentation drift only).

## Fixes

- Publish a stable offer identity (e.g. `POLL-<yearIndex>-<fieldId>`) and keep the day window
  as mutable payload; keep `pollinationOfferKey` for backwards-compatible ledger keys.
- Project with `predictedFloweringDayFor` and a daily GDD series (already supported by
  `phenology.ts`) or the remaining-season average from `varieties.ts#remainingSeasonGddForDay`.

## Evidence

- `source-verified`: `registry-apiary-contracts.ts#pollinationOffers` (lines 61–231).
- `runtime-probed`: day-1 projection 182–254; day-72 re-projection 91–109 for the same stand.
