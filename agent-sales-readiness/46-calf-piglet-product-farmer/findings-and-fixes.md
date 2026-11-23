# Findings and fixes — calf-piglet-product farmer

Severity-ranked findings from a source-verified audit of the young-stock product sales loop. Every section-4 symbol was opened in source and its callers traced across `src/` and `tests/`; dispatcher routes, work-order/lot minting, settlement into cash/receivables/NAV/buyer standing and the simulation systems were checked. Unlike the brief's predicted EIO failure, fixed-seed `--seed 1` dispatcher probes **ran successfully** via `node_modules/.bin/bun` (`bun` is not on PATH), so findings rest on real observed results plus the committed `docs/reference/scripted-year-baseline.json`. No live model provider was used. Cross-references point to the stage documents in this folder.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **Critical** | No piglet product: no catalog row, no species mapping, no per-head young-pig product; `sell_product piglet` → `UNKNOWN_ID`. | 2, 3, 6, 8 |
| F-02 | High | Young-stock grade cannot vary the quote: `gradeMultiplier` is live into cash but every processed lot is hardcoded `grade:'A'`. | 4 |
| F-03 | Medium-High | Species mapping is hand-written and non-exhaustive; catalogued-but-unmapped products settle cash with zero animal mutation. | 3, 6 |
| F-04 | Medium | Observation exposes herds and generic opportunities but no young-stock product id, quote, lot view or `sell_product`/`process_livestock` enabling tool. | 1, 5 |
| F-05 | Medium | Sale has hidden prerequisites: a pre-minted inventory lot plus a 6-day arrival standstill and sale-health gates, none advertised. | 5, 6 |
| F-06 | Medium | Success-time buyer standing writes the cosmetic `reputation` seam; the gate-relevant `marketSalePaths` standing changes only on rejection. | 7 |
| F-07 | Medium | Reference year is profitable on all seeds but exercises no young-stock sale; validity-evidence and agent-readiness prose is stale. | 8 |
| F-08 | Info (works) | Beef-calf chain fully live: catalog lot → engine quote → cash/NAV/reputation, caller price rejected; verified by seed-1 probe. | 2, 4, 5, 6, 7 |
| F-09 | Info | Runtime probe limitation did not materialise: EIO was predicted but probes succeeded via `node_modules/.bin/bun`; outcomes recorded, none fabricated. | all |

---

## F-01 — Critical — no piglet product coverage

