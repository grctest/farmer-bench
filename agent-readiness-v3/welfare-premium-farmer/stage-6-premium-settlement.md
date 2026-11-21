# Stage 6 — Premium settlement (welfare multipliers, floor gating, band movement)

## Intended behavior (lat.md)

`lat.md/livestock-systems.md#Welfare and husbandry` says `welfarePremiumMultiplier` prices welfare and `farmMeetsWelfareStandard` gates the premium. `lat.md/marketing-channels.md` and `lat.md/enterprise-economics.md#Chains and sale paths` say sale paths resolve a lot's settled value and apply premiums so they reach cash rather than only NAV or response data.

## What works now

- **The product-sale premium reaches cash.** `sellLivestockProduct` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:145`) computes a head-weighted `welfareScore` (`:435-448`), multiplies the catalog-controlled price by `welfarePremiumMultiplier(welfareScore)` (`:449-450`, `:548-554`), posts cash and `livestock_sales` ledger entries (`:640-668`), and returns `welfareScore`/`welfareMultiplier` in the result (`:710`). Seed-1 probe: `sell_product wool qty 10` at welfare 94 returned `welfareScore 94, welfareMultiplier 1.066, revenueCents 1205, bookValueCents 1130, netRevenueCents 1202` — the premium is in banked cash, not a notice.
- **The processor premium reaches cash.** `send_to_processing` (`src/farmbench/tools/registry/markets.ts:1363`) applies `welfarePremiumMultiplier(welfare.score) * transportMultiplier` (`:1530-1535`), books a `processing` receivable (`:1553-1584`), and `settleDueProcessing` (`src/farmbench/engine/market-system.ts:601`, called at `:185`) debits cash when due. The manual `manage_livestock processor_delivery` path also settles welfare-weighted payouts through `processorDeliveryAcceptance` (`registry-livestock-depth.ts:435-451`).
- **Band movement is real.** Care/housing/health changes move `welfareBand` and `premiumMultiplier` (stage 1/2 probes: 80/good/1.034 -> 94/excellent/1.066 with range + care; neglect 80 -> 69/good/1.009). The multiplier is a genuine continuous function of score, not a discrete notice.
- **Caller price overrides are blocked** on livestock products (`PRODUCT_PRICE_ARGS` at `registry-livestock-sales.ts:97-107`), so the premium cannot be faked by the agent. This is a post-v2 remediation that is present and verified.

## What is broken / missing now

- **Floor gating is inconsistent across paths (WP-03).** The documented buyer floor (`WELFARE_MINIMUM_STANDARD = 50`, and `DELIVERY_WELFARE_FLOOR = 50`) is enforced only in `processorDeliveryAcceptance` on the `manage_livestock processor_delivery` path. `sell_product` and `send_to_processing` apply a graduated discount below 50 but do not refuse the sale; `farmMeetsWelfareStandard` (`livestock-welfare.ts:200`) has no caller. A welfare-certified seller who lets a herd fall to "cruel" can still sell it, just at a lower price, rather than being denied access as the design implies.
- **Premium ceiling is below the nominal maximum (WP-06).** `WELFARE_MAX_PREMIUM = 0.08` (`:23`) is unreachable: component maxima sum to 95 (`livestock-welfare.ts:90-140`), so the best attainable multiplier is about 1.069, and `excellent` (85+) is the top band. The threshold band and maximum constant do not correspond.
- **Two formulas for the same premium (WP-04).** `livestock-processing.ts:337-342` and `livestock-welfare.ts:62-77` implement the `65 / 35 / 0.08` pricing independently; any retune of one will silently desynchronise the other.
- **Receivable timing is a 14-day lag** (`markets.ts:1553`) — the premium is banked only after the scheduled `processing` item settles (`market-system.ts:185,601`), so a late-season sale's premium can be caught by the horizon.

## Exact fixes

1. Apply one shared `welfarePremiumMultiplier` in all sale paths and add an explicit floor check (`herdWelfare(...).meetsMinimumStandard` or `farmMeetsWelfareStandard`) where the design promises sale denial; if graduated discounting is intended, update the docs to say so.
2. Make `WELFARE_MAX_PREMIUM` consistent with the reachable score ceiling — either raise the component maxima to allow 100, or set the constant/documented maximum to the attainable ~6.9%.
3. Deduplicate the premium formula (stage 5 fix 3) under `livestock-welfare.ts`.
4. Keep the 14-day processor lag but surface it in `get_welfare_report`/`send_to_processing` result so an agent avoids a sale whose premium cannot settle within the remaining horizon.
