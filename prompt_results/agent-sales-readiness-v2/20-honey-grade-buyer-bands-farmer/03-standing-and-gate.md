# Standing and gate

Check `buyerStanding` and `buyerChannelGate`; does low standing actually block or shrink a channel?

## Source chain

- `buyerStanding` ([`apiary-quality.ts:631`](/workspace/farmer-bench/src/farmbench/engine/apiary-quality.ts:631)) derives score = 50 + (fulfilment − 0.8) × 100 + min(20, years × 4) − residueViolations × 18 − penalty, then bands at ≥85 preferred, ≥60 reliable, ≥30 watch, else suspended, with premium 6 / 2 / 0 / −15 from `BUYER_BAND_PREMIUM_PCT` ([`apiary-quality.ts:596`](/workspace/farmer-bench/src/farmbench/engine/apiary-quality.ts:596)).
- `derivedApiaryBuyerStanding` ([`specialty-contracts.ts:137`](/workspace/farmer-bench/src/farmbench/engine/specialty-contracts.ts:137)) is the only state-truth authority: settled pollination contracts with `pollinationDelivered: true`, missed contracts, colony residue flags, forced-treatment penalties and `yearsTrading = yearIndex + 1`.
- `buyerChannelGate` ([`apiary-quality.ts:1082`](/workspace/farmer-bench/src/farmbench/engine/apiary-quality.ts:1082)) is the single gate. `sellLivestockProduct` computes the authoritative band, the band capacity (`preferred 2000`, `reliable 500`, `watch 100`), and the premium, then calls it ([`registry-livestock-sales.ts:1206-1276`](/workspace/farmer-bench/src/farmbench/tools/livestock/registry-livestock-sales.ts:1206)). `suspended` → `BUYER_SUSPENDED`; `quantity > saleableLb` → `BUYER_CHANNEL_CAP` with no ledger or inventory mutation.
- `sellHiveColony` ([`bees.ts:2336`](/workspace/farmer-bench/src/farmbench/engine/bees.ts:2336)) uses the same band/price multiplier for a live hive sale.

## What works (probed, seed 1)

| State | Call | Result |
|---|---|---|
| After harvest, no contracts (derived watch 54) | `sell_product` 100 lb | OK, 500c/lb, 0% premium, cash +49,875c |
| Same, 101 lb | `sell_product` 101 lb | `BUYER_CHANNEL_CAP`, `saleableLb: 100`, band `watch`, cash 0 |
| 10 delivered contracts at year 5 | `sell_product` 200 lb with persisted band forced preferred | OK, 530c/lb (+6%), cash +105,735c |
| Persisted band suspended | `sell_product` 10 lb | `BUYER_SUSPENDED`, band `suspended`, cash 0 |
| Forged persisted preferred, derived watch | `sell_product` 200 lb | `BUYER_CHANNEL_CAP`, band `watch`, `saleableLb: 100` (forgery cannot upgrade) |

So low standing **does** block (suspended) or shrink (watch 100 vs reliable 500 vs preferred 2000) the channel, and the band changes the paid price. This stage is functional inside the engine.

## What is broken

1. **A stale persisted band pins a higher derived band down.** The sale's authoritative band is the **worse** of `entry.buyerStanding.band` and `derivedApiaryBuyerStanding(state).band` ([`registry-livestock-sales.ts:1218-1238`](/workspace/farmer-bench/src/farmbench/tools/livestock/registry-livestock-sales.ts:1218)). `harvestApiaryHoney` writes `buyerStanding` from the **prior persisted counters only**, ignoring `state.apiaryContracts` ([`registry-apiary-harvest.ts:286-315`](/workspace/farmer-bench/src/farmbench/tools/livestock/registry-apiary-harvest.ts:286)). On day 1 a first harvest writes `{score: 54, band: watch}`; even if the agent has 10 settled delivered contracts, the same-day sale uses `watch` (cap 100, 0%) until a Night pass rewrites the entry. Probe `probe4` `preferredYear5`: `manage_bees action=standing` returned preferred 90/6% while `sell_product` 200 lb returned `BUYER_CHANNEL_CAP` band `watch`, `saleableLb: 100`.
2. **Two standing readouts disagree.** `get_apiary_quality` ([`foundation.ts:871-894`](/workspace/farmer-bench/src/farmbench/tools/registry/foundation.ts:871)) returns the persisted `{score, band}` and drops `premiumPct` whenever a persisted record exists, while `manage_bees action=standing` returns the derived `{score, band, premiumPct}`. Probe `preferredMismatch` (`probe4`) showed quality `{54, watch}` vs standing `{90, preferred, 6}`.
3. **Suspension can only come from residue flags or forced penalties**; a direct `buyerStanding` suspension is not a persisted input an agent can reach (it is overwritten by Night's `withDerivedApiaryStanding`). This is probably intended (see `lat.md/community-welfare.md`), but the agent has no `get_market_standing`-style read for the derived apiary band.
4. **`lat.md/enterprise-economics.md:27` documents the channel cap as `DEFAULT_BUYER_CHANNEL_LB` (500 lb) for every non-suspended band**, contradicting the code's 100 / 500 / 2000 band ladder.

## Fix

- In `sellLivestockProduct` derive the authoritative band once from `derivedApiaryBuyerStanding(state)` (and apply an explicit persisted suspension as the only allowed downgrade), or pass `state.apiaryContracts` into the harvest standing write.
- Make `harvestApiaryHoney` rewrite `buyerStanding` from `derivedApiaryBuyerStanding(state)` instead of prior counters.
- Have `get_apiary_quality` return the derived standing (score, band, premiumPct, capacity) and one shared enabling hint.
- Correct `lat.md/enterprise-economics.md` to the band ladder implemented in `sellLivestockProduct`.
