# Stage 2 - Offer gate

Can the agent list an offer, and does `record_ancillary_income` settle only against that published offer?

## What the design docs say

- `lat.md/enterprise-economics.md` (Ancillary income): "Custom work is a physical pool seeded per run, not a vendor with unlimited supply" applies to the contractor market; `record_ancillary_income` ... is capped and settles ancillary income; `custom-job-market.ts` offers are neighbour-authored and "the caller never supplies a rate, unit count or client".
- `lat.md/finance.md` (Credit and debt): `publishedCustomWorkOffers` reads posted offers, `resolvePublishedCustomWorkRates` refuses caller-supplied rates.
- `lat.md/marketing-channels.md`, named by the prompt for how custom-hire offers are listed and booked, contains no custom-hire text at all.

## What the code does

Two separate custom-work economies exist.

1. **Posted-offer economy** - `src/farmbench/tools/registry/finance.ts#post_custom_offer` (lines 2702-2754) writes `custom_offer:<offerId>:<rate>:<units>:<licence>` onto `programsState.applications`. `rateCents` and `units` are whatever the caller sends (positive safe integers), and `licenceGranted: true` appends `custom_work_licence` in the same call (lines 2735-2740). `record_ancillary_income` (lines 2755-3236) reads that offer (2779-2868) and rejects caller-supplied rate/units by ignoring them and echoing `ignoredArgs` (2856-2858). The reader `src/farmbench/engine/finance.ts#publishedCustomWorkOffers` (52-74) is also what the observation uses.
2. **Neighbour-authored economy** - `src/farmbench/engine/custom-job-market.ts#publishedCustomJobOffers` (218-272) derives offers from known `farm`/`coop` neighbours at `4000 + (index % 4) * 500` cents and `2 + (index % 3)` units, plus the same `custom_offer:` entries. `quote_custom_job`/`accept_custom_job` are registered by `src/farmbench/tools/registry/market-channels.ts` (1387-1428).

The gates that do work:

- No matching offer returns `NO_OFFER` (finance.ts:2787-2868; custom-job-market.ts:338-341).
- A licence-flagged offer is refused without `custom_work_licence` on both paths (finance.ts:2842-2854; custom-job-market.ts:350-359).
- Caller `rateCents`/`units` never reach the settlement arithmetic (finance.ts:2869-2870).

What does not hold:

- The "published" offer on the live path is authored by the same agent that settles it. `post_custom_offer` is the only writer of `custom_offer:` entries, and the agent chooses rate and units freely. The gate is circular: it checks that the agent's own invoice exists.
- The licence gate is self-service: the offer poster can grant the licence (`finance.ts:2735-2740`), so `LICENCE_REQUIRED` can never be a real constraint on this path.
- `src/farmbench/engine/finance.ts#resolvePublishedCustomWorkRates` (81-136) is the documented resolver but has no production caller - `record_ancillary_income` re-implements it inline. The two already disagree: the helper returns `NO_OFFER` with `custom_work_licence_required` when the licence is missing, while the tool returns `LICENCE_REQUIRED`.
- Duplicate offer ids are ambiguous: `publishedCustomWorkOffers` keeps every entry, the record handler keeps the *last* matching entry (finance.ts:2806-2822), while `publishedCustomJobOffer` uses `.find` and keeps the *first* (custom-job-market.ts:275-282).
- An offer id containing `:` produces an entry with more than five parts, which both readers silently skip; `post_custom_offer` returns `OK` anyway.
- Offers never expire: no day/deadline is stored, so an offer posted on day 1 settles on day 365.

## Verdict

Broken as an offer gate. The existence check is real, but the terms are agent-authored and the licence is self-granted; two readers disagree about which duplicate offer is authoritative.

## Findings

- F57-03 (high): self-authored offer terms and self-granted licence.
- F57-19 (low): no expiry/dedupe; duplicate and colon ids.
- F57-14 (medium): documented resolver is dead and already diverges from the live handler.

## Fixes

1. Make the offer engine-authored: reuse the neighbour-authored `publishedCustomJobOffers` formula (or `contractorBaseRateCents`), derive `units` from a real field/work order, and persist an offer with an issued day and expiry.
2. Move `custom_work_licence` to a paid/certified path (certification or contractor licence purchase) and remove the `licenceGranted` argument from `post_custom_offer`.
3. Delete one of the two offer readers; if both markets stay, give them distinct schemas and validate `offerId` with `^[A-Za-z0-9_-]+$`.
4. Route `record_ancillary_income` through `resolvePublishedCustomWorkRates` (or delete the helper) so the licence reason cannot drift.
