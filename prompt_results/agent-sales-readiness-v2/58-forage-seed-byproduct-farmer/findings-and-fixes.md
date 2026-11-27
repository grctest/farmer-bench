# Findings and fixes — forage-seed-byproduct farmer (v2)

Severity-ranked findings from an original source-verified audit of the narrow hay-RFV / seed / byproduct sales loop against the **current** tree. Every section-4 symbol and every helper named by the docs was opened and its callers traced across `src/` and `tests/`; tool registration, dispatcher routes, work-order/night wiring, RFV propagation, settlement and committed artifacts were checked. One fixed-seed dispatcher probe was attempted and failed with EIO on four retries (F-07), so no runtime envelope is claimed; no live model provider was used.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | Medium | RFV now reaches cash, but the sale uses the flat catalog basis while book value uses the quality/salvage-discounted basis; no reconciliation fields. | 3, 4, 7 |
| F-02 | **High** | Seed is buy-only with no sale tool, and the opportunity advertises `sell_forage` as a seed seller. | 5, 8 |
| F-03 | **High** | Byproduct sale is dead code: pricing helpers have no production caller, no byproduct lot source, and `sell_product` rejects byproduct ids. | 6, 8 |
| F-04 | Medium | Orientation mis-advertises its enabling tool and surfaces no RFV result or pre-sale quote. | 1, 4 |
| F-05 | Medium-High | Committed hay cash-flow scenario uses a flat fabricated lot; no RFV counterfactual, season driver, or seed/byproduct measurement. | 8 |
| F-06 | Info (works) | `FORAGE_STORAGE` spoil, RFV publication onto inventory, live `sell_forage` cash settlement and caller-price rejection all verified working. | 2, 3, 4, 7 |
| F-07 | Info (limitation) | Fixed-seed probe unreproducible: EIO on `facade.ts`/`dispatcher.ts` reads across four retries. | all |

---

## F-01 — Medium — book value and cash quote use different RFV bases

