# Findings and fixes — calf-piglet-product farmer

Severity-ranked findings from a source-verified v2 re-analysis of the young-stock product sales loop. Every section-4 symbol was opened in current source and its callers traced across `src/` and `tests/`; dispatcher registration, schema expressibility, lot minting, cash/receivables/NAV/reputation settlement and the committed artifact were checked. One fixed-seed `--seed 1` dispatcher probe was attempted but blocked by injected `Input/output error` on `bun` and `src/**` imports after several retries; **no probe result is claimed**, and no live model provider was used.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **Critical** | No piglet product: no catalog row, no species mapping, no per-head young-pig product. | 2, 3, 6, 8 |
| F-02 | High | Young-stock grade cannot vary the quote: `gradeMultiplier` is live into cash but processed lots are hardcoded `grade:'A'`. | 4 |
| F-03 | Medium-High | `saleableLots` quotes livestock lots from the crop market and hints `sell_spot`; wrong enabling tool and 1¢ floor quote. | 1, 5 |
| F-04 | Medium | Species mapping is a hand-written switch; a new `piglet` row would fail closed until code changes. | 3, 6 |
| F-05 | Medium | Two-step `process_livestock` → `sell_product` chain and standstill prerequisites are not advertised as an opportunity. | 1, 5 |
| F-06 | Medium | Success-time buyer standing writes `reputation.processor`, not the gate-relevant standing seam. | 7 |
| F-07 | Medium | Reference artifact exercises no young-stock sale and its prose figures have drifted from the JSON. | 8 |
| F-08 | Info (works) | Beef-calf chain live: catalog lot → engine quote → cash/receivables/NAV/reputation, caller price rejected, unmapped products fail closed. | 2–7 |
| F-09 | Info | Fixed-seed probe unreproducible here (EIO); all findings source-verified + committed artifact. | all |

---

## F-01 — Critical — no piglet product coverage

