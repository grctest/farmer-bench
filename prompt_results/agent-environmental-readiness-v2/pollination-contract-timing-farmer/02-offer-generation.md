# Stage 2 - Offer generation

## What works (source-verified)

- `pollinationOffers` projects each sensitive-crop stand's bloom window from its GDD: it reads today's weather and daily GDD, computes start/end offsets for 50-70% of the GDD target, bounds them to the year, and marks `observationOnly` when the window is already open. Offers carry `offerId`, year, start/end day, fee per hive and required hives from acres.
- A nectar-season fallback exists when there is no stand/window (line ~196: `POLL-${yearIndex}-${startDay}-${endDay}`).
- Offers are deterministic for a seed/day.

## Gaps for an agent

- **Offer ids embed mutable GDD-derived days** (`POLL-<year>-<field>-<start>-<end>`), so as GDD accrues the same logical offer changes id; a bookmarked id can vanish. `pollinationOfferKey(offerId)` is a fallback matcher that mitigates it, but the agent-facing id is unstable (Medium - the prompt's caveat).
- **The fallback can generate an offer with no crop stand**, and nothing marks it as speculative (Medium): accepting it cannot produce bloom overlap and will settle at the booking fee.
- The projection uses today's weather as if it repeated for every future day (`dailyGdd` from one day), so the window can be off by days in a regime-shifted year (Low).

## Fix

Key offers by `(year, field, crop)` plus a revision, publish the projected window separately, and suppress offers that have no stand (or label them `speculative` with the booking-fee only settlement).
