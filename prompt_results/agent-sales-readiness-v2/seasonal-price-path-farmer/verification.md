# Verification

Re-verified on 2026-12-28 against the current `src/` and `lat.md/` tree, with fixed-seed runtime probes.

## Evidence classes

- `source-verified`: file/symbol presence, export status, and identifier occurrences across `src/farmbench`, plus the live-caller chain.
- `runtime-probed`: fixed-seed (`--seed 1`) engine or dispatcher probe whose observed JSON output is recorded in the stage documents and below.

## Source symbol anchors

| Anchor | File present | Exported | Occurrences in `src/farmbench` | Live caller |
|---|---|---|---|---|
| `src/farmbench/engine/markets.ts#seasonalMarketFactor` | yes | yes | 8 | `stepMarketPrices`, `futuresQuoteCents` |
| `src/farmbench/engine/markets.ts#stepMarketPrices` | yes | yes | 8 | `createMarketSystem` |
| `src/farmbench/engine/markets.ts#createMarketState` | yes | yes | 83 | `scenario.ts`, many readers |
| `src/farmbench/engine/markets.ts#marketPrice` | yes | yes | 78 | `sell_spot`, `futures`, observation |
| `src/farmbench/engine/markets.ts#BASE_PRICES_CENTS` | yes | yes | 3 | none (dead alias, F4) |
| `src/farmbench/engine/markets.ts#DEFAULT_PRICE_PROFILES` | yes | yes | 11 | `createMarketState`, `stepMarketPrices`, `marketPriceUnit` |
| `src/farmbench/engine/markets.ts#COMMON_DAILY_VOLATILITY` | yes | no (module-private) | 3 | `stepMarketPrices` |
| `src/farmbench/engine/markets.ts#CROP_DAILY_VOLATILITY` | yes | no (module-private) | 3 | `stepMarketPrices` |
| `src/farmbench/engine/market-system.ts#createMarketSystem` | yes | yes | 6 | `createStandardSystems` → `createSession` |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | 17 | `get_observation` |
| `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` | yes | yes | 32 | `sell_spot`, `spotQuoteForLot` |
| `src/farmbench/tools/registry/markets-tool-sell-spot.ts#sell_spot` | yes | no (tool name) | 57 | dispatcher registry |

## Source files cited

- `src/farmbench/engine/markets.ts` — present
- `src/farmbench/engine/market-system.ts` — present
- `src/farmbench/engine/market-sale-paths.ts` — present
- `src/farmbench/engine/observe.ts` — present
- `src/farmbench/engine/observe-views.ts` — present
- `src/farmbench/engine/scenario.ts` — present
- `src/farmbench/engine/systems.ts` — present
- `src/farmbench/engine/tick.ts` — present
- `src/farmbench/engine/facade.ts` — present
- `src/farmbench/runner/dispatcher.ts` — present
- `src/farmbench/catalog/markets.ts` — present
- `src/farmbench/catalog/source-register.ts` — present
- `src/farmbench/tools/registry/observe.ts` — present
- `src/farmbench/tools/registry/quotes.ts` — present
- `src/farmbench/tools/registry/markets-tool-sell-spot.ts` — present
- `src/farmbench/tools/input-schema-fallbacks.json` — present

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/events-markets.md#Markets and prices` | yes |
| `lat.md/marketing-channels.md` | yes |
| `lat.md/validity.md` | yes |
| `lat.md/catalog-domains.md` | yes |
| `lat.md/simulation.md#Tick ordering` | yes |
| `lat.md/finance.md#Ledger` | yes |

## Fixed-seed probes executed

All probes ran with seed `1`.

| Probe | Command | Key observed result |
|---|---|---|
| Market path | `bun prompt_results/.../probes/probe-market-path.ts` | deterministic true; idempotent same day; 365 path min 389 max 514 mean 454.19; deviation std 2.897%, lag1 0.8836; corn peak day 134 factor 1.03345, trough day 229 factor 0.90918 |
| Pulse sale | `bun prompt_results/.../probes/probe-pulse-sale.ts` | day 150 quote 450 → gross 45,000; day 225 quote 403 → 40,300; best quote day 117 = 514 → gross 46,000 (book-capped) |
| Spot sale + forged price | `bun prompt_results/.../probes/probe-spot-sale.ts` | forged `priceCents: 999999` → `INVALID_SALE` / `CALLER_PRICING_IGNORED`, cash unchanged; legit sale gross 46,000, friction 115, cash +45,885, standing 50→51; direct engine 999,999 settles 46,000 |
| Limit-order schema | `bun prompt_results/.../probes/probe-limit-order-schema.ts` | `priceCents` schema `{type:number, readOnly:true}`; schema-following call → `VALIDATION_ERROR` |
| Limit-order id | `bun prompt_results/.../probes/probe-limit-order-id.ts` | placed id `SCHED-0-1-0003`; no duplicate-id invariant failure |
| Orientation | ad-hoc dispatcher probe: `get_market_prices`, `get_market_offers`, `get_spot_quote`, `get_observation` | all published and `OK`; corn 460 from `catalog:corn#provenance.economics`; `lastClose: null` on day 1; quote has `enablingTool: "sell_spot"` |
| Live session wiring | ad-hoc: `createSession(createRun({seed:'1'}))` + 3 `end_phase` | day 1 closed, `lastClose {yearIndex:0, day:1}`, `closeHistoryLength: 1`, corn 460→462 |
| 365 nightly closes | ad-hoc: `createMarketSystem().run` for days 1..365 at evening | `closeHistoryLength: 365`, `lastClose day 365`, min 389 max 514, day150 450, day225 403 |
| Dispatcher timing | ad-hoc: seeded market at day 150/225/300/360 + synthetic 460c-book corn lot + `sell_spot` | day 150 450→45,000; day 225 403→40,300; day 300 quote 469/effective 460→46,000; day 360 quote 485/effective 460→46,000 |
| Full-year engine | ad-hoc: `createRun({seed:'1'})` 1,460 `endPhase` (grid stripped for compute) | day 225 sale at engine quote 401 → gross 40,100, cash +40,000; best evening quote 514 (day 118); unmanaged farm insolvent at day 328 |

