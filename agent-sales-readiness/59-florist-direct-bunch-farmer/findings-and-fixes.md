# Findings and fixes — florist-direct-bunch farmer

Re-derived from current source. Every finding cites a file/symbol pair with its live-caller chain, or a fixed-seed probe command whose result is explicitly marked unobserved because `bun` is absent. Severities: Critical / High / Medium / Low / Info.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **Critical** | No florist channel, no `sunflower_flowers` crop id and no `bunch` unit exist, so the whole lens is unreachable. | 1, 2, 7, 8 |
| F-02 | **Critical** | No `florist_a/b/c/cull` grade key in the canonical table; all four grades silently take the 5% default. | 2, 3 |
| F-03 | High | Standing is applied twice to the direct price; the headline premium is not a complete price predictor. | 3 |
| F-04 | High | Capacity is bushel-style, whole-lot rejection, shared with elevator receiving via one helper. | 4 |
| F-05 | High | Caller price aliases are ignored but not *reported* on the ordinary crop sale path. | 2, 3, 5 |
| F-06 | Medium | `DIRECT_LABOUR_CENTS_PER_HOUR` is a code literal with no catalog wage provenance; flower minutes-per-bunch absent. | 5 |
| F-07 | Medium | `directDeliveryOutcome` and `applyDeliveryWindowMisses` key misses differently, so standing can diverge. | 6 |
| F-08 | Medium | `get_market_channels` exposes no accepted grades, unit or pre-sale bunch quote. | 1, 4 |
| F-09 | Info | Runtime probe unavailable (`bun` absent); no tool result fabricated. | 1–8 |
| F-10 | Medium | Root README profit prose drifts from the committed baseline artifact. | 8 |
| F-11 | Low | Direct standing is shared with forward-default appeal, so a non-forward persona can move it. | 6 |

## F-01 — Critical — no florist wiring at all

