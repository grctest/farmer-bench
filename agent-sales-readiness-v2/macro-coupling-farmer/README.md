# Macro-coupling farmer — agentic readiness audit (v2)

**Verdict: Partially ready.** Commodity→input beta pass-through is live and now observable before purchase through a registered `get_input_market` read tool, and the adjusted cost settles into cash/prepaid expenses/inventory. **The single most important gap is that the energy leg of `MACRO_COUPLING_BETAS` is still hard-coded to zero at all three production call sites**, so an energy rally never moves diesel, chemical, fertilizer or feed quotes and half the published beta table is inert.

**Lens:** beta pass-through from commodity prices into input quotes with a hard-coded zero energy leg; one 365-day, fixed-seed, public-tool-surface season. No live model provider was invoked. This is an original re-derivation from current source, not a copy of the v1 audit.

## Scope and method

- Grounded in root `README.md` and the non-test topic docs [[lat.md/enterprise-economics]], [[lat.md/catalog-domains]], [[lat.md/validity]], [[lat.md/validity-evidence]], [[lat.md/events-markets#Markets and prices]], [[lat.md/tool-catalog]], [[lat.md/tool-domains]], [[lat.md/agent-readiness]], [[lat.md/simulation]].
- Opened every section-4 symbol in current `src/`: `MACRO_COUPLING_BETAS`, `commodityReferenceMovePct`, `macroAdjustedUnitPriceCents`, `FSA_CALIBRATED_REFERENCE_CENTS`, `marketPrice`, `buildObservation`, input-schema fallbacks; traced *all* callers across `src/` and `tests/`, the dispatcher registry, night wiring and settlement.
- One fixed-seed `--seed 1` probe was attempted with every available bun binary; all failed with `EIO reading .../src/farmbench/cli/commands/smoke.ts`, `Input/output error`, or missing binaries. Filesystem reads also intermittently raised `FileSystem.stat/open` EIO and were retried. No probe result was fabricated; settlement claims rest on source caller chains plus `docs/reference/scripted-year-baseline.json`.

## Document index

| Stage | Document | One-line status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Commodity closes and beta-adjusted input quotes are now visible together via `get_input_market`; still no macro slice on `Observation`. |
| 2. Beta table | [stage-2-beta-table.md](stage-2-beta-table.md) | Betas are real and key-resolvable, but all four `energy` coefficients are inert (zero at every call site). |
| 3. Reference move | [stage-3-reference-move.md](stage-3-reference-move.md) | Seeded evening-close deviation vs a catalog/provenance-backed profile base; corn-only, silent zero when the market seam is absent. |
| 4. Adjusted quote | [stage-4-adjusted-quote.md](stage-4-adjusted-quote.md) | Beta math is live on order, refuel and read paths; energy contributes exactly 0. |
| 5. Calibration | [stage-5-calibration.md](stage-5-calibration.md) | FSA calibrated reference is live only in ARC/PLC/FSA read paths, not in the coupling; no beta calibration band. |
| 6. Live wiring | [stage-6-live-wiring.md](stage-6-live-wiring.md) | Three live production callers plus a registered read tool; night close and ledger posting wired. |
| 7. Caller-price rejection | [stage-7-caller-price-rejection.md](stage-7-caller-price-rejection.md) | Engine quotes win on sales/refuel/futures; fallback schemas still advertise ignored price keys. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | Cost reaches cash/prepaid/inventory; no macro counterfactual or scenario, seed 1 still unprofitable. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | F-01…F-08 ranked; includes verified-working mechanics and the EIO probe limitation. |

## Cross-cutting facts

- Four phases × 365 days = 1460 ticks (`src/farmbench/engine/clock.ts:20`, `src/farmbench/core/calendar.ts:30`; [[lat.md/simulation#Phase clock]]).
- The seeded close is evening-only: `stepMarketPrices` returns unchanged unless `phase === 'evening'` (`src/farmbench/engine/markets.ts:377`) and records `lastClose` (`:436`); it is called by the market system (`src/farmbench/engine/market-system.ts:159-165`), wired into the canonical tick.
- The commodity move is `(close − profile base) / profile base` (`src/farmbench/engine/input-market.ts:67-80`); the profile base is catalog-sourced with `provenance.economics` at `src/farmbench/engine/scenario.ts:376-398,494`, so the *base* is no longer a bare code literal (v1 F-03 partially resolved), but `FSA_CALIBRATED_REFERENCE_CENTS` (`src/farmbench/engine/calibrated-finance.ts:230`) is still imported only by `fsa.ts:77-78`, `programs.ts:118` and `tools/registry/programs.ts:141`.
- `MACRO_COUPLING_BETAS` (`src/farmbench/engine/input-market.ts:44-51`) publishes `{commodity, energy}` for fertilizer/chemical/diesel/feed. `macroAdjustedUnitPriceCents` (`:87-109`) accepts an optional energy move defaulting to `0` (`:91`) used at `:103`; all three live callers pass three arguments (`input-market.ts:652-656`, `tools/registry/market-input-quote.ts:72-76`, `engine/machinery.ts:850-854`).
- `get_input_market` is registered (`src/farmbench/tools/registry/markets.ts:1211-1259`, spread via `src/farmbench/tools/registry.ts:147`) and returns per-product `unitPriceCents`, `commodityMovePct`, bulk tiers, ETA and shocks from `inputMarketQuote` (`tools/registry/market-input-quote.ts:53-142`).
- Coupled input cost posts `prepaid_expenses`/`cash` and schedules `input_delivery` (`src/farmbench/engine/input-market.ts:782-807`), delivered into inventory later in the season (`:934`).
- Caller prices are rejected on sales (`tools/registry/markets-tool-sell-spot.ts:97-101,132-144` via `IGNORED_SALE_PRICE_ARGS`, `engine/markets.ts:91-103`) and settled values come from engine/lot data (`engine/market-sale-paths.ts:101-153`). Fallback schemas still list `priceCents` for `sell_spot` (`input-schema-fallbacks.json`, key `tools.sell_spot`) and shared price keys (`input-schema-fallbacks.ts:424-425`).
- Reference artifact: `docs/reference/scripted-year-baseline.json:16-44` — seed 1 −470,673¢ (unprofitable), seeds 2/3 +883,993¢ / +1,511,275¢ (profitable); no macro-coupling mechanic scenario exists in `mechanicScenarios` (`:47-336`). [[lat.md/validity-evidence#Baselines]]
