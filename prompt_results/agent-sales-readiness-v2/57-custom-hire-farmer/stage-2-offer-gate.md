# Stage 2 — Offer gate

Question: can the agent list an offer, and does `record_ancillary_income` settle
only against that published offer?

## What works (`runtime-probed`, seed 1)

- `post_custom_offer` (`src/farmbench/tools/registry/finance.ts:2860`) writes
  `custom_offer:<offerId>:<rateCents>:<units>:<licenceFlag>` onto
  `programsState.applications` and increments
  `funds["custom_offers_posted:<year>"]`. Probe: `POST_OFFER` → `OK`, key
  `custom_offer:probe-offer:5000:3:0`, counter `1`.
- Re-posting the identical terms returns `ALREADY_SETTLED` (`POST_OFFER_DUPLICATE`).
- The per-year offer cap `MAX_CUSTOM_OFFERS_PER_YEAR = 8`
  (`src/farmbench/engine/finance.ts:59`) is enforced: five more posts succeeded
  (counter 8) and the sixth returned `CAPACITY_EXCEEDED` with
  `enablingTool: 'record_ancillary_income'` (`OFFER_YEAR_CAP`).
- `licenceRequired: true` gates settlement: `record_ancillary_income` returned
  `LICENCE_REQUIRED` (`RECORD_LICENSED_OFFER_WITHOUT_LICENCE`), and
  `post_custom_offer({ licenceGranted: true })` appends the licence and unlocks
  it (`POST_OFFER_WITH_LICENCE_GRANT`).
- Settlement only uses a published offer: an unknown `offerId` returns
  `NO_OFFER` (`RECORD_NO_OFFER_WITH_CALLER_PRICE`) and no cash moves.

## What is broken or missing for an agent

1. **Same `offerId` can be re-posted with different terms, and the last row wins.**
   The idempotency key includes rate/units/licence, so
   `post_custom_offer({ offerId: 'probe-offer', rateCents: 6000, units: 3 })`
   after the `5000×3` row succeeded (`POST_OFFER_SAME_ID_DIFFERENT_TERMS`) and
   both rows now exist. `record_ancillary_income` loops all `custom_offer:`
   rows without breaking and keeps the *last* match
   (`src/farmbench/tools/registry/finance.ts:2952-2982`), so the later row
   silently overrides the original. Probe proof: the late-liability charge was
   `9900` cents (`6000×3 × 0.55`) rather than `8250` (`5000×3 × 0.55`)
   (`RECORD_LATE_JOB`). F57-05.
2. **No demand or rate bound.** `post_custom_offer` accepts any positive
   `rateCents`/`units`; the only constraint is the 8-per-year counter and the
   global phase/season caps (F57-10). The neighbour-authored band is
   `4000–5500` cents and `2–4` units (`custom-job-market.ts:395-400`), and the
   contractor market has a published ceiling (`CONTRACTOR_RATE_CEILING_MULTIPLE`),
   but posted offers are unbounded.
3. **No deadline on posted offers.** `publishedCustomJobOffers` sets
   `deadlineDay = publishedDeadlineDay(clock.day)` — the current week's end —
   so a posted offer never ages into lateness; the caller supplies `daysLate`
   to `record_ancillary_income` (`custom-job-market.ts:364-366`, `:430-443`).
4. **Posted offers have no client identity.** `clientId` is derived as
   `neighbour:<offerKey>`; the settlement only validates it when the job is late
   or failed (`UNKNOWN_NEIGHBOUR`), so an on-time posted job never names a real
   counterparty.

## How to fix

- Reject a second `post_custom_offer` whose `offerId` already exists (key the
  `ALREADY_SETTLED` check on `offerId` alone), and have
  `record_ancillary_income` match by `offerId` and stop at the first match.
- Clamp `rateCents`/`units` to a published custom-work band (mirror
  `contractorBaseRateCents`/`CONTRACTOR_RATE_CEILING_MULTIPLE`) and echo the
  clamp in `data`.
- Persist `postedDay`/`deadlineDay` with the offer row and derive lateness from
  the persisted deadline in `record_ancillary_income` (as `accept_custom_job`
  already does for neighbour offers).
- Require `clientId` (or `neighbourId`) at posting time and validate it at
  settlement for all outcomes.
