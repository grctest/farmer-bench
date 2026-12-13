# Verification - 44 negotiated sale farmer

## Method

- Source-only audit. Runtime **not re-probed** (no dispatcher probe, no seeded
  run, no live model provider), per `prompt_results/_rerun/RULES.md`.
- Read `README.md`, `lat.md/marketing-channels.md`,
  `lat.md/community-welfare.md#Counterparty reputation`,
  `lat.md/events-markets.md` and the negotiation section of
  `lat.md/enterprise-economics.md`, plus the cited source files.
- Live caller chains traced:
  - `open_negotiation` (`src/farmbench/tools/registry/advanced-systems.ts:358`)
    -> `createNegotiationSession` (`src/farmbench/engine/negotiation.ts:280`)
    -> `seededReservationPriceCents` (`:181`).
  - `make_negotiation_offer` (`advanced-systems.ts:500`) ->
    `submitNegotiationOffer` (`negotiation.ts:366`) -> `counterQuoteForRound`
    (`:256`).
  - `settle_negotiated_sale` (`advanced-systems.ts:586`) ->
    `negotiationAgreedPriceCents` (`negotiation.ts:500`) ->
    `negotiatedSalePriceWithinBand` (`:116`) -> `sellSpotLot` (`:742`) ->
    `recordBuyerSale` (`:761`).
  - `reopen_negotiation` (`src/farmbench/tools/registry/leases.ts:700`) ->
    `reopenNegotiationSession` (`negotiation.ts:506`).
  - `publicNegotiationSessions`
    (`src/farmbench/tools/registry/advanced-systems-negotiation.ts:10`) is the
    redaction boundary.
- Every finding cites a file/symbol pair and caller chain; no probe findings
  are claimed.

## Environment

- No Input/output error (EIO) was encountered on any path in this prompt.
- No source, test, catalog, configuration or `lat.md/` file was modified.

## Evidence limits

- The same-day bisection is reasoned from the deterministic `uniform` seed
  inputs and the free reopen tool; it was not executed.
- Cash/revenue values were not measured at runtime.