- **Evidence:** `baleForage` sets `valueCentsPerKg = max(6, round(18 × qualityFactor × moistureFactor × salvageFactor))` (`src/farmbench/engine/forage.ts:428-437`); the nightly lab step revalues book `valueCents` from that figure times the RFV factor (`forage.ts:371-385`). `sell_forage` instead reads the flat catalog `base_price` (18¢/kg) and computes `pricePerKg = round(catalogPrice × clamp(rfv/100, 0.6, 1.2))` (`src/farmbench/tools/registry/markets.ts:490-500`), then passes that to `sellSpotLot` (`:501-511`). A salvage/rain-damaged lot keeps a half book value but can sell near full catalog × RFV. [[lat.md/crops#Crops and soil#Forage enterprise]]
- **Effect:** the book reduction and cash credit for one hay sale disagree, and the sale result (`markets.ts:512-522`) carries no `testedRfv`, `rfvFactor`, `bookValueCents` or `cashRevenueCents` with which the agent could reconcile them. [[lat.md/finance#Ledger]]
- **Fix:** use one authoritative per-kg basis for book and cash (or apply the quality/moisture/salvage factors to the sale quote), emit reconciliation fields in the result, and assert `cashRevenueCents − bookValueDeltaCents` in a seeded test.

## F-02 — High — seed has no revenue path and is mis-advertised as sellable

- **Evidence:** `seedOrderDepositCents` (`src/farmbench/engine/input-market.ts:279-289`, `SEED_ORDER_DEPOSIT_PCT = 0.1`) is used only in the order result (`:870`), i.e. a non-refundable cost. No `sell_seed` tool exists; `sell_forage` restricts product to hay/silage (`markets.ts:439-445`), `sellLivestockProduct` requires `category === 'livestock'` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:231-232`), and crop-sale redirects exclude seed. The `sell_forage_byproduct` opportunity is labelled "Sell forage, seed or a marketable byproduct" with `tool: 'sell_forage'` (`src/farmbench/engine/profit-opportunities.ts:333-336`) and is applicable when a lot has `seedLotId`/`SEED-` id (`:483-495`). [[lat.md/catalog-domains]]
- **Effect:** seed capital is permanently sunk and the agent is actively steered to a tool that rejects it; a forage-and-seed persona cannot recover seed value and wastes rounds probing nonexistent paths.
- **Fix:** either add a `sell_seed` tool with engine-derived pricing and caller-price rejection, or document seed as buy-only and return `NOT_SELLABLE` with a redirect; rename/narrow the opportunity and its applicability predicate; add a negative test that seed ids produce no cash.

## F-03 — High — byproduct sale is dead code

- **Evidence:** `priceByproductAgainstRation`, `BYPRODUCT_FEED_VALUE` and `BYPRODUCT_FEEDS` (`src/farmbench/engine/livestock-ration.ts:652-681`) are referenced only by their own definitions and `tests/unit/engine/livestock-nutrition-water.test.ts:168-182,666`; no production caller exists in `src/`. `sellLivestockProduct` requires `product.category === 'livestock'` (`registry-livestock-sales.ts:231-232`), so `whey`/`brewers-grain`/`straw` return `UNKNOWN_ID`; no engine path mints a sellable byproduct lot. [[lat.md/livestock-systems]]
- **Effect:** published byproduct feed value never reaches cash or NAV, and the "published helper with no live caller is a defect" rule is violated. [[lat.md/tool-domains#Tool domains#Result codes]]
- **Fix:** wire the helper into a real byproduct sale branch/tool with engine pricing, add sellable byproduct catalog entries and a producer lot path, and assert a cash/ledger posting in a seeded test; or retire the dead helpers and return `NOT_SELLABLE` explicitly.

## F-04 — Medium — orientation mis-advertises the enabling tool and hides RFV

- **Evidence:** the `forage` opportunity points at `manage_forage` (`src/farmbench/engine/profit-opportunities.ts:48-52`), whose actions are only `schedule`/`test`/`budget`/`status` (`src/farmbench/tools/registry-work-order-forage.ts:42-103`); `sell_forage_byproduct` points at `sell_forage` but claims seed/byproduct sales (`profit-opportunities.ts:333-336`). `buildSalesObservationSlices` has no forage/RFV slice (`observe-views.ts:310-830`); only `forageAlerts` are merged (`:73,1776`). [[lat.md/tool-catalog#Tool catalog#Markets and logistics]]
- **Effect:** an agent following the advertised lever reaches a tool that cannot sell, and cannot see a tested lot's RFV, quote or exact sale arguments before committing. [[lat.md/tool-domains#Tool domains#Schema fallbacks]]
- **Fix:** point a forage-sale opportunity at `sell_forage` when baled lots exist, add a `forage` observation slice with lot id/testedRfv/quote/args, and add required-argument alternatives for `sell_forage`.

## F-05 — Medium-High — committed evidence does not exercise RFV or the missing paths

- **Evidence:** `forage_byproduct_sale.setup` injects a fabricated `L-P7-HAY` lot with `valueCents: 10_000` and no `testedRfv` (`src/farmbench/runner/scripted.ts:1207-1219`), then calls `sell_forage` with `quantityKg: 100` (`:1221-1226`). The baseline artifact records only `targetValueFlowCents: 1800` and `sell_forage: OK` (`docs/reference/scripted-year-baseline.json`). No 365-day forage driver, RFV-vs-flat counterfactual, seed/byproduct attempt, or book/cash reconciliation is recorded. `README.md:3` and `[[lat.md/validity-evidence#Validity evidence#Baselines]]` quote seed profits that disagree with the artifact (−470,673/+883,993/+1,511,275).
- **Effect:** the published evidence cannot falsify the persona's core hypothesis (that tested RFV raises realized cash), and says nothing about seed/byproduct value; the profitable year is grain-driven. [[lat.md/validity-evidence#Validity evidence#Baselines]]
- **Fix:** add a `forage_rfv` lifecycle driver (mow/rake/bale → `manage_forage action=test` → night resolution → `sell_forage`) with a seed-1 tested-vs-flat counterfactual, record `testedRfv`/`pricePerKg`/`bookValueCents`/`cashRevenueCents`, and regenerate the prose from the artifact.

## F-06 — Info (verified working) — RFV publication, storage spoil and `sell_forage` cash settlement

- **Evidence:** `FORAGE_STORAGE` (`forage.ts:62-67`) is consumed by the nightly cure/spoil pass (`:299,323`) and bale cost (`:427`), with `advanceForageNight` wired via `src/farmbench/engine/labor-system.ts:555`. The lab step writes `testedRfv` and revalued `valueCents` onto the inventory lot (`forage.ts:365-388`), and `sell_forage` reads that field to scale its quote (`markets.ts:496-500`) before `sellSpotLot` posts cash (`:501-511`). The tool is registered (`markets.ts:430-435`, phase M/A/E) and ignores all caller price keys (`:490-506`). [[lat.md/crops#Crops and soil#Forage enterprise]]
- **Effect:** stored hay is real debitable inventory, a paid RFV test changes realized cash, caller prices cannot mint cash, and the committed artifact shows 1,800 cents of real cash. The v1 "RFV never reaches cash" defect is disproven in current source.
- **Fix:** none required; preserve these mechanics while fixing F-01 and pin their exact numbers in the new RFV counterfactual.

## F-07 — Info (limitation) — fixed-seed probe unreproducible under EIO

- **Evidence:** one probe was attempted with `FARMBENCH_DATA_DIR=/tmp/opencode/fb-v2-probe ./node_modules/.bin/bun run /tmp/opencode/v2-sales-probe.ts` (tool-registration, observation, `sell_forage` with a hostile `priceCentsPerKg`, `sell_product` on `whey`). Four retries returned `error: EIO reading ".../src/farmbench/engine/facade.ts"` three times and `./node_modules/.bin/bun: Input/output error` once; `bun` is not on `PATH`. No dispatcher call completed.
- **Effect:** all conclusions are source-verified plus artifact-backed, not probe-backed; filesystem flakiness means a fresh rerun may differ. [[lat.md/validity-evidence#Validity evidence#Baselines]]
- **Fix:** none in product code; pin the absolute-bun command and retry policy in audit tooling and re-run when the mount is stable.

## Resolved since v1

- **v1 F-01 (tested RFV never reached the priced inventory lot):** fixed — the nightly lab step writes `testedRfv` onto the `hay` inventory lot (`src/farmbench/engine/forage.ts:376-385`) and `sell_forage` reads it (`src/farmbench/tools/registry/markets.ts:496-500`).
- **v1 F-02 (RFV reached NAV book value but not sale cash):** fixed — cash is now scaled by the same RFV factor (`markets.ts:497-506`); the narrower book-vs-cash basis mismatch is F-01.
- **v1 F-03 (seed buy-only):** still open — see F-02 (`input-market.ts:279-289,870`; no sell tool).
- **v1 F-04 (byproduct sale dead code):** still open — see F-03 (`livestock-ration.ts:652-681`; `registry-livestock-sales.ts:231-232`).
- **v1 F-05 (forage opportunity mis-advertises enabling tool):** still open — see F-04 (`profit-opportunities.ts:48-52,333-336`).
- **v1 F-06 (no driver exercising the value flow):** partly fixed — a `forage_byproduct_sale` scenario with committed cash flow exists (`scripted.ts:1207-1227`; `docs/reference/scripted-year-baseline.json`); the RFV/season gaps are F-05.
- **v1 F-07 (verified-working storage, work-order settlement, `sell_forage`, cash posting, caller-price rejection):** confirmed still working — see F-06 (`forage.ts:62-67,299,365-388`; `markets.ts:430-511`).
- **v1 F-08 (book value and cash revenue diverge at sale):** still open in narrower form — see F-01 (`forage.ts:371-385` vs `markets.ts:490-506`).
- **v1 F-09 (intermittent probe environment):** still open — see F-07 (EIO on four retries).

## Recommended fix order

1. **F-02, F-03** — decide and implement real seed/byproduct revenue paths (or explicitly document buy-only/no-op with `NOT_SELLABLE` and retire the dead byproduct helpers); without this the persona's second half cannot exist.
2. **F-01** — unify the book and cash RFV basis and emit reconciliation fields so the tested premium is auditable at sale.
3. **F-05** — add the seeded `forage_rfv` lifecycle driver and a tested-vs-flat counterfactual; extend the artifact with RFV, book/cash and any seed/byproduct deltas; reconcile prose.
4. **F-04** — point opportunities at the selling tool and publish lot RFV/quote/sale args in observation with required schema keys.
5. **F-07** — re-run the fixed-seed probe when the mount is stable and record the exact envelope.
