# Stage 4 - Premium helper

Question: find live callers of `certificationPremiumPct`; does it multiply a settled price?

## Evidence chain

- Definition: `src/farmbench/engine/certifications.ts#certificationPremiumPct` (`certifications.ts:234-277`). It takes the max rate over `activeCertifications`, filters by `certificationCoversCrop`, applies the `local_csa` outlet match, optionally requires complete records, and prorates: `definition.premium_pct * min(1, application.acres / saleUnits)` (`certifications.ts:269-274`).
- Callers: exactly two, both inside `resolveCertificationSale` - `certifications.ts:1039` (eligible rate) and `certifications.ts:1054` (records-required rate that is actually paid). No other engine or tool calls it; the public re-export (`public/engine-finance.ts:14`, `public/engine.ts:358`) is API surface only.
- Downstream multiplication: `resolveCertificationSale` is called by sale tools that multiply the settled price by `(1 + premiumPct/100)`:
  - spot: `src/farmbench/tools/registry/markets-tool-sell-spot.ts:392-402, 683-690`
  - forage: `src/farmbench/tools/registry/markets.ts:842-855`
  - direct/channel: `src/farmbench/tools/registry/market-channels.ts:1176` (premium surfaced at `:1352`)
  - specialty: `src/farmbench/tools/registry/markets-specialty.ts:1771-1795`
  - haul/delivery outlet: `src/farmbench/tools/registry/logistics.ts:1849, 2072`
  - livestock: `src/farmbench/tools/livestock/registry-livestock-sales.ts:925-935, 1239`

## What works

The helper is not advisory. It is the single rate authority behind every certification premium, and each sale path multiplies the engine-derived price by it. Caller-supplied premium or price is not accepted.

## What is broken or missing

- **The proration compares acres to sale units.** `saleUnits` is a lot quantity in the sale unit (bushels, lb, kg, bunches), while `application.acres` is an acre count (`certifications.ts:269-274`; callers pass `saleUnits: quantity`, e.g. `markets.ts:849`, `markets-tool-sell-spot.ts:396`). For 40 enrolled acres and a 1,000-bu sale the factor is 0.04, so a 9% premium pays 0.36%. The response does disclose `prorationBasis` (`certifications.ts:1021-1024, 1138-1140`), but the units are incommensurable and the advertised rate is effectively unreachable at normal volumes.
- `saleUnits <= 0` or omitted returns the full rate, so the *smallest* information set pays the *largest* premium - the incentive is backwards for a caller that reads lots.

## Agent impact

An agent that plans around the 9% headline will see a near-zero premium on every realistic sale, and cannot tell without reading `prorationBasis` why.

## Fix

Prorate against a comparable quantity: convert the sale units to acres using the harvest summary (acres harvested for that crop) or compare enrolled acres to the farm's planted acres for the crop, i.e. `min(1, enrolledAcres / cropAcres)`. If the intent is a volume cap, use a physical cap (e.g. enrolled acres x expected yield) rather than a raw quantity ratio. Add a unit test asserting a 40-acre, 1,000-bu sale still pays the full 9% when the enrolled acreage covers the crop.
