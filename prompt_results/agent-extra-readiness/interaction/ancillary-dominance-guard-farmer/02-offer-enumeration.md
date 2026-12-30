# 02 — Offer enumeration

Stage: can the agent enumerate ancillary offers and invoke them repeatedly through the public tool surface under a fixed seed?

## Contract

`lat.md/enterprise-economics.md#Ancillary income` names `src/farmbench/engine/custom-job-market.ts#publishedCustomJobOffers` as the neighbour-authored demand surface, reached from `quote_custom_job` and `accept_custom_job` in `src/farmbench/tools/registry/market-channels.ts`. `post_custom_offer` writes the agent-authored `custom_offer:<key>:<rate>:<units>:<licence>` rows on `programsState.applications`; `record_ancillary_income` settles only against those posted rows.

## What works

- `quote_custom_job` on seed 1 day 1 returns 3 neighbour offers (`runtime-probed`):
  `neighbour:neighbour-hansen:custom_harvest:0` (2 units, 2 h/unit),
  `neighbour:neighbour-orchard:custom_tillage:0` (3 units, 1.5 h/unit),
  `neighbour:neighbour-coop:custom_harvest:0` (4 units, 2 h/unit).
- Offers are week-anchored (`offerId` embeds the absolute week) and `quote_custom_job` reports `ownerHours`, `accepted` and `buyerStanding` (`source-verified`: `custom-job-market.ts#quoteCustomJob`).
- `post_custom_offer` accepts a caller-published offer up to `MAX_CUSTOM_OFFERS_PER_YEAR` (8) and rejects duplicates with `ALREADY_SETTLED` (`source-verified`: `src/farmbench/tools/registry/finance.ts` `post_custom_offer`).
- A posted offer can be settled repeatedly in the same phase as long as cap headroom remains; the same-day repeat is capped to zero rather than failing (`runtime-probed`, see 05).

## What is broken or missing

1. **Two different offer enumerators.** `quote_custom_job` uses `custom-job-market.ts#publishedCustomJobOffers` (neighbour + posted), while `record_ancillary_income` and the observation use `finance.ts#publishedCustomWorkOffers` (posted only). An agent that follows the observation or the tool description ("custom work names a posted offer") cannot see or settle the three neighbour offers without first knowing to call `quote_custom_job` and `accept_custom_job`.
2. **Observation does not enumerate neighbour offers at all.** See 01; on seed 1 the observation slice reports no `customHire` while `quote_custom_job` returns three offers (`runtime-probed`).
3. **Neighbour offer hours are not published in the observation.** `customHire.offers` carries `offerId, rateCents, units, licenceRequired, enablingTool` only; `hoursPerUnit` from `CustomJobOffer` is omitted, so an agent cannot compute the owner-hour cost from the observation.

## Fix

- Unify on one enumerator for both `record_ancillary_income` (posted rows) and the observation slice (`publishedCustomJobOffers`), or expose both groups explicitly as `offers: { neighbour: [...], posted: [...] }` with `hoursPerUnit`, `deadlineDay` and `service` on each entry.
- Add `hoursPerUnit` and the derived `ownerHours` to the `customHire.offers` observation entries so the agent can price the owner-hour constraint before calling.
- Alternatively, let `record_ancillary_income` resolve any offer id published by `publishedCustomJobOffers` (same source as `accept_custom_job`), with a single `NO_OFFER` path for unknown ids.

## Evidence

- `runtime-probed`: `quote_custom_job {}` → `OK`, 3 neighbour offers with the ids above.
- `runtime-probed`: fresh observation `sales.customHire === null`.
- `source-verified`: `observe-views.ts` reads `finance.ts#publishedCustomWorkOffers`; `custom-job-market.ts#publishedCustomJobOffers` is the `quote_custom_job` source; `record_ancillary_income` parses `applications.filter(entry => entry.startsWith('custom_offer:'))`.
