# Findings and fixes — wool-fish-carcass-grading farmer

Severity-ranked, source-verified findings for the lot grades and dressing yields set animal-product value; which products and grading paths actually exist lens. Every cited symbol was opened in current source and its live-caller chain traced across `src/`. No live model provider was used. Runtime claims are labelled as executed probes; committed-artifact claims are labelled as such.

## Verdict

**PARTIAL — wool/carcass grade and fish grade now reach cash, but dressing yield is a fixed literal, fish is off-catalog/projection-blind, and the published lens counterfactual is a synthetic wool lot rather than a real grading season.**

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **High** | Dressing yield is a fixed literal with no state or tool path | 2, 7, 8 |
| F-02 | **Medium** | Fish is off-catalog and its projected grade/thresholds are unpublished | 1, 2, 4 |
| F-03 | **Medium** | Animal-product quote in observation is zero because market prices are crop-only | 1 |
| F-04 | **Medium** | Published lens counterfactual is a synthetic wool lot, not a grading season | 8 |
| F-05 | **Low** | WOOL_CENTS_PER_LB duplicates the catalog price | 3 |
| F-06 | **Info (works)** | Live grade and settlement chain verified | 3, 4, 5, 6 |

---

## F-01 — High — Dressing yield is a fixed literal with no state or tool path

- **Evidence:** `tools/registry/markets.ts:1245,1251,1255` hardcodes 0.62/0.74/0.72; `tools/livestock/registry-livestock-depth.ts:121` has a separate 0.74 helper; no `dressingYieldPct` symbol exists anywhere in `src/`.
- **Stage:** 2, 7, 8
- **Fix:** Persist a state-derived yield on the herd/lot seam, surface it in observation and both processing payout paths, and assert a seeded payout gap.

## F-02 — Medium — Fish is off-catalog and its projected grade/thresholds are unpublished

- **Evidence:** No `fish` row under `catalog/data/products/**`; `sell_product` rejects it (`registry-livestock-sales.ts:399-403`); `PondObservation` (`observe.ts:992-1002`) and `fishPondStatus` omit grade; thresholds `animal-enterprises.ts:123-126` are not in `get_fish_pond_status` (`crop-animal-expansion.ts:637-665`).
- **Stage:** 1, 2, 4
- **Fix:** Add a catalog fish SKU, publish projected grade plus thresholds, and keep `sell_fish` as an alias reporting the catalog quote.

## F-03 — Medium — Animal-product quote in observation is zero because market prices are crop-only

- **Evidence:** `observe-views.ts:621` prices every saleable lot from `market.pricesCents[lot.productId]`; `catalog/data/markets/markets.json` lists only crop channels/prices, so wool/fish/graded-carcass lots display a 0 base quote even though `sellLivestockProduct` prices from the catalog product table.
- **Stage:** 1
- **Fix:** Route animal-product observation quotes through the product catalog used by the sale handler.

## F-04 — Medium — Published lens counterfactual is a synthetic wool lot, not a grading season

- **Evidence:** `lifecycle-drivers-environmental.ts#saleLens` spec at `:1168` injects `grade:'A'`/`'processing'` into a fake lot; the committed artifact reports seed 3 and `pass:true`.
- **Stage:** 8
- **Fix:** Replace with a real `woolGradeForHerd`/`fishGrade`/dressing-yield driver and publish the seed-1 delta; flag proxy lanes with `proxy:true`.

## F-05 — Low — WOOL_CENTS_PER_LB duplicates the catalog price

- **Evidence:** `animal-enterprises.ts:24` is 113; `catalog/data/products/livestock.json:83-88` is also 113. Today they agree, but book value and realized cash are sourced separately.
- **Stage:** 3
- **Fix:** Derive book value from the catalog product price and add a reprice-propagation test.

## F-06 — Info (works) — Live grade and settlement chain verified

- **Evidence:** `woolGradeForHerd`→`shearWool`→`lotQualityMultiplier`→`baseRevenueCents`→`cash`/`receivables`; `fishGrade`→`harvestFishPond`→`sellFish`→`settledLotPriceCents`→`cash`; `processorDeliveryAcceptance` rejects before any receivable; `PRODUCT_PRICE_ARGS` (`registry-livestock-sales.ts:176,391-397`) rejects caller prices.
- **Stage:** 3, 4, 5, 6
- **Fix:** No change required; retain the caller-price rejection tests.


## Verified working (no fix required)

Grade-to-cash is live for wool, carcass and fish (`woolGradeForHerd`, `beefCarcassGradeForHerd`, `fishGrade` → `gradeMultiplier`/`FISH_GRADE_MULTIPLIER` → catalog-priced receivable/cash). `GRADE_MULTIPLIERS` is derived from the canonical `GRADE_DISCOUNTS` table. Processor rejection, residue rejection and buyer-standing posting are real. Caller-supplied prices are rejected by `PRODUCT_PRICE_ARGS`.

## Probe method and limits

**Runtime probe (source-verified, executed).** The workspace 9p mount returned `EIO` for direct `bun` reads, so the CLI was executed from a byte-identical local snapshot of `src/` at `/tmp/opencode/runroot`: `bun src/farmbench/cli.ts run --driver scripted_farm_year --seed 1`. Result: 1,460 ticks, `finalHash=6049230ff66fb467ed694b3c149b15d8b68b40e8b298e454dd4e36785cc2ce8b`, `navCents=15,075,711`, `profitCents=-20,105,289`, `profitable=false`, `cropYears=["corn_early"]` — byte-identical to `docs/reference/scripted-year-baseline.json` seed 1. No live model provider was used. A companion pure-helper probe printed the numeric values quoted in the stage documents below. A `smoke --seed 1` probe also completed 4 phases.

**Artifact-backed only (not runtime-probed here).** `docs/reference/scripted-year-baseline.json#lensCounterfactuals` is committed evidence produced by `src/farmbench/runner/scenario-library.ts#runAllLensCounterfactuals`; it is replayed by `bun run reference:check` but was not re-executed by this audit.

## Blockers

No operator-authorised live model was used; the workspace mount blocks direct `bun` reads, so runtime evidence came from a byte-identical local source snapshot. The seed-1 year exercises crops only, so no animal-grade dispatcher sale was observed; all mechanic-level claims are source-verified and helper-probed, and the committed lens delta is seed 3 and proxy-based.
