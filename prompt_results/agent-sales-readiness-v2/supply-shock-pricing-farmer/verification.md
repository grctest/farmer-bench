# Verification

Re-verified on 2026-12-28 against the current `src/`, `lat.md/` and live
fixed-seed dispatcher probes under `probes/`.

## Prompt anchors and live callers

| Anchor | File present | Symbol present | Live caller chain | Evidence |
|---|---|---|---|---|
| `src/farmbench/engine/supply-shocks.ts#rollSupplyShocks` | yes | yes | `advanceSupplyShocks` ← `createSupplyShockSystem` ← `systems.ts#createStandardSystems` ← `dispatcher.ts#createSession` | source-verified + runtime-probed (seed 10, 13) |
| `src/farmbench/engine/supply-shocks.ts#createSupplyShockRecord` | yes | yes | `advanceSupplyShocks` ← live system above | source-verified + runtime-probed (seed 10) |
| `src/farmbench/engine/supply-shocks.ts#supplyShockPriceMultiplier` | yes | yes | `input-market.ts#placeInputOrder`, `market-input-quote.ts#inputMarketQuote`, `machinery.ts#dieselQuoteCentsPerL`, `market-rhythm.ts#supplyShockReadContext` | source-verified + runtime-probed (1.5× / 1.8×) |
| `src/farmbench/engine/supply-shocks.ts#rationedSupplyQuantity` | yes | yes | `placeInputOrder`, `inputMarketQuote`, `advanceSupplyShocks` revalidation | source-verified + runtime-probed (fuel partial fill; fertilizer no-op) |
| `src/farmbench/catalog/data/supply-shocks/shocks.json` | yes | n/a | `loadCatalogBundle` → `catalogSystemOptions` → `createSupplyShockSystem` | source-verified + loaded in probe |
| `src/farmbench/engine/input-market.ts#SUPPLIER_PRICE_SHOCK_PROBABILITY` | yes | yes | `placeInputOrder`, `market-input-quote.ts#inputMarketQuote` | source-verified + runtime-probed (seed 13) |
| `src/farmbench/engine/input-market.ts#SUPPLIER_PRICE_SHOCK_PCT` | yes | yes | same | source-verified + runtime-probed (120→150) |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | `tools/registry/observe.ts`, dispatcher | source-verified + runtime-probed (shock notice, sales slice) |
| `src/farmbench/tools/input-schema-fallbacks.ts/.json` | yes | yes | `registry.ts`, `dispatcher.ts#assertSourceDerivedArgs` | source-verified + runtime-probed (`ignoredArgs: ["priceCents"]`) |

## Source files cited

- `src/farmbench/engine/supply-shocks.ts`
- `src/farmbench/engine/input-market.ts`
- `src/farmbench/engine/market-rhythm.ts`
- `src/farmbench/engine/machinery.ts`
- `src/farmbench/engine/observe.ts`, `observe-views.ts`, `observe-views-slices.ts`
- `src/farmbench/engine/markets.ts`, `market-system.ts`, `market-sale-paths.ts`
- `src/farmbench/engine/state/types.ts`, `state/invariants-advanced-systems.ts`
- `src/farmbench/engine/systems.ts`, `tick.ts`, `run-config.ts`, `facade.ts`
- `src/farmbench/tools/registry/advanced-systems.ts`, `markets.ts`, `inputs.ts`,
  `market-input-quote.ts`, `market-input-read.ts`, `markets-tool-sell-spot.ts`
- `src/farmbench/tools/input-schema-fallbacks.ts`, `.json`
- `src/farmbench/catalog/data/supply-shocks/shocks.json`, `products/manifest.json`
- `src/farmbench/runner/dispatcher.ts`, `difficulty.ts`

## lat.md / README references

| Reference | Resolved |
|---|---|
| `README.md` | yes |
| `lat.md/events-markets.md#Markets and prices` | yes |
| `lat.md/events-markets.md#Supply shocks and competitors` | yes |
| `lat.md/catalog-domains.md#Products, markets, and finance` | yes |
| `lat.md/enterprise-economics.md#Chains and sale paths` | yes |
| `lat.md/marketing-channels.md#Input market quote derivation` | yes |
| `lat.md/simulation.md#Tick ordering` | yes |
| `lat.md/tools.md#Observations` | yes |
| `lat.md/runner-scripts.md#Difficulty, conduct, and stewardship` | yes |

## Runtime probes

All scripts and captured outputs live in `probes/`.

| Probe | Seed | Key result |
|---|---|---|
| `probe-supply-shock-roll.ts` | 1–60 | Seed 1 no shocks years 0–2; seed 10 fuel, seed 13 fertilizer; durations 28 / 71 days |
| `probe-supply-shock-seed1.ts` | 1 | Day-2 dispatcher check: `active: []`, diesel 120 c/L, multiplier 1, ration 100 |
| `probe-supply-shock-difficulty.ts` | n/a | Hard/stress config derives 1.5 / 2.5 via `shockFrequencyMultiplierFor`, but supply-shock code reads stored value → 1 |
| `probe-supply-shock-orientation.seed10.ts` | 10 | Day 2 fuel shock visible; diesel 120→180, 60% ration; `SUPPLY_SHOCK_STARTED` notice with `enablingTool: get_input_market` |
| `probe-supply-shock-full-year.seed10.ts` | 10 | Day-2 shock, forged order ignored, 24,408 L filled, real corn sale at 461; year loop stopped at day 30 (interrupted harness, no year-end) |
| `probe-supply-shock-fertilizer.seed13.ts` | 13 | Fertilizer 1.8× and substitute-rationing defect (`substituteUsed: true`, no 75% shortfall); supplier diesel 120→150 |
| `probe-supply-shock-sale.seed10.ts` | 10 | Forged sale rejected (`CALLER_PRICING_IGNORED`), real corn sale 461/bu +45,985 cash while fuel shock active |
| `probe-supply-shock-full-year-365.seed10.ts` | 10 | 45,000 L shock order (24,300 filled), 100 L forged order ignored, year walk hits `BANKRUPT` day 157 (`persistent_negative_cash`) |
| `probe-supply-shock-season.seed10.ts` | 10 | Clean season: day-2 100 L order fills 54 @ 180 (9,720c), day-30 expiry reset, day-90 snapshot, `BANKRUPT` day 156 (`insolvent`) |
| `probe-supply-shock-idle-burn.seed10.ts` | 10 | Engine-level idle burn: cash `-2,500`, debt `1,185,485`, NAV `714,280` at day 150 |
| `probe-supply-shock-scripted-year.seed10.ts` | 10 | Scripted farm-year driver: `completedYears: 0`, day 171, NAV `-1,602,536`, expired fuel shock |

