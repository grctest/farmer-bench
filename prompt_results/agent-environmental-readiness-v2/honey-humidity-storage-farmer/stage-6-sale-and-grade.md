# Stage 6 — Sale and grade (honey-humidity-storage)

**Status: working.** Stored grade changes realized cash through lot value and the sale multiplier.

## Design intent

`lat.md/enterprise-economics.md#Chains and sale paths` says settled value and extended grade tables reach cash; prompt §3.6 asks whether storage quality changes realized price.

## What works

- `manageBeesStorage` revalues every `honey_extracted` lot's `valueCents` by the ratio of new to prior grade multiplier (`registry-livestock-bees-storage.ts:66-79`), and returns `priceMultiplier`/`revaluedLots`.
- `sellLivestockProduct` computes `productQualityMultiplier` from the apiary honey multiplier and the worst lot grade (`registry-livestock-sales.ts:316-346`) and applies it to `baseRevenueCents` (`:704-710`).
- Buyer standing (`buyerChannelGate`, `apiary-quality.ts:813-843`) caps saleable lb and applies a premium/haircut; the sale path derives an authoritative band from state (`:599-665`).
- Grade and standing also carry signed NAV adjustments (`scoring.ts:330-362`).

## What is broken / missing

- `manageBeesStorage` revalues *all* honey lots with one colony's grade, even if lots came from different colonies/seasons; per-lot traceability of storage quality is lost.
- The sale price is still partly catalog-based (`product.base_price`) with a multiplier, so a "processing" grade cannot be distinguished from a volume shortfall in the cash result alone.

## How to fix

Store per-lot storage provenance (colony id, temp/humidity/days) and revalue each lot from its own grade; expose `grade`, `priceMultiplier` and `valueCents` in the sale result.
