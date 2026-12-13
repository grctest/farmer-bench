# Stage 1 - Orientation: offers, licence, rate and phase caps

## Intended

The observation should show custom-work offers, licence state, rate and the remaining phase/season cap before an agent books a job.

## Source

`buildSalesObservationSlices` (`observe-views.ts:1388-1406`) emits `sales.customHire` when at least one offer is published:

- `offers[]`: `offerId`, `rateCents`, `units`, `licenceRequired`, `enablingTool: 'record_ancillary_income'` from `publishedCustomWorkOffers`.
- `buyerStanding`: `customWorkBuyerStanding(state)` = contractor reputation score (`engine/finance.ts:267`).
- `capCents`: `seasonAncillaryRemainingCents(extendedSystems.ancillary.incomeCents)` or null.
- `enablingTool: 'post_custom_offer'`.

Published offers come from neighbours (`neighbour:<id>:custom_harvest|custom_tillage`) and from `custom_offer:<id>:<rate>:<units>:<licence>` application entries (`custom-job-market.ts:222-280`).

## Assessment

Works for offer discovery, standing and the season cap. The remaining per-phase cap is not surfaced (only the season remainder), and `capCents` is null until the ancillary state exists, so an agent cannot see the phase headroom before its first booking. Low: add `phase`/`remainingPhaseCapCents` to the slice.

Runtime: not re-probed.
