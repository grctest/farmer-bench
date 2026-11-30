# Stage 6 — Booking-fee fallback (pollination-contract-timing farmer)

**Purpose.** Does misalignment really collapse settlement to a booking fee?

## What works

`POLLINATION_BOOKING_FEE_SHARE = 0.25` lives in its own dependency-free module (`apiary-booking-fee.ts:2`) and is re-exported from `bees.ts:375`. Runtime probe: 0.25. When `fulfilledColonies === 0`, settlement is `round(feeCentsPerHive * contract.colonyIds.length * 0.25)` with kind `booking` (`bees.ts:1537-1547`); the basis text explains why ("no flowering overlap" / "no live delivered colony" / bloom-spray breach, `:1559-1566`). The invariant `state/invariants-livestock.ts` re-derives `settlementCents` from kind/fee factor so the share cannot drift. `source-verified` + `runtime-probed`; `lat.md/livestock.md#Pollination booking-fee fallback`.

## What is broken / missing

No open finding. **OPEN F38-03 (MEDIUM)** is about offer identity rather than the fallback itself: `offerId` embeds `startDay`/`endDay` (`registry-apiary-contracts.ts:186,204`), which are GDD-derived and shift as the season accrues; a retry yields `STALE_OFFER` (`:330-348`) or `POLLINATION_WINDOW_ELAPSED` (`:369-383`) instead of a stable field-year offer with an updated window. `source-verified`.

## How to fix

Make `offerId` a stable field-year key (e.g. `POLL-<year>-<fieldId>`) and keep the mutable `startDay`/`endDay` in the payload; use `pollinationOfferKey` for stale detection as already scaffolded at `:46-64`.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **fully functional** against current source: `POLLINATION_BOOKING_FEE_SHARE=0.25` applied. Works. Governing symbols re-verified in `src/`: `stageForStandGdd`, `normalizeCalibratedSpeciesId`, `driftExposureForPlacement`. Leading caveat: [Medium] contract acceptance relocates hives for free and offer IDs embed mutable GDD-derived days.