## Evidence classes used

- `doc-verified` — root README and non-test `lat.md` docs.
- `source-verified` — symbol, live caller chain and exported status checked in
  current `src/`.
- `derived` — exact `rollSupplyShocks` / `createSupplyShockRecord` draws via
  `probe-supply-shock-roll.ts`.
- `runtime-probed` — fixed-seed dispatcher probes on seeds 10 and 13; seed 1
  coverage checked as no-shock.

## Summary

- Prompt anchors checked: 9 (7 prompt symbols + catalog + fallback schema); 0 missing.
- Zero-caller published helpers in the supply-shock slice: 0 (all helpers are
  called by `advanceSupplyShocks`, the read/order quote paths, or the live
  shock tool).
- Material findings: F1 (High), F2/F3 (Medium), F4–F7 (Low); see
  [findings-and-fixes.md](findings-and-fixes.md).
- Full-year runtime: seed 10, 365-day completion **not reached** — the clean
  season probe goes `BANKRUPT` (`insolvent`) at day 156; the large-order probe
  at day 157; the scripted farm-year driver (`runScriptedFarmYear('10')`)
  stops at day 171 with `completedYears: 0`, `navCents: -1,602,536`. Shock
  settlement itself was verified on days 2–30 (cash, inventory, NAV, expiry).
- Seed 13 runtime: fertilizer 1.8× quote, raise-only ration defect, diesel
  supplier price shock 120→150.

## Post-implementation verification (2027-01-01)

All commands below were run in `/workspace/farmer-bench` against the current
tree after the implementation changes.

| Command | Result |
|---|---|
| `bun test tests/unit/agent-sales-readiness-v2-supply-shock-pricing-farmer.test.ts` | **PASS** — 9 tests, 27 expect calls (F1–F7 regressions). |
| `bun test tests/unit/engine/ecosystem-markets-supply-shocks.test.ts -t "shock duration"` | **PASS** — 1 test, 16 expect calls; shortfall substitute formula pinned (`60% / 25%` → `70`). |
| `bun run prompt_results/agent-sales-readiness-v2/supply-shock-pricing-farmer/probes/probe-supply-shock-fixes.ts` | **PASS** — F1 `availableQuantity: 8750, shortfallQuantity: 1250, substituteUsed: true`; F2 stress starts / standard does not; F3 scenario diesel `unitPriceCents: 180, priceMultiplier: 1.5, rationingPct: 60`, active `shock-fuel-rationing`; F4 inline `activeSupplyShocks` with `salePriceEffect: "none"` / `enablingTool: "get_input_market"`; F6 `coop_standard` `priceShockApplied: true, unitPriceCents: 69`. |
| `bun run prompt_results/agent-sales-readiness-v2/supply-shock-pricing-farmer/probes/probe-supply-shock-fertilizer.seed13.ts` | **PASS** — `fertilizer-n` quote `available: 875000, rationingPct: 75`; 10,000 lb order `PARTIAL_FILL` → `fulfilledQuantity: 8750, substituteUsed: true, costCents: 779625`, cash delta `-779625`. |
| `bun run prompt_results/agent-sales-readiness-v2/supply-shock-pricing-farmer/probes/probe-supply-shock-roll.ts` | **PASS** — seed 1 year 0 rolls only `shock-seed-shortage` (no fuel/fertilizer in years 0–2); seed 10 year 0 fuel; seed 13 year 0 fertilizer. |
| `bunx biome check src/farmbench/engine/observe.ts src/farmbench/engine/observe-views.ts src/farmbench/engine/supply-shocks.ts src/farmbench/engine/run-config.ts src/farmbench/engine/facade.ts tests/unit/agent-sales-readiness-v2-supply-shock-pricing-farmer.test.ts` | **PASS** — 0 errors, 7 pre-existing warnings (`noShadow` / unused imports in untouched regions). |
| `lat check` | **FAIL (pre-existing repo state)** — 308 diagnostics; no diagnostics reference `lat.md/tools.md` or `lat.md/events-markets.md`, and all new `[[...]]` links resolve. |

Concurrent-tree note: a wider run of
`tests/unit/engine/supply-shock-lifecycle-expiry.test.ts` showed two unrelated
failures (`postWorkOrderCosts` expects `order.fieldId`, and ecosystem credit
settlement cash) from other in-progress workspace edits; the supply-shock tests
in that file (`rolls shocks once per year`, `advances shocks from the markets
tick`, `revalidates pending purchases and delays bridge-exposed contracts`,
`new input orders pay active shock prices and are rationed`) still pass.

New probe output captured at
`probes/probe-supply-shock-fixes.out`; earlier audit probe outputs were not
rewritten.