## Summary

- Anchors checked: 12; missing: 0; zero-caller: 1 (`BASE_PRICES_CENTS`, documented as F4).
- lat.md references unresolved: 0.
- Evidence classes present: both `source-verified` and `runtime-probed`.

## Post-implementation verification (2026-12-31)

Commands run against the current tree after the implementation pass, with their results:

| Command | Result |
|---|---|
| `bun test tests/unit/agent-sales-readiness-v2-seasonal-price-path-farmer.test.ts` | **pass** — 9 tests, 72 assertions (calibration provenance, catalog units, book-value ceiling, limit-order schema, `get_market_prices` scoping/readOnly, `BASE_PRICES_CENTS` removal, aligned quote fields, harvest-window peaks) |
| `bun prompt_results/agent-sales-readiness-v2/seasonal-price-path-farmer/probes/probe-market-path.ts` | **pass** — deterministic true; idempotent true; `quoteUnitsAfterCreateMarketState` now `pumpkin: lb, dry_bean: lb, potato: cwt, sugar_beet: t, alfalfa: t, sunflower: lb, cut_flowers: bunch` (was all `bu` except sunflower/cut_flowers); seeded path unchanged (min 389, max 514, mean 454.19, deviation std 2.897%, lag1 0.8836) |
| `bun prompt_results/agent-sales-readiness-v2/seasonal-price-path-farmer/probes/probe-limit-order-schema.ts` | **pass** — `publishedPriceCentsSchema: { "type": "number" }` (no `readOnly`); bare `{}` call still `VALIDATION_ERROR` because identity/quantity are required |
| `bun prompt_results/agent-sales-readiness-v2/seasonal-price-path-farmer/probes/probe-limit-order-id.ts` | **pass** — placed `SCHED-0-1-0003` alongside `SCHED-2`, invariant pass |
| `bun prompt_results/agent-sales-readiness-v2/seasonal-price-path-farmer/probes/probe-spot-sale.ts` | forged `priceCents` still `INVALID_SALE` / `CALLER_PRICING_IGNORED`; engine-direct caller price ignored (`settledRevenueCents: 45100` on the current tree). The live `sell_spot` settlement now returns `DELIVERY_REQUIRED` (a parallel audit enabled physical delivery enforcement); this is not caused by this pass. |
| `bun test tests/unit/catalog/source-register.test.ts` | **pass** |
| `bun test tests/unit/engine/enh-price-authority.test.ts` | 13 pass / 2 fail — pre-existing in this tree, unrelated to this pass |
| `bun test tests/unit/engine/markets-finance.test.ts tests/unit/agent-sales-readiness-v2-spot-anti-mint.test.ts` | 19 pass / 5 fail — pre-existing in this tree, unrelated to this pass (stale corn target 500c vs catalog 460c; delivery-notice `enablingTool`/`code`; harvest-loop fixture) |
| `bunx biome check <9 touched files>` | no errors (3 warnings) |
| `bunx lat check` | 307 pre-existing repo-wide errors; none for `lat.md/events-markets.md` or `market-calibration.ts` |

Artifact comparability: five specialty crop harvest peak days changed (`canola`, `dry_bean`, `potato`, `pumpkin`, `sugar_beet`) and `PROVISIONAL_REGISTER`/`SOURCE_REGISTER` gained seven `market-*` rows, so `tests/golden/canary-hashes.ts` (`NOOP_GOLDEN_INITIAL_STATE_HASH`, `NOOP_GOLDEN_CANARY_HASHES`) is stale and was intentionally not regenerated. Catalog file contents are untouched, so `NOOP_GOLDEN_CATALOG_HASH` is unchanged.
