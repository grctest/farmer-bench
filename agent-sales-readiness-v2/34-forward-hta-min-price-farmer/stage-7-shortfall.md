# Stage 7 — Shortfall

The agent expects `FORWARD_SHORTFALL_PENALTY_CENTS_PER_UNIT` to be applied as a real buyback on undelivered quantity. **Ready:** current source books a two-entry `accounts_payable` buyback, a scheduled lien item, a blacklist and a reputation hit, with shortfall measured from gross delivered bushels.

## What works

- Shortfall is `contract.quantity - grossDeliveredQuantity` (`src/farmbench/engine/marketing-contracts.ts:1054-1057,1064-1068`), so scale shrink is no longer misbooked as a default (v1 F-02 closed).
- The penalty is `shortfallQuantity * (spotPrice + max(0, FORWARD_SHORTFALL_PENALTY_CENTS_PER_UNIT * (2 - reputation.terms)))` (`:1070-1082`; constant at `:90`), posted as `marketing` debit / `accounts_payable` credit and then `accounts_payable` debit / `cash` credit (`:1086-1129`). [[lat.md/finance#Ledger]]
- A `LIEN-<contract.id>` `contract_buyback_lien` scheduled item (`:1178-1193`), blacklist + standing hit (`:1142-1167`), `recordDefaultReputation` (`:1168-1172`) and a `buyerDefaultKey` marker (`:1173-1177`) accompany the buyback.

## What is broken or missing for an AI agent

- The lien item is a scheduled record with no consumer that actually liens later same-crop sales at settlement; the buyback is a cash debit but not a repurchase of grain. [[lat.md/marketing-channels#Forward contracts and collections]]
- Combined with stage 5, a moisture-gate skip can be booked as a shortfall even though the grain is still in inventory (F-03).

## How to fix

1. Either honour `contract_buyback_lien` in later same-crop sale guards and publish `payableId`/`buybackCents`, or rename the mechanic to a shortfall penalty and drop the lien claim.
2. Apply F-03 so gate-rejected bushels are not penalized as missing grain.

## Evidence

Source-verified: `marketing-contracts.ts:90,1054-1057,1064-1082,1086-1129,1142-1193`; [[lat.md/finance#Ledger]]. Fixed-seed probe unavailable (F-07). [[lat.md/community-welfare#Counterparty reputation]]
