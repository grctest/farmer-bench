# Limit-order-price-provenance farmer — agentic readiness audit (v2)

This folder audits whether an agent playing **one narrow sales/valuation strategy** — park limit/stop orders, see them fill against the engine price path, and confirm the quoted base price traces to a catalog source — can run a 365-day season through FarmBench's public tool surface. The persona does no agronomy or livestock work: real fills with sourced prices are the whole edge. This is an original v2 re-derivation from current source, not a copy of the v1 audit in `agent-sales-readiness/limit-order-price-provenance-farmer/`.

## Scope and method

- Grounded in `README.md` and the non-test docs, especially [[lat.md/catalog-domains#Registers and realism data]], [[lat.md/validity]], [[lat.md/events-markets#Markets and prices]], [[lat.md/tool-catalog#Markets and logistics]], [[lat.md/tool-domains#Schema fallbacks]], [[lat.md/agent-readiness]], [[lat.md/simulation#Determinism]], [[lat.md/validity-evidence#Baselines]].
- Opened every section-4 symbol in source and traced all callers: `place_limit_order`, `BASE_PRICES_CENTS`, `DEFAULT_PRICE_PROFILES`, `PROVISIONAL_REGISTER`, `SOURCE_REGISTER`, `observe.ts#buildObservation`, `input-schema-fallbacks.*`, plus the nightly fill engine and sale-price rejection helpers.
- No live model provider was invoked. The fixed-seed (`--seed 1`) probe failed three times with injected `EIO reading ...` errors (then a shell-level `Input/output error`), so no runtime value is invented; evidence is source-verified plus `docs/reference/scripted-year-baseline.json`. Probe unreproducibility is F-08.

## Verdict

**Partially ready.** The headline suspect seams are partly fixed: limit orders **do** fill at Night against the engine close through a wired `settleLimitOrdersNight`, and caller limit prices cannot mint cash. The single most important remaining gap is **provenance**: base prices are still published code literals whose catalogue-sourced provenance is stored in market state but exposed by no tool, while `PROVISIONAL_REGISTER`/`SOURCE_REGISTER` validate calibration bands and never back a quoted base price. Stop-order fills are also still explicitly parked.

## Document index

| Stage | Document | One-line status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Parked orders and limit crossings are observed; price provenance is not. |
| 2. Order placement | [stage-2-order-placement.md](stage-2-order-placement.md) | `place_limit_order` returns `NOT_SIMULATED` at call time, records a dated notice; no stop-order tool. |
| 3. Fill engine | [stage-3-fill-engine.md](stage-3-fill-engine.md) | **Fixed:** wired night engine fills resting limits at the engine close and posts cash. |
| 4. Base prices | [stage-4-base-prices.md](stage-4-base-prices.md) | Code-literal fallbacks remain; catalogue provenance is projected into market state but not surfaced. |
| 5. Provenance registers | [stage-5-provenance-registers.md](stage-5-provenance-registers.md) | Registers are validation/report artifacts with no base-price row and no sale-time consumer. |
| 6. Caller-price rejection | [stage-6-caller-price-rejection.md](stage-6-caller-price-rejection.md) | `sell_spot` rejects caller prices; limit price is only a fill threshold. |
| 7. Settlement | [stage-7-settlement.md](stage-7-settlement.md) | Fills post cash, decrement the lot and update buyer standing via `sellSpotLot`. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | Mechanic artifact completes but records zero cash at placement and no profitable seed. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked F-01…F-08, resolved-since-v1 list and fix order. |

## Cross-cutting facts

- Fill engine: `settleLimitOrdersNight` (`src/farmbench/engine/market-system.ts:922-1013`) filters `scheduled` rows with `kind === 'limit_order'` (`:926`), fills when `quoteCents >= limitCents` (`:939-944`), executes via `sellSpotLot` (`:965-972`), records reputation (`:985`) and expires unfilled orders with a notice (`:986-1005`). It is called in the night tick at `:254`.
- Placement: `place_limit_order` (`src/farmbench/tools/registry/markets.ts:233-271`) stores a `NOT_SIMULATED` notice with `fillSimulated:false, cashEffectCents:0`; the tool tests assert this (`tests/unit/w4-inputs.test.ts:399-410`, `tests/unit/tools/wave-c-integrity.test.ts:84-90`). [[lat.md/tool-domains#Result codes]]
- Base prices: `BASE_PRICES_CENTS` (`src/farmbench/engine/markets.ts:167-173`) and `DEFAULT_PRICE_PROFILES` (`:180-241`) are code literals; `MARKET_BASE_PRICE_FALLBACK_PROVENANCE` (`:263-270`) tags them `sourceId: 'code-literal:...'`. Catalogue provenance is projected at `src/farmbench/engine/scenario.ts:376-400` into `createMarketState` (`:494`).
- Registers: `PROVISIONAL_REGISTER` (`src/farmbench/catalog/provisional.ts:53`) and `SOURCE_REGISTER` (`src/farmbench/catalog/source-register.ts:40`) are consumed by `scripts/calibration-report.ts:1063-1083` and `src/farmbench/validity/calibration.ts:1136,1545`, not by market quoting. [[lat.md/catalog-domains#Registers and realism data]]
- Anti-mint: `IGNORED_SALE_PRICE_ARGS` (`src/farmbench/engine/markets.ts:91-102`); `sell_spot` rejects with `INVALID_SALE / CALLER_PRICING_IGNORED` (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:132-143`).
- Observation: `parkedOrders` rows carry `enablingTool: 'place_limit_order'` and `engineQuoteCents`/`crossing` (`src/farmbench/engine/observe-views.ts:465-479`). [[lat.md/validity-evidence#Baselines]]
