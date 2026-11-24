# Stage 5 — Options hedge

Option premium/margin/intrinsic/time value/exercise and futures margin/P&L must be engine-priced and balanced.

## Intended behavior

`lat.md/enterprise-economics#Options and negotiation` and `lat.md/events-markets#Contracts and futures` describe premium/margin, intrinsic/time value, exercise and forced liquidation with ledger postings.

## What works now (source-verified)

- **CDM-04/05 FIXED:** `src/farmbench/engine/options.ts#optionPremiumCentsPerUnit/#optionMarginCents/#shouldExerciseOption/#settleOptionPosition` remain engine-driven; `settle_option` ignores caller marks (`src/farmbench/tools/registry/advanced-systems.ts`), and `futuresSettlementEntries` (`src/farmbench/engine/market-system.ts`) posts balanced gain/loss with an `accounts_payable` tail on adverse closes.
- **CDM-06 FIXED:** negotiation settlement is bound to the persisted engine mark (`src/farmbench/engine/negotiation.ts`).

## What is broken or missing now

- No v3 options/futures blocker remains. The −23,000¢ futures loss posting was a v3 probe result and was not re-probed.

## Exact fixes

1. (Optional hardening) Night forced-liquidation regression asserting `MARGIN_LIQUIDATION` + `assertLedgerBalanced`.

## v3 findings closed here

CDM-04, CDM-05, CDM-06 (re-confirmed present in current source).

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
