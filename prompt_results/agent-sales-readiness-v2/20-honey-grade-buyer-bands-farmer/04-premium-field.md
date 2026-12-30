# Premium field

Inspect `BuyerStanding.premiumPct`; is it ever read by a price calculation, or only computed and stored?

## Definition and writers

- `BuyerStanding.premiumPct` is declared on the engine `BuyerStanding` interface ([`apiary-quality.ts:585-590`](/workspace/farmer-bench/src/farmbench/engine/apiary-quality.ts:585)) and on the persisted `ApiaryBuyerStandingState` ([`specialty-contracts.ts:122-135`](/workspace/farmer-bench/src/farmbench/engine/specialty-contracts.ts:122)).
- `buyerStanding()` computes it from the band ([`apiary-quality.ts:673-677`](/workspace/farmer-bench/src/farmbench/engine/apiary-quality.ts:673)).
- Only `withDerivedApiaryStanding` ([`specialty-contracts.ts:185`](/workspace/farmer-bench/src/farmbench/engine/specialty-contracts.ts:185), called by the Night apiary pass at [`bees.ts:2060`](/workspace/farmer-bench/src/farmbench/engine/bees.ts:2060)) spreads the whole `buyerStanding()` object and therefore persists `premiumPct`.
- The harvest writer ([`registry-apiary-harvest.ts:306-315`](/workspace/farmer-bench/src/farmbench/tools/livestock/registry-apiary-harvest.ts:306)), the forced-treatment writer ([`registry-livestock-bees-actions.ts:756`](/workspace/farmer-bench/src/farmbench/tools/livestock/registry-livestock-bees-actions.ts:756)) and the foundation detail writer ([`foundation.ts:894`](/workspace/farmer-bench/src/farmbench/tools/registry/foundation.ts:894)) **omit** `premiumPct`.

## Live readers

- `buyerStandingPriceMultiplier(band, premiumPct)` accepts an optional explicit premium ([`apiary-quality.ts:617-629`](/workspace/farmer-bench/src/farmbench/engine/apiary-quality.ts:617)), but the only caller that passes the stored field is `manageBeesStanding` ([`registry-livestock-bees-actions.ts:1705`](/workspace/farmer-bench/src/farmbench/tools/livestock/registry-livestock-bees-actions.ts:1705)), and it passes the **freshly computed** `effective.premiumPct`, not a persisted value.
- The honey sale calls `buyerStandingPremiumPct(authoritativeBand)` ([`registry-livestock-sales.ts:1237`](/workspace/farmer-bench/src/farmbench/tools/livestock/registry-livestock-sales.ts:1237)) and never reads `entry.buyerStanding.premiumPct`.
- The hive sale re-derives `buyerStandingPremiumPct(band)` ([`bees.ts:2355`](/workspace/farmer-bench/src/farmbench/engine/bees.ts:2355)).
- `observe-views.ts:2547` (`honeyBuyerPremiumPct`) re-derives from `leadHive?.buyerStanding?.band`.

## Probe (seed 1, `--seed 1`)

In `probe4` a year-5 state with 10 delivered contracts and band `preferred` was sold at 200 lb:

| Persisted `premiumPct` | Paid `buyerStandingPremiumPct` | `honeyBuyerPriceMultiplier` | Revenue (200 lb @ 500c) |
|---|---|---|---|
| `-15` | 6 | 1.06 | 106,000c |
| `0` | 6 | 1.06 | 106,000c |
| `22` | 6 | 1.06 | 106,000c |

The persisted field changed nothing; the band alone set the price. In the same probes `get_apiary_quality` returned `{score, band}` with no `premiumPct` whenever a persisted record existed.

## Verdict

**Advisory-only field / dead reader for pricing.** `BuyerStanding.premiumPct` is computed, sometimes persisted and displayed, but no price path reads it. If the persisted band and premium disagree (or the field is stale), the paid premium silently follows whichever band the sale re-derived — exactly the seam the prompt suspected.

## Fix

- Pick one authority. Either read the persisted `premiumPct` on the authoritative standing record in `sellLivestockProduct`/`sellHiveColony`/`buyerChannelGate`, or delete the field from the interfaces and state, derive the premium only from the band, and state that in `lat.md`.
- If retained, have every writer (`harvestApiaryHoney`, forced treatment, `foundation.ts` detail, `withDerivedApiaryStanding`) persist `premiumPct` from `buyerStanding()` so the stored value cannot drift from the band.
- Add a settlement assertion that the paid multiplier equals `1 + authoritativePremiumPct/100`.