- **Evidence:** `src/farmbench/catalog/data/products/livestock.json:4-226` has `pork` at 75¢/lb (`:99-113`) and `beef-calf` at 150,000¢/head (`:115-129`) but no `piglet` row. `src/farmbench/catalog/data/animals/animals.json:95-101` permits `swine` products only `pork`/`manure`. `speciesForLivestockProduct` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:75-97`) has no piglet case (`default:null` at `:94-95`), and `sellLivestockProduct` returns `UNKNOWN_ID` for an unknown catalog id at `:215-220`. `process_livestock` rejects a product not in `animal.products` (`src/farmbench/tools/registry/animal-care.ts:864-874`).
- **Effect:** one half of the persona's edge is unrepresentable: there is no catalog id, per-head price basis or species mapping for a piglet, so no piglet value can reach cash, receivables, NAV or buyer standing. The only substitute is a pounds-based `pork` lot worth a fraction of a head-count calf lot.
- **Fix:** add a `piglet` row with provisional per-head price and provenance to `livestock.json`, add `piglet` to `swine.products` in `animals.json`, add `piglet → swine` to both mapping functions (`registry-livestock-sales.ts:75-112`), extend the processing product maps so `process_livestock` can mint the lot, and assert catalog coverage for young-stock species ([[lat.md/catalog-domains#Schema and validation]]).

## F-02 — High — young-stock grade cannot vary the quote

- **Evidence:** `gradeMultiplier` (`src/farmbench/engine/market-sale-paths.ts:220-223`) is live: `registry-livestock-sales.ts:164,305-341` folds it into `productQualityMultiplier`, then `baseRevenueCents` at `:660-667` and the cash ledger at `:826-878`; apiary callers at `registry-apiary-harvest.ts:228,231,248`. But `process_livestock` stamps `grade:'A'` unconditionally (`animal-care.ts:973`), with no grade computation in its gate chain (`:875-917`) or amount derivation (`:918-933`).
- **Effect:** the documented grade-to-cash path is real but non-actionable for young stock; the agent cannot improve a calf/piglet quote by grading, and welfare/certification provide the only premium.
- **Fix:** derive a state-derived grade in `process_livestock` from weight/health/condition/age and write it at `animal-care.ts:973`; echo `gradeMultiplier` in `sell_product` result data; add a seeded grade-vs-cash counterfactual ([[lat.md/validity#Exploits, metamorphic, and counterfactual]]).

## F-03 — Medium-High — observation misroutes livestock lots to the grain sale tool

- **Evidence:** `buildSalesObservationSlices` (`src/farmbench/engine/observe-views.ts:310-376`) builds `saleableLots` from every non-empty inventory lot (`:320-323`) and computes `basePriceCentsPerUnit = market?.pricesCents[lot.productId] ?? 0` (`:327`), then floors the quote at 1¢ (`:330-335`) and sets `enablingTool:'sell_spot'` (`:374`) for all lots. A `beef-calf` lot has no crop market price, so the agent sees a 1¢ quote and a grain tool hint.
- **Effect:** the agent is steered to a tool that rejects the lot and cannot see the real catalog price, breaking the "observable" quality bar for this lens.
- **Fix:** branch on lot category: for livestock products use `product.base_price.amount_cents`/unit and `enablingTool:'sell_product'`; keep grain lots on `sell_spot`.

## F-04 — Medium — hand-written species mapping is a drift hazard

- **Evidence:** `speciesForLivestockProduct` is a nine-case switch (`registry-livestock-sales.ts:75-97`); `speciesIdsForLivestockProduct` (`:99-112`) adds two multi-species cases; `market-channels.ts:292` reuses the same switch to classify direct-channel products.
- **Effect:** adding the piglet catalog row without a code change fails closed (`INVALID_SALE` at `:222-229`) instead of working, and the same omission misclassifies the product for direct channels.
- **Fix:** derive species from catalog `animal.products` with a validated override table; add a coverage assertion over every saleable livestock product; keep the fail-closed rejection with the product id in the data.

## F-05 — Medium — mint-then-sell chain is undiscoverable

- **Evidence:** `profit-opportunities.ts:151-153,361` offers only `livestock_processing → send_to_processing`; `herdDecisionProjection` (`observe-alerts.ts:1362-1396`) has no product id or standstill-linked enabling tool beyond `standstill.daysRemaining` (`:1392-1395`); `process_livestock`'s standstill gate is at `animal-care.ts:886-917`.
- **Effect:** an agent calling `sell_product` on a fresh calf cohort gets `INSUFFICIENT_INVENTORY` with no enabling hint, then `STANDSTILL_BLOCK` if it tries to process too early.
- **Fix:** add a `youngstock_product_sale` opportunity with `enablingTool:'process_livestock'` and `sell_product` follow-on; echo `daysRemaining` and `lotId` in the opportunity and rejection data.

## F-06 — Medium — success reputation does not reach gate-relevant standing

- **Evidence:** success calls `recordSaleReputation(state,'processor',revenueCents)` (`registry-livestock-sales.ts:883-890`; `reputation.ts:154-161`). That seam is read by the cull-quote slice (`observe-views.ts:550-564`) and `buyerStanding.counterparties` (`:689-698`), but the direct-channel/contract gate seam `extendedSystems.marketSalePaths.counterpartyStanding` is written only on residue rejection (`registry-livestock-sales.ts:308-373`).
- **Effect:** repeated successful calf sales improve an observation number but not sale terms or capacity.
- **Fix:** mirror successful product sales into `marketSalePaths.counterpartyStanding` and read it in the product sale gate; echo the standing delta in result data.

## F-07 — Medium — artifact omits young-stock sales; prose drifted

- **Evidence:** `docs/reference/scripted-year-baseline.json` seed profits −470,673 / +883,993 / +1,511,275¢ with one harvested crop lot; `src/farmbench/runner/scripted.ts:740` sells only eggs via `sell_product`. `README.md:3` and `lat.md/validity-evidence.md:11` quote different figures and a different profitability narrative.
- **Effect:** no committed fixed-seed evidence that a young-stock sale settles, and readers can mis-state the baseline.
- **Fix:** add a `youngstock_product_sale` mechanic scenario publishing cash/book/reputation/NAV; reconcile the prose with the JSON.

## F-08 — Info (verified working, no fix required)

- `beef-calf` per-head catalog row and animal→product permission exist (`livestock.json:115-129`; `animals.json:41-47`); `process_livestock` mints a 150,000¢/head lot with real inventory debit and head removal (`animal-care.ts:918-942`).
- `sell_product` route is live and phase-safe (`markets.ts:526-532`); engine quote authoritative; caller price keys hard-rejected (`registry-livestock-sales.ts:133-142,215-226`).
- Unmapped catalogued products now fail closed via `isMappedLivestockProduct` (`:125-130,222-229`) — v1's silent no-op is gone.
- Real settlement: cash/receivables + inventory credit + `livestock_sales` margin + `reputation.processor` (`registry-livestock-sales.ts:826-890`); nightly processing collection ([[lat.md/enterprise-economics#Chains and sale paths]]).
- 1460-tick clock and dual-basis scoring remain intact ([[lat.md/simulation#Phase clock]]).

## F-09 — Info — fixed-seed probe unreproducible here

- **Evidence:** one `--seed 1` probe was attempted via `node_modules/.bin/bun`. `bun --version` succeeded, but `bun run farmbench run --seed 1` and inline `createRun`/`invokeTool` imports failed repeatedly with `Input/output error` on the bun executable and `src/**`. No runtime result was observed.
- **Effect:** no runtime evidence is claimed; all findings stand on source-verified caller chains plus the committed artifact. This is an infrastructure fault, not a source defect.
- **Fix:** re-run the probe on a stable filesystem and compare the final hash to `docs/reference/scripted-year-baseline.json`; no source change is warranted.

## Resolved since v1

- **Silent animal no-op for unmapped products** (v1 F-03) is fixed: `isMappedLivestockProduct` (`registry-livestock-sales.ts:125-130`) rejects at `:222-229` with `INVALID_SALE`.
- **Hidden standstill feedback** (v1 F-05) is partly fixed: `process_livestock` returns `daysRemaining` (`animal-care.ts:899-903`) and `herdDecisionProjection` publishes `standstill.daysRemaining` (`observe-alerts.ts:1392-1395`); the enabling-tool advertisement remains open (F-05 above).
- **Stale profitability prose** (v1 F-07) was refreshed in `lat.md/validity-evidence.md:11` and `README.md:3` but has since drifted again from the regenerated JSON (F-07 above).

## Recommended fix order

1. **F-01** — add the piglet product row, animal permission and species mapping; without it the persona's edge cannot be expressed.
2. **F-03, F-05** — make observation quote livestock lots from the catalog with `sell_product` enabling tool and advertise the mint-then-sell chain.
3. **F-02, F-04** — give young-stock lots a real grade and make species mapping data-derived.
4. **F-06, F-07** — route success standing into the gate-relevant seam and publish a young-stock sale artifact; reconcile baseline prose.
5. **F-08, F-09** — preserve the verified beef-calf mechanics; rerun the seed-1 probe on stable storage once available.