- **Evidence:** cross-tree sweep finds `florist|bunch|sunflower_flowers|ornamental|bouquet` zero times in `src/farmbench/**` and non-test `lat.md/**`. `catalog/data/markets/markets.json:4-115` has only `spot_elevator`, `coop_contract`, `direct_local`, `direct_csa`, `food_hub`, keyed to grain/pumpkin/potato/sunflower crop ids (`markets.json:8-24,57,68-78,92-104`). `core/units.ts:13-19` has no `bunch`. `catalog/data/crops/sunflower.json:64-68` is the oilseed crop at 25¢/lb, not an ornamental bunch. `sell_direct` returns `UNKNOWN_CHANNEL` at `market-channels.ts:343-349` before grade/capacity/labour/standing logic.
- **Effect:** an agent cannot list, cut, bunch, quote or sell a flower lot. Premium, labour, capacity and standing helpers are live but unreachable; the persona's entire edge is cosmetic.
- **Fix:** add a `channel_type:'direct'` florist row to `markets.json` with `crop_ids:['sunflower_flowers']`, `unit:'bunch'`, accepted grades, `daily_capacity_units`, `labour_minutes_per_unit`, `price_premium_pct` and a low-confidence provenance block; add `bunch` to `CANONICAL_UNITS` (`core/units.ts:13-19`) and a `sunflower_flowers` crop catalog record with `base_price` and `provenance.economics`. **Nearest owner:** `direct_local` (`markets.json:54-63`) — extend it, do not invent a new dispatcher route. [[lat.md/catalog-domains#Catalog domains#Products, markets, and finance]]

## F-02 — Critical — florist grade ladder silently defaults

- **Evidence:** `GRADE_DISCOUNTS` (`engine/grade-discounts.ts:19-56`) keys are beef carcass, `US No. 1/2/3`, `grade_1`, `malting`, `A`, `free-range A`, `high moisture`, `light test weight`, `feed`, `B`, `C`, `smoke_damaged`, `processing`, `sample`, `sprout_damaged`, `heat_damaged`, `immature`, `chilled`, `rotted`. No florist key. `gradeDiscountRate` returns `DEFAULT_GRADE_DISCOUNT = 0.05` for unknown grades (`grade-discounts.ts:64`, forwarded at `market-sale-paths.ts:55,58-60`). `GRADE_MULTIPLIERS` (`market-sale-paths.ts:223-231`) derives from that table, and `gradeMultiplier` clamps an unknown florist grade to `1 - 0.05 = 0.95` (`:234-238`). `CANONICAL_GRADE_DISCOUNTS` is the same object (`grade-discounts.ts:73-74`), so there is no second table to blame.
- **Effect:** `florist_a` and `florist_cull` pay the same haircut; the grade ladder is decoration, and a cull bunch can collect 95% of base on a product-style path — the primary mint risk in this lens.
- **Fix:** add the four florist keys with calibrated rates to `GRADE_DISCOUNTS` (`grade-discounts.ts:19-56`) and register them in `catalog/provisional.ts#PROVISIONAL_REGISTER`; assert in `specialtyCropEconomicsBand` or a new grade test that every emitted flower grade exists. [[lat.md/enterprise-economics#Enterprise economics#Chains and sale paths]]

## F-03 — High — standing applied twice

- **Evidence:** `directPremiumPct` scales the headline by standing (`direct-channels.ts:24-30`) inside `directSalePriceCents` called at `market-channels.ts:760-764`; then `settledLotPriceCents` receives `counterpartyScore: standing` (`:774`) and applies `reputationPriceMultiplier` (`market-sale-paths.ts:148-162`, `reputation.ts:60-69`).
- **Effect:** a headline of 22% at standing 70 does not predict realized price; two state paths must agree for a quote to be explainable.
- **Fix:** choose one authoritative standing term (prefer the `directSalePriceCents` premium) and remove `counterpartyScore` from the direct call at `:774`, or publish both multipliers in `get_market_channels` (`quotes.ts:299-307`). [[lat.md/community-welfare#Community and welfare#Counterparty reputation]]

## F-04 — High — capacity unit and rejection shape

- **Evidence:** `directCapacityRemaining` (`direct-channels.ts:47-58`) is called by `sell_direct` (`market-channels.ts:561-576`) and by elevator receiving (`logistics.ts:419`). Capacities 4000/600/2500 are bushel-style (`markets.json:47,81,107`). Over-capacity returns `CAPACITY_EXCEEDED` with no `saleableQuantity` (`:566-575`); the counter is keyed `${channelId}:${crop}` (`:554`).
- **Effect:** a bunch sale beyond 600/2500 "units" is refused wholesale; an agent must guess the cap, and mixed-flower days have independent counters.
- **Fix:** add a bunch-denominated florist capacity, report `saleableQuantity` on rejection, and publish the counter key in `get_market_channels` (`quotes.ts:299-307`). [[lat.md/marketing-channels#Marketing channels#Direct channels]]

## F-05 — High — caller prices silently ignored on the ordinary path

- **Evidence:** `IGNORED_SALE_PRICE_ARGS` (`markets.ts:105-117`) and `FINISHED_GOOD_PRICE_ARGS` (`tools/registry/markets.ts:95-100`) are merged into `REJECTED_PRICE_ARG_KEYS` (`input-schema-fallbacks.ts:251-259`). `sell_direct` computes `ignoredArgs` at `:546-548` but only echoes it when `finishedPrice !== undefined` (`:889`); the ordinary crop branch at `:733-795` never reads a caller price, yet reports none as ignored.
- **Effect:** a forged `priceCents` cannot mint cash (the engine quote is authoritative at `:760-776`), but the rejection is unnamed — the audit's "rejection must name the enabling tool/reason" criterion fails.
- **Fix:** return `ignoredArgs` unconditionally in the `sell_direct` result at `:862-894` and add a named `IGNORED_CALLER_PRICE` data field on the ordinary branch. [[lat.md/validity#Validity#Exploits, metamorphic, and counterfactual]]

## F-06 — Medium — labour rate is a literal

- **Evidence:** `DIRECT_LABOUR_CENTS_PER_HOUR = 1_800` (`direct-channels.ts:12`) is the default for `directLabourCostCents` (`:64`) and is reused at `automation.ts:158` and `diversified-enterprises.ts:494`; it is absent from `catalog/provisional.ts`, `catalog/source-register.ts` and `catalog/data/labour/labour.json`. No flower `labour_minutes_per_unit` exists (`markets.json:82,108` are grain values).
- **Effect:** bunching labour is a real cash debit but its rate cannot be audited to a wage source, and there is no minutes-per-bunch figure to drive it.
- **Fix:** load the hourly rate from a catalog wage record with provenance and set the florist channel's per-bunch minutes. [[lat.md/marketing-channels#Marketing channels#Direct channels]]

## F-07 — Medium — miss-key mismatch

- **Evidence:** `directDeliveryOutcome` reads `funds['delivery_miss:' + channelId]` (`direct-channels.ts:107-111`), while `applyDeliveryWindowMisses` writes `deliveryMissKey(item.rankedBuyerId ?? item.productId ?? 'elevator')` (`market-system.ts:771,786`) and keys standing by the same buyer (`:767-768`). The booking lookup in `directDeliveryOutcome` matches `item.productId === channelId` (`direct-channels.ts:116`).
- **Effect:** a miss recorded under a ranked buyer id is invisible to the direct outcome helper, so standing can move on the nightly path but the sale still reports on-time.
- **Fix:** resolve both paths through `buyerStandingKey` (`buyer-standing.ts:31-35`) or `buyerStandingKey(channelId)`. [[lat.md/community-welfare#Community and welfare#Counterparty reputation]]

## F-08 — Medium — observation missing direct terms

- **Evidence:** `get_market_channels` returns channel fields plus `effectivePremiumPct`, `soldToday`, `remainingCapacity`, `gateSatisfied`, `enablingTool` (`quotes.ts:299-307`) but no `unit`, `acceptedGrades` or standing-scaled quote. `buildSalesObservationSlices` publishes only the elevator spot quote (`observe-views.ts:593-664`).
- **Effect:** an agent cannot see what grade a florist accepts or what a bunch would pay before committing.
- **Fix:** add the three fields to `get_market_channels`, sourcing the quote from `directSalePriceCents` (`direct-channels.ts:33`). [[lat.md/tool-catalog#Tool catalog#Markets and logistics]]

## F-09 — Info — runtime probe unavailable

- **Evidence:** `command -v bun` empty; `package.json` pins `bun@1.3.14`; exact command `bun run farmbench run --driver scripted_farm_year --seed 1` (`README.md:44`) not executed. No result fabricated; all deltas in stage docs are labelled source-predicted.
- **Effect:** findings are source- and artifact-verified only.
- **Fix:** re-run on a Bun 1.3.14 host with seeds 1 and 3 and attach `cashCents`, `inventory`, `counterpartyStanding` before/after `sell_direct`.

## F-10 — Medium — profit prose drift

- **Evidence:** root `README.md:3` quotes seed 1/2/3 profit −2,103,118 / −2,968,792 / +431,722¢; `docs/reference/scripted-year-baseline.json#attempts` records −20,105,289 / −26,548,381 / −13,077,812¢ with `profitable:false` for all three. `lat.md/validity-evidence.md:11` repeats the README figures.
- **Effect:** an agent cannot trust the published season baseline.
- **Fix:** regenerate both prose sites from the artifact. [[lat.md/validity-evidence#Baselines]]

## F-11 — Low — shared direct/forward standing

- **Evidence:** `appeal_contract_default` writes `counterpartyStanding[buyer]` at `market-channels.ts:180-183`; `getBuyerStanding` reads that same map for every buyer id (`buyer-standing.ts:89-98`).
- **Effect:** a persona that signs no forward can still have its florist standing moved by a default/appeal on the same id.
- **Fix:** namespace direct standing by channel prefix.

## Resolved since the v2 sweep (current source)

- **v2 F-02 (caller-forgeable on-time delivery):** FIXED. `sell_direct` passes `directDeliveryOutcome(...)` into `directStandingDelta` at `market-channels.ts:556-560,680-684,831-834`; no caller flag is read.
- **v2 F-04 (no capacity enforcement):** FIXED for existing channels: `CAPACITY_EXCEEDED` at `market-channels.ts:561-576`.
- **v2 F-05 (no `get_market_channels`):** FIXED at `quotes.ts:261-309`.
- **v2 F-06 (labour only displayed):** FIXED: real `labor`/`cash` ledger at `market-channels.ts:803-828`.
- Residual: all of the above are still flower-unreachable (F-01).

## Recommended fix order

1. F-01 — florist channel, crop id, bunch unit (unblocks every other stage).
2. F-02 — four florist grade keys in the canonical table.
3. F-05 — report ignored caller prices on the ordinary path.
4. F-03 — collapse double standing application.
5. F-04 — bunch-denominated capacity with partial fill.
6. F-06 — source the wage and per-bunch minutes.
7. F-07 — unify miss keys.
8. F-08 — expose direct terms in observation.
9. F-10 — refresh profit prose.
10. F-11 — namespace standing; F-09 — re-run probes on Bun.
