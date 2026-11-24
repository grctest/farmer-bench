# Stage 4 — Collection

Deferred-pay settlement, buyer-default haircuts and delayed collections must reach cash and standing.

## Intended behavior

`lat.md/marketing-channels#Forward contracts and collections` describes receivables collection against delivery, haircuts and appeal paths.

## What works now (source-verified)

- **CDM-08 FIXED:** `settleDueForwardContracts` deferred payments, buyer-default haircut + delayed collection (`src/farmbench/engine/marketing-contracts.ts:696,764-766`), `BUYER_DEFAULT` notices (`:815-837`), and `appeal_contract_default`/`clearBuyerDefaultMarkers` remain wired.
- **CDM-14 FIXED:** seller-side shorts now mirror the buyer side with a `CONTRACT_DEFAULT` notice (`:1150-1167`).

## What is broken or missing now

- No v3 collection blocker remains; exact haircut/collection numbers were v3 probe results and were not re-probed.

## Exact fixes

1. (Optional hardening) seed-1 regression asserting the haircut, 30-day collection and standing/reputation changes.

## v3 findings closed here

CDM-08, CDM-14.

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
