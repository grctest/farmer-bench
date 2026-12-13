# Stage 2 - Offer generation: real timing, and from what window?

Verdict: **WORKS** - offers follow crop flowering (with a nectar-season fallback).

## Evidence

`pollinationOffers` (`registry-apiary-contracts.ts` 59-208):

- For every field with a pollination-sensitive stand (77) it computes
  `dailyGdd` from today's weather (79-93), then
  `startOffset = ceil((target * 0.5 - accrued) / dailyGdd)` and
  `endOffset = ceil((target * 0.7 - accrued) / dailyGdd)` (94-99), bounded to
  days 1-365 (54-56). The window is `[startDay, endDay]` (100-108).
- 0.5-0.7 is exactly the flowering stage band: `STAGE_GDD_FRACTIONS.flowering
  = 0.5`, `grain_fill = 0.7` (`phenology.ts` 113-121; `stageForGdd` 465-479).
- `settlementRisk` is `crop in bloom` when flowering, `projected window
  elapsed` if the window is past, otherwise `projected bloom from <stage>`
  (124-129).
- A window is marked `observationOnly` when its start day is today or earlier
  (119), which the accept path refuses (`POLLINATION_WINDOW_ELAPSED`, 399-413).
- With no crop stand the offer falls back to the catalog nectar season
  (136-143, 194-207) and labels the risk `calendar bloom fallback` or
  `nectar season fallback` from `apiaryBloomActive` (203-205).

## What is broken for an agent

1. `nextPollinationOffer` (named in the prompt) does not exist anywhere in
   `src/`; the generator is the private `pollinationOffers`. Symbol drift, not
   a missing capability. See F38-01.
2. Offer ids embed the projected start/end days
   (`POLL-${yearIndex}-${fieldId}-${startDay}-${endDay}`, 178 and 196). Because
   the projection uses today's `dailyGdd` and today's day, the same physical
   window yields a new id every day; accepting a saved id returns
   `STALE_OFFER` with a `freshOfferId` (361-379). Recoverable but fragile for
   an agent that plans ahead. See F38-03.
3. The fallback offer (no stand) is unacceptable for the whole in-season
   period: when `today` is inside the nectar season, `startDay = 60 <= today`,
   so it is always `observationOnly`. See F38-07.

## Fix

- Keep a weather-independent offer identity (the booking-fee module already
  has `pollinationOfferKey`, `apiary-booking-fee.ts` 10-24) for acceptance and
  treat the day window as a mutable field (F38-03).
