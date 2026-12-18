# Stage 1 - Orientation

Question: do observation and reputation reads expose the counterparty profile while hiding the
reservation price?

## What works

- **source-verified** The session readout is deliberately redacted: `publicNegotiationSessions`
  (`src/farmbench/tools/registry/advanced-systems-negotiation.ts:13-55`) maps only id, counterparty
  id/kind, subject kind/id, status, open/expiry dates, `maxRounds`, `relationshipScore`,
  `relationshipFactor`, the latest counterparty offer, `markCents`, `acceptedBand` and
  `agreedPriceCents`. `reservationPriceCents` is never copied into the shape.
- **source-verified** `get_negotiation_status` (`advanced-systems.ts:189-214`, `getStatus` entry)
  returns that projection plus `contractFeeBands` and the last negotiation date. The tool
  description says "Reservation prices stay hidden".
- **source-verified** The counterparty identity is engine-resolved, not caller-resolved: for a
  buyer profile the handler forces `COUNTERPARTY.elevatorStaff` and echoes a caller
  `counterpartyId` in `ignoredArgs` (`advanced-systems.ts:442-478`). Relationship score comes from
  `getBuyerStanding` (blended reputation + delivery + regulator compliance) or from
  `getReputationScore` for landlords (`:455-463`).
- **source-verified** Reputation reads exist: `get_market_standing` (`market-channels.ts:439-461`)
  and the observation `buyerTerms` slice (`observe-views.ts:2020-2034`, enabling tool
  `get_market_standing`), and the saleable-lot slice carries grade, net quote, spot quote and an
  enabling tool per lot (`observe-views.ts:1261-1366`).

## What is broken or missing for an agent

- **source-verified** There is no negotiation slice in the observation at all.
  `buildSalesObservationSlices` (`observe-views.ts:1248`) publishes saleable lots, marketing,
  buyer terms, contracts and elevator rows, but no open sessions, no expiry countdown, no band.
  An agent must remember to call `get_negotiation_status`; an expiring session is only visible as
  an inbox notice after the Night lifecycle pass (`engine/financial-lifecycle.ts:214-244`).
- **source-verified** The counterparty *profile* is not exposed by any read. The catalog profile
  (`reservation_spread_pct`, `initial_concession_pct`, `per_round_concession_pct`,
  `relationship_weight_pct`) is only consumed inside the engine; `get_negotiation_status` shows the
  resulting `maxRounds`/`relationshipFactor` but not the profile terms. `get_market_standing`
  returns raw persisted maps (`counterpartyStanding`, `directSales`, blacklist) rather than the
  resolved `BuyerStanding` (score, band, price/terms multipliers) that negotiation actually reads.
- **source-verified** `open_negotiation` reports `resolvedReputationKey: 'elevator-staff'`
  (`advanced-systems.ts:458-463, 509-513`), while `recordBuyerSale`/`getBuyerStanding` resolve the
  same buyer to `COUNTERPARTY.elevator` via `standingKeyForBuyer` (`buyer-standing.ts:27-79,
  243-252`). The field name promises a resolved key but reports the raw alias.
- **source-verified** The band shown at orientation is anchored to the session's opening mark
  (`advanced-systems-negotiation.ts:29-31`), not to the mark settlement will use
  (`advanced-systems.ts:736-739`) - see stage 6.

## Fixes

1. Add a negotiation slice to `buildSalesObservationSlices` (`observe-views.ts`) with open
   sessions, days to expiry, the current settlement mark and band, and enabling tools
   (`get_negotiation_status`, `make_negotiation_offer`, `settle_negotiated_sale`,
   `reopen_negotiation`).
2. Publish the negotiation profile terms (or at least a labelled summary) in
   `get_negotiation_status`; they are catalog data, not hidden truth.
3. Make `get_market_standing` return `getBuyerStanding` rows (band, score, multipliers, blacklist
   cause) beside the raw maps, and report `standingKeyForBuyer(state, counterpartyId)` as
   `resolvedReputationKey`.
