# The forage-seed-byproduct farmer — agentic readiness audit (v2)

This folder re-audits **one narrow sales lens** against the current tree: hay priced by tested RFV versus seed and byproducts with no revenue path. The persona plays a fixed-seed (`--seed 1`) 365-day season through the public dispatcher, cuts and bales hay, schedules a lab test, calls `sell_forage`, and probes for seed and byproduct sales. It checks whether RFV changes settled cash and whether any seed/byproduct revenue path exists. Grain drying, mycotoxin grading and livestock nutrition are out of scope except where a forage/byproduct sale changes them.

## Scope and method

- **Docs read first:** root `README.md` plus non-test `[[lat.md/marketing-channels]]`, `[[lat.md/crops#Crops and soil#Forage enterprise]]`, `[[lat.md/catalog-domains]]`, `[[lat.md/validity]]`, `[[lat.md/validity-evidence#Validity evidence#Baselines]]`, `[[lat.md/events-markets#Markets and prices]]`, `[[lat.md/tool-catalog]]`, `[[lat.md/tool-domains#Tool domains#Schema fallbacks]]`, `[[lat.md/agent-readiness]]`, `[[lat.md/simulation#Simulation core#Phase clock]]`. Excluded test/cache/plan/deferred docs.
- **Symbols traced to definitions and all callers** across `src/` and `tests/`: `sell_forage`, `FORAGE_STORAGE`, `advanceForageNight`, `baleForage`, `testForageLot`, `sellSpotLot`, `seedOrderDepositCents`, `sellLivestockProduct`, `priceByproductAgainstRation`, `BYPRODUCT_FEED_VALUE`, `BYPRODUCT_FEEDS`, `buildObservation`, `buildSalesObservationSlices`, `visibleProfitOpportunities`, `manage_forage`, `runSalesMechanicScenario`.
- **Runtime probe attempted, not reproducible:** one `--seed 1` dispatcher probe (tool registration, observation, `sell_forage` with a hostile price, `sell_product` on a byproduct id) was attempted via the absolute bun path; four retries failed with `error: EIO reading ".../src/farmbench/engine/facade.ts"` and one `Input/output error`. No probe result is claimed; conclusions rest on source-verified caller chains plus `docs/reference/scripted-year-baseline.json`. No live model provider was invoked.

## Verdict

**Partially ready.** The v1 RFV defect is fixed: tested RFV is now published onto the inventory lot and drives the real hay cash quote, while `FORAGE_STORAGE` spoilage and `sell_forage` settlement are live. **The single most important gap is that seed and byproducts still have no revenue path at all — no sell tool accepts them, and a published byproduct-pricing helper has no live caller — while the opportunity surface advertises selling "forage, seed or a marketable byproduct".**

## Document index

| Stage | Document | One-line status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Alerts/profit opportunities exist, but no RFV result or sale-argument view and the forage opportunity points at a non-selling tool. |
| 2. Storage | [stage-2-storage.md](stage-2-storage.md) | `FORAGE_STORAGE` is live in spoil/cure and bale; stored hay lots are real, debitable inventory. |
| 3. RFV test | [stage-3-rfv-test.md](stage-3-rfv-test.md) | Lab result now reaches the inventory lot and the cash quote; the book-value basis still differs from the sale basis. |
| 4. Forage sale | [stage-4-forage-sale.md](stage-4-forage-sale.md) | `sell_forage` is registered, settled and engine-priced; caller price cannot affect the quote. |
| 5. Seed path | [stage-5-seed-path.md](stage-5-seed-path.md) | Seed is buy-only; no tool sells seed and the opportunity mislabels `sell_forage` as a seed seller. |
| 6. Byproduct path | [stage-6-byproduct-path.md](stage-6-byproduct-path.md) | Byproduct pricing helpers have no production caller and `sell_product` rejects byproduct ids. |
| 7. Settlement ticket | [stage-7-settlement-ticket.md](stage-7-settlement-ticket.md) | Hay cash is real, but RFV-revalued book value and sale revenue diverge with no reconciliation fields. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | A committed hay cash-flow scenario exists but uses a flat fabricated lot; no RFV counterfactual or seed/byproduct measurement. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked F-01…F-07, resolved-since-v1 list, and fix order. |

## Cross-cutting facts

- `sell_forage` is registered (`src/farmbench/tools/registry/markets.ts:430-435`, order 51.9, phase `M/A/E`) and dispatched through the canonical registry/dispatcher; the markets domain supports `dry_run`. [[lat.md/tool-domains#Tool domains#Registry groups]]
- RFV chain: `manage_forage action=test` (`src/farmbench/tools/registry-work-order-forage.ts:68-78`) → `testForageLot` → nightly resolution in `advanceForageNight` (`src/farmbench/engine/forage.ts:357-388`) writes `testedRfv` and revalued `valueCents` onto the `hay` inventory lot → `sell_forage` reads `(lot as {testedRfv?:number}).testedRfv ?? 100` (`markets.ts:496`) → `pricePerKg = catalogPrice × clamp(rfv/100, 0.6, 1.2)` (`:497-500`) → `sellSpotLot` posts cash. [[lat.md/crops#Crops and soil#Forage enterprise]]
- Nightly forage resolution is live in `standard`: `advanceForageNight` (`forage.ts:299`) ← `src/farmbench/engine/labor-system.ts:555` inside `runNightDomainPasses`, so owner-only farms also cure/spoil/test.
- `FORAGE_STORAGE` publishes barn/field/bag/bunker spoilage bands (`forage.ts:62-67`) consumed by the nightly spoil pass (`:323`) and bale cost (`:427`); `assertForageState` validates the seam (`src/farmbench/engine/state/invariants-extra.ts:745,1077`).
- Seed is cost-only: `seedOrderDepositCents` (`src/farmbench/engine/input-market.ts:279-289`, `SEED_ORDER_DEPOSIT_PCT = 0.1`) is used only in the order result (`:870`); `sell_forage` restricts product to hay/silage (`markets.ts:439-445`) and `sellLivestockProduct` requires `product.category === 'livestock'` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:231-232`). [[lat.md/catalog-domains]]
- Byproduct helpers `priceByproductAgainstRation`, `BYPRODUCT_FEED_VALUE` and `BYPRODUCT_FEEDS` (`src/farmbench/engine/livestock-ration.ts:652-681`) have no caller in `src/`; only tests reference them.
- Observation: forage alerts are merged from `forageAlerts` (`observe-views.ts:73,1776`), but no sales slice carries lot RFV/quote/sale args; `forage` opportunity points at `manage_forage` and `sell_forage_byproduct` points at `sell_forage` (`src/farmbench/engine/profit-opportunities.ts:48-52,333-336`). [[lat.md/tool-catalog#Tool catalog#Markets and logistics]]
- Committed evidence: `docs/reference/scripted-year-baseline.json` `mechanicScenarios[forage_byproduct_sale]` records `sell_forage: OK`, `targetAccount: cash`, `targetValueFlowCents: 1800` from a flat fabricated hay lot (`scripted.ts:1207-1227`).
- Probe limitation: see F-07; four EIO-blocked retries mean no runtime envelope is reported.
