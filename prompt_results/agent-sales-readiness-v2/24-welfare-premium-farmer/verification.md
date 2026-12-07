# Verification - 24 welfare premium

## Fixed evidence setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days.
No dispatcher probe or live model provider was run; runtime behaviour is **not re-probed**.

## What was verified

- `welfarePremiumMultiplier` is defined and consumed at settlement, transport and observation.
- `WELFARE_MINIMUM_STANDARD` (=50) is enforced at processor delivery and cull health.
- `sellLivestockProduct` rejects caller price args and ignores caller grade/quality labels.
- The welfare-adjusted revenue is posted to the ledger with inventory relief and standing update.

## What could not be verified

- The realised seed-1 welfare premium across a full year (no probe authorized).
- Catalog product prices were not read directly.

## Queries used

- `rg 'welfarePremiumMultiplier|WELFARE_MINIMUM_STANDARD|sellLivestockProduct' src/farmbench`
- `rg 'deliveryAcceptance\.|priceMultiplier' src/farmbench/tools/registry/markets.ts`
- `rg 'welfareScore|welfare:|premiumMultiplier' src/farmbench/tools/registry/observe.ts`

## Evidence-class summary

source-verified: all technical claims. committed-artifact: none. runtime-probed: none.
historical: none.
