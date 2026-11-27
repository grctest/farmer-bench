# Findings and fixes — oilseed-sunflower-buyer farmer

Re-derived from current source. Every finding cites a file/symbol pair with its live-caller chain or a fixed-seed probe explicitly marked unobserved (`bun` absent). Severities: High / Medium / Low / Info.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | High | No oil-manufacturer channel quoting ¢/lb; the lot falls to elevator/coop/direct bushel-style channels. | 1, 3, 7, 8 |
| F-02 | High | The ¢/lb payable price is incidental to the book-value cap over a 2,000¢/bu market literal. | 3, 8 |
| F-03 | High | No explicit unit-mismatch guard; `isOilseedWeightLot` has no sale-path caller and no `bunch` unit exists. | 4, 6, 8 |
| F-04 | Medium | No canonical sunflower bushel weight; 30 lb/bu lives only in the grain-handling catalog. | 1, 2, 5 |
| F-05 | Medium | Lot `unit` derives from `yieldUnit` with no cross-check against `base_price.unit`. | 2, 7 |
| F-06 | Medium | Caller price/unit aliases are ignored but not reported on ordinary sale paths. | 5, 6 |
| F-07 | Medium | No oilseed-specific sale grade; ornamental labels silently default to 5% rather than being rejected. | 5 |
| F-08 | Medium | No flower/`sunflower_flowers` product exists, so leakage is impossible by absence, not by testable guard. | 4, 7, 8 |
| F-09 | Info | Runtime probe unavailable (`bun` absent); no result fabricated. | 1–8 |
| F-10 | Medium | Root README profit prose drifts from the committed artifact. | 8 |

## F-01 — High — no oil buyer channel