- **Evidence:** `src/farmbench/catalog/data/products/livestock.json:4-226` contains no `piglet` row (only `pork` at 75¢/lb at `:99-113` and `beef-calf` at 150,000¢/head at `:115-129`). `speciesForLivestockProduct` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:64-86`) has no piglet case (default `null` at `:83-85`), and `speciesIdsForLivestockProduct` returns `[]` (`:96-99`). `src/farmbench/catalog/data/animals/animals.json:95-101` lists only `pork`/`manure` for `swine`; piglets are young `swine` with creep-zone loss logic (`src/farmbench/engine/livestock-husbandry.ts:285-288`), not a distinct species or product. Seed-1 probe: `sell_product {product:'piglet',qty:1}` → `UNKNOWN_ID {productId:'piglet'}`; processing two 70-day pigs yielded a 44 lb / 3,300¢ `pork` lot whose sale was `RESIDUE_REJECTED`.
- **Effect:** half of the persona's edge is unrepresentable: there is no catalog id, price basis or head-based product for a piglet, so no piglet value can land in cash, receivables, NAV or buyer standing. The only substitute is a per-pound live-hog product worth ~1% of an equivalent head-count calf lot, subject to residue rejection.
- **Fix:** add a `piglet` livestock product row with a provisional per-head price and provenance to `livestock.json`, add `piglet` to the `swine` animal's `products` in `animals.json`, add `piglet → swine` to `speciesForLivestockProduct` and `speciesIdsForLivestockProduct` (`registry-livestock-sales.ts:64-101`), and extend `CULL_PRODUCT_BY_SPECIES`/`RAW_MEAT_COLLECT_PRODUCTS` so `process_livestock` can mint a per-head piglet lot. Add a catalog cross-reference assertion ([[lat.md/catalog-domains#Schema and validation]]) forbidding young-stock species with no saleable product. See [[lat.md/livestock#Herds]].

## F-02 — High — young-stock grade cannot vary the quote

- **Evidence:** `gradeMultiplier` (`src/farmbench/engine/market-sale-paths.ts:219-223`, table `:202-216`) IS live on settlement: `sellLivestockProduct` folds it into `lotQualityMultiplier`/`productQualityMultiplier` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:257-280`) and then `baseRevenueCents` (`:585-591`) and the cash ledger (`:724-777`); other live callers are `registry-livestock-bees-actions.ts:1334,1339` and `registry-apiary-harvest.ts:228,231,248`. But `process_livestock` mints every lot with literal `grade:'A'` (`src/farmbench/tools/registry/animal-care.ts:960`) and has no grade computation in its gates (`:859-904`). Seed-1 probe: calf lot `grade:'A'`, `productQualityMultiplier:1`, while `welfareMultiplier:1.05` produced the entire premium.
- **Effect:** the grade term reaches cash but is a constant for young stock; the agent cannot improve a calf/piglet quote through grading, and the documented "grade reaches settlement" claim is technically true but non-actionable for this lens.
- **Fix:** compute a state-derived grade in `process_livestock` from `avgWeightKg`, `healthPct` and age and write it instead of `'A'` (`animal-care.ts:960`); surface lot grade and `gradeMultiplier` in `sell_product` result and `buildObservation`; add a seeded counterfactual showing higher grade → higher `cashCents` ([[lat.md/validity#Exploits, metamorphic, and counterfactual]]). See [[lat.md/enterprise-economics#Chains and sale paths]].

## F-03 — Medium-High — species mapping non-exhaustive, silent animal no-op

- **Evidence:** `speciesForLivestockProduct` is a nine-case switch with `default: null` (`registry-livestock-sales.ts:64-86`). Catalogued livestock products absent from it include `manure` (`livestock.json:179-193`), `hatchery-chick` (`:37-50`) and `semen-straw` (`:51-65`). For such a product, `sellLivestockProduct` still computes `revenueCents` and posts cash (`:585-591,724-777`), but `productSpecies === null` forces `herdIndex = -1` / `headRemoved = 0` (`:686-694`). `market-channels.ts:254` uses the same mapping to classify a product as livestock for direct channels (`:255-270,366-383`), so an unmapped product is misclassified as a crop id.
- **Effect:** a future `piglet` catalog row added without a switch case would settle cash while removing no animal — exactly the silent no-op the prompt suspects, just one step later in the chain. No current product misroutes to `beef-calf`; the mapping has no such fallback.
- **Fix:** derive species from `animal.products` in the catalog rather than a hand-maintained switch; add an invariant that every saleable livestock product maps to at least one species or is explicitly tagged non-animal (`manure`); return a `VALIDATION_ERROR` naming the product when the mapping is null. See [[lat.md/catalog-domains#Products, markets, and finance]].

## F-04 — Medium — observation lacks young-stock sale affordances

- **Evidence:** `HerdObservation` (`src/farmbench/engine/observe.ts:268-297`) has `id`, `speciesId`, `head`, `daysSinceBirth`, `newbornHead` but no product id, catalog price or saleable-lot view; `buildObservation` publishes generic opportunities (`:1877,1972-1979`, cap 8 at `:45`). `profit-opportunities.ts:132-155` offers `herd` → `manage_livestock` and `livestock_processing` → `send_to_processing`, not `process_livestock`/`sell_product`. The `sell_product` fallback schema (`src/farmbench/tools/input-schema-fallbacks.json#tools.sell_product`) exposes `product`/`qty` keys, so the tool is callable only if the agent already knows the ids. [[lat.md/tool-domains#Schema fallbacks]]
- **Effect:** a tool-calling agent cannot discover the young-stock tech tree from observation; it must guess `beef-calf`/`pork` and cannot see that a lot must be minted first (probe: `INSUFFICIENT_INVENTORY {availableQuantity:0}` at day 1).
- **Fix:** add `saleableProductIds`, `catalogPriceCents`, `catalogPriceUnit`, `saleableUnits`, minted-lot details and standstill-days to `HerdObservation`/`buildObservation`; add a `livestock_product_sale` opportunity with `enablingTool:'sell_product'` and correct the `livestock_processing` opportunity to `process_livestock`.

## F-05 — Medium — hidden process-before-sale and standstill prerequisites

- **Evidence:** `sellLivestockProduct` filters `state.inventory` by `productId` and `base_price.unit` (`registry-livestock-sales.ts:243-249,646-666`), so a live calf is never directly saleable; the lot comes from `process_livestock` (`src/farmbench/tools/registry/animal-care.ts:794-801,905-976`). That tool gates on `arrivalStandstill`, `saleGateForHerd`, quarantine and withdrawal (`:859-904`). Seed-1 probe: buying calves then immediately processing returned `STANDSTILL_BLOCK {daysRemaining:6}`; success came only after eight days of `manage_livestock feed/water` + `advance_one_day`, after which `process_livestock` → OK and `sell_product` → OK.
- **Effect:** an agent that calls `sell_product` on a fresh calf cohort gets `INSUFFICIENT_INVENTORY` or `STANDSTILL_BLOCK` with no enabling tool or timing hint, burning rounds and cash on feed while it guesses.
- **Fix:** advertise the chain in observation (F-04), include `daysRemaining` from `arrivalStandstill` in herd observation and the rejection data, and add a markets `dry_run` preview of the quote and prerequisites ([[lat.md/tool-domains#Dry run]]).

## F-06 — Medium — success buyer standing is cosmetic

- **Evidence:** success calls `recordSaleReputation(state,'processor',revenueCents)` (`registry-livestock-sales.ts:758-777`; `src/farmbench/engine/reputation.ts:154-161`), writing `state.reputation.counterparties.processor`. That seam is read only by `buildObservation` (`observe.ts:1896-1898`) and stewardship (`src/farmbench/runner/stewardship.ts:31`). The gate-relevant seam `extendedSystems.marketSalePaths.counterpartyStanding` is used by direct channels and contract settlement (`market-channels.ts:365,466,528,605`; `marketing-contracts.ts:596-611,873-888`) and is written by `sellLivestockProduct` **only** on residue rejection (`:308-373`). Probe: success `processor.score 50→52`; rejection `livestock_buyer 70→60`.
- **Effect:** a season of successful calf sales cannot improve future sale terms or capacity; the only standing change that affects gates is a penalty, so the persona's "buyer standing" success criterion is not functionally earned.
- **Fix:** mirror successful sales into `marketSalePaths.counterpartyStanding` for the product buyer and read it in the channel gates; add a `BUYER_STANDING_DROP` alert with a remediation tool ([[lat.md/marketing-channels#Direct channels]]).

## F-07 — Medium — reference artifact omits young-stock sales; docs stale

- **Evidence:** `docs/reference/scripted-year-baseline.json:14-45` shows all three seeds profitable (+240,167¢ / +1,400,425¢ / +1,761,889¢), but `src/farmbench/runner/scripted.ts:618-630` sells only crop lots and eggs (`sell_product {product:'eggs'}`); no `beef-calf`/`pork`/`piglet` invocation exists in that driver. `lat.md/validity-evidence.md:11` says "profitable on one of the three seeds" and "unprofitable on all three seeds"; `lat.md/agent-readiness.md:27` says "loses ~$50k on every seed" — all contradict the committed JSON. [[lat.md/validity-evidence#Baselines]]
- **Effect:** the published year cannot evidence this persona's edge, and stale prose can mislead calibration and fix-priority decisions.
- **Fix:** add a `youngstock_product_sale` lifecycle driver publishing its cash/NAV/standing band to `docs/reference/`; reconcile the stale prose with the committed JSON; add a young-stock counterfactual to the validity evidence bundle ([[lat.md/validity-evidence#Automated evidence assembly]]).

## F-08 — Info (verified working, no fix required)

- `beef-calf` product row, per-head catalog price and animal→product permission exist and are wired: `livestock.json:115-129`, `animals.json:41-47`, `animal-care.ts:826-847,905-976`. Seed-1 probe: `process_livestock` → OK, 2-head lot worth 300,000¢, `grade:'A'`.
- `sell_product` dispatcher route is live and phase-safe (`markets.ts:1030-1039`), engine quote authoritative and caller price rejected (`registry-livestock-sales.ts:103-113,159-171,585-591`); probe: `priceCents` → `INVALID_SALE`, catalog 150,000¢ × welfare 1.05 = 157,500¢.
- Real settlement: spot cash `+157,106¢` net, inventory book value removed, `livestock_sales` margin posted, processor receivables collected by `settleDueProcessing` (`registry-livestock-sales.ts:724-777`; `market-system.ts:641-680`); reputation `50→52`.
- `gradeMultiplier` is not dead code: live settlement caller plus two apiary callers (Stage 4). `speciesForLivestockProduct` correctly maps `beef-calf → beef_cow_calf` and `pork → swine` (Stage 3). Four-phase/365-day clock and dual-basis scoring remain intact ([[lat.md/simulation#Phase clock]]).

## F-09 — Info — runtime probe limitation did not materialise

- **Evidence:** the brief predicted `EIO reading .../src/farmbench/core/rng.ts` and 9p `Input/output error`. In this environment `bun` is not on PATH but `node_modules/.bin/bun` and `/workspace/.tools/bun` exist; a fixed-seed probe via `node_modules/.bin/bun -e 'import {createRun} from "./src/farmbench/engine/facade.ts"; import {createSession,invokeTool} from "./src/farmbench/runner/dispatcher.ts"; …'` completed and returned real result objects. All probe outcomes in this folder (UNKNOWN_ID, INVALID_SALE, INSUFFICIENT_INVENTORY, STANDSTILL_BLOCK, process OK, sell OK, cash/reputation deltas, RESIDUE_REJECTED) were observed, not fabricated.
- **Effect:** no audit coverage is lost to runtime unavailability; conversely, the EIO caveat in the brief should not be copied into downstream reports as if it happened here.
- **Fix:** none required. Optionally pin `node_modules/.bin/bun` in the audit harness PATH so the probe command is reproducible without a PATH lookup.

## Recommended fix order

1. **F-01** — add the piglet product row, animal permission and species mapping; without it the persona's piglet half cannot be expressed at all.
2. **F-02, F-03** — give young-stock lots a real grade and make species mapping data-derived so price/grade/mutation cannot silently no-op.
3. **F-04, F-05** — expose product ids, quotes, lots, enabling tools and standstill/timing in observation so the agent can plan and execute the two-step sale.
4. **F-06** — route successful-sale reputation into the gate-relevant standing seam and alert on standing drops.
5. **F-07** — publish a young-stock sale driver/baseline and reconcile stale documentation; verify with seed-1 counterfactuals that both species settle cash once F-01–F-03 land.
6. **F-08, F-09** — no fix required; preserve the working beef-calf settlement path and the reproducible probe harness as regression guards.
