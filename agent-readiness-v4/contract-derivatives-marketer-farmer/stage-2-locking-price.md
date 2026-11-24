# Stage 2 — Locking price

Forward offers with premiums and HTA/basis/min-price/deferred-pay variants must be state-valid and engine-priced.

## Intended behavior

`lat.md/marketing-channels#Forward contracts and collections` and `lat.md/enterprise-economics#Options and negotiation` describe premium/basis/fee bands and engine-set prices.

## What works now (source-verified)

- **CDM-01/03 FIXED:** `signForwardContract` stores `type:'forward'` with a `pricingVariant` seam (`src/farmbench/engine/marketing-contracts.ts:368-412`); caller price args are rejected in `sign_marketing_contract` (`src/farmbench/tools/registry/markets.ts`), and `forwardOfferPriceCents` derives the premium from spot.
- **CDM-12 FIXED:** min-price premium+service fees are charged (`marketing-contracts.ts:516`) and shortfall cancellation uses the calibrated band (`:1312`); fee lines are published (`src/farmbench/engine/observe-views.ts:702,712`).

## What is broken or missing now

- No v3 CDM-12 blocker remains; the fee-band wiring was verified in current source, not re-probed.

## Exact fixes

1. (Optional hardening) regression that a 10 bu min-price contract at a 480c floor shows the premium+service charge in its ticket.

## v3 findings closed here

CDM-01, CDM-03, CDM-12 (`marketing-contracts.ts`, `observe-views.ts`).

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