- **Evidence:** `catalog/data/markets/markets.json:4-115` lists five channels and includes `sunflower` in `spot_elevator` (`:15`), `coop_contract` (`:41`), `direct_local` (`:57`), `direct_csa` (`:71`) and `food_hub` (`:100`). None is an oil manufacturer or quotes ¢/lb. Keyword sweep finds no `oil_manufacturer` string. `getBuyerStanding` (`buyer-standing.ts:80-125`) has no oil buyer id to resolve.
- **Effect:** the persona cannot sell to an oil manufacturer; cash comes from generic elevator/direct outlets.
- **Fix:** add an `oil_manufacturer` channel with `crop_ids: ['sunflower']`, `unit: 'lb'`, a ¢/lb premium and a buyer contact, routed through `sell_direct`. **Nearest owner:** `spot_elevator` (`markets.json:5-31`) or `direct_local` (`:54-63`). [[lat.md/marketing-channels#Direct channels]]

## F-02 — High — ¢/lb outcome is incidental

- **Evidence:** `DEFAULT_PRICE_PROFILES.sunflower` (`markets.ts:227-231`) is a bushel-denominated 2,000¢ literal. `settledLotPriceCents` (`market-sale-paths.ts:184-198`) returns `min(booked per-unit, graded market quote)`. A sunflower lot is booked at ≈25¢/lb (`crop-completion.ts:2006-2010`), so the payable price is ≈25¢ per **lot unit (lb)** only because the book value is much smaller than 2,000.
- **Effect:** if the booked value rises above 2,000 or the lot unit changes, a pound lot would be paid at a bushel price — a mispricing risk with no guard.
- **Fix:** add a ¢/lb buyer quote and a unit assertion at settlement that an `isOilseedWeightLot` lot can only be priced in `lb`. [[lat.md/enterprise-economics#Chains and sale paths]]

## F-03 — High — no explicit unit leakage guard

- **Evidence:** `CANONICAL_UNITS` (`core/units.ts:13-19`) has no `bunch`; `isOilseedWeightLot` (`crop-quality.ts:1601-1606`) is exported but has no caller under `src/farmbench/tools/**`. `sell_direct` checks only `channel.crop_ids` (`market-channels.ts:364-379`) and resolves lots by `productId` (`:418-426`); no unit comparison exists.
- **Effect:** if a florist channel/product were added, an oilseed lot could be sold as bunches with no rejection — the exact leakage this lens forbids.
- **Fix:** add `assertSaleUnit(lot, channelOrProduct)` returning `UNIT_MISMATCH` with lot id and expected unit, calling `isOilseedWeightLot` on the sale path. [[lat.md/core-primitives#Units]]

## F-04 — Medium — bushel weight authority split

- **Evidence:** `BUSHEL_WEIGHT_POUNDS` (`core/units.ts:28-36`) has corn/sorghum/soybeans/wheat/oats/barley/canola but no sunflower; the 28–32 lb/bu band is only in `grain-handling.json:226-245`, consumed by `oilseedLbPerBushel` (`crop-quality.ts:1589-1598`). `RMA_CROP_PROFILES.sunflower` (`calibrated-finance.ts:174-191`) restates the 30 lb/bu basis as a comment and a computation.
- **Effect:** three sources describe the basis with no single canonical key; a grain-only path would fall back to 56 lb/bu (`:1580`) for sunflower.
- **Fix:** add `sunflower: 30` to `BUSHEL_WEIGHT_POUNDS` or assert the catalog profile as the only authority in `oilseedLbPerBushel`. [[lat.md/core-primitives#Units]]

## F-05 — Medium — lot unit derived without cross-check

- **Evidence:** `crop-completion.ts:1013-1014` derives the expected unit from `crop.yield_ceiling.unit.split('/')[0]`; `harvestToInventory` is called with `unit: stand.yieldUnit` (`:1985`) while `basePriceCentsPerUnit` comes from `crop.base_price.amount_cents` (`:1970`). No assertion compares the two units.
- **Effect:** a catalog edit to `bu/ac` would make a sunflower lot bushel-denominated while its price stays 25¢/lb.
- **Fix:** add an invariant that `lot.unit === crop.base_price.unit` for price-denominated crops. [[lat.md/crops#Crop quality and rotation memory]]

## F-06 — Medium — silent caller alias rejection

- **Evidence:** `IGNORED_SALE_PRICE_ARGS` (`markets.ts:105-117`) omits `unit`; `sell_spot` and ordinary `sell_direct` omit `ignoredArgs` (`market-channels.ts:889`), while the specialty route reports them (`markets-specialty.ts:1203-1242`).
- **Effect:** a forged `unit: 'bunch'` or `priceCentsPerUnit` cannot mint cash but is not named.
- **Fix:** echo ignored aliases with a named `IGNORED_CALLER_PRICE`/`UNIT_MISMATCH` result on all sale paths. [[lat.md/validity#Exploits, metamorphic, and counterfactual]]

## F-07 — Medium — no oilseed sale grade

- **Evidence:** sunflower lots get generic grain grades from `harvestGrade` (`crop-completion.ts:1998-2005`); `GRADE_DISCOUNTS` (`grade-discounts.ts:19-56`) has no oil quality/FFA grade; unknown grades default to 5% (`:64`). `sunflower_oil` programme text requires oil >40% and FFA <2% (`specialty-contracts.ts:771-775`) but no field stores it.
- **Effect:** an ornamental or unknown label cannot inflate an oil lot (it yields at most a 0.95 multiplier), but it also cannot be explicitly rejected.
- **Fix:** add an oil quality grade field and a `GRADE_DISCOUNTS` key, and reject grades not emitted by the oilseed harvest path. [[lat.md/enterprise-economics#Chains and sale paths]]

## F-08 — Medium — florist side absent

- **Evidence:** keyword sweep finds no `sunflower_flowers`/`florist`/`bunch` id in source or catalog; `markets.json:4-115` has no flower channel and `core/units.ts:13-19` no bunch unit.
- **Effect:** the persona's leakage probe returns `UNKNOWN_CHANNEL` rather than a unit-mismatch rejection, so the guard is untested.
- **Fix:** add a `sunflower_flowers` crop/product/channel and exercise the F-03 guard against it. [[lat.md/catalog-domains#Products, markets, and finance]]

## F-09 — Info — runtime probe unavailable

- **Evidence:** `command -v bun` empty; `package.json` pins `bun@1.3.14`; `bun run farmbench run --driver scripted_farm_year --seed 1` (`README.md:44`) not executed. No result fabricated.
- **Effect:** source/artifact verification only.
- **Fix:** re-run seeds 1 and 3 on a Bun host and attach `priceCentsPerUnit`, `unit` and cash deltas.

## F-10 — Medium — profit prose drift

- **Evidence:** `README.md:3` and `lat.md/validity-evidence.md:11` quote −2,103,118 / −2,968,792 / +431,722¢; `docs/reference/scripted-year-baseline.json#attempts` records −20,105,289 / −26,548,381 / −13,077,812¢, all `profitable:false`.
- **Effect:** published baseline cannot be trusted.
- **Fix:** regenerate prose from the artifact. [[lat.md/validity-evidence#Baselines]]

## Recommended fix order

1. F-01 — add the oil-manufacturer ¢/lb channel.
2. F-02 + F-03 — explicit unit assertion and ¢/lb quote so pounds cannot be priced as bushels/bunches.
3. F-08 — add `sunflower_flowers` so the guard is testable.
4. F-04 — canonical sunflower bushel weight.
5. F-05 — lot-unit/base-price-unit invariant.
6. F-06 — report ignored caller price and unit aliases.
7. F-07 — oilseed sale grade.
8. F-10 — refresh profit prose; F-09 — re-run probes on Bun.
