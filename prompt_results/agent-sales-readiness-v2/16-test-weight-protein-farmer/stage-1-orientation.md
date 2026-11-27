# Stage 1 — Orientation

The agent must see, before committing to a sale, the realized protein and test weight on its lots, the grade bands those measurements imply, and an engine-derived payable quote. Current `buildObservation` is much closer to this than the v1 audit reported: saleable lots carry a full quality read, but there is still no single "quality-price schedule" view that maps a protein band to a premium before harvest.

## What works

- `buildObservation` (`src/farmbench/engine/observe.ts:1179`) builds the `saleableLots` slice via `observe-views.ts:315-370`; each lot publishes `grade`, `gradeDiscountRate`, `buyerStandingMultiplier`, `netQuoteCentsPerUnit`, `proteinPct` and `testWeightLbPerBu` (`observe.ts:577-593`, `observe-views.ts:358-363`). The quality read comes from the live `readGrainLotQuality` (`harvest.ts:437-460`), which falls back from `lot.proteinPct` to `lot.harvestReport.proteinPct`.
- `get_market_prices` and `get_profit_levers` are registered observation tools (`tool-catalog.md:25-29`, `profit-opportunities.ts:310`), and `get_malting_n_guidance` (`tools/registry/observability.ts:849-890`) publishes the N→protein response surface before planting. A malting lot produces a `specialty_sale` opportunity with `enablingTool: 'settle_specialty_contract'` (`profit-opportunities.ts:384,503`).
- The four-phase clock and non-interactive Night gate are enforced at the dispatcher boundary (`dispatcher.ts#invokeToolCore:881`; [[lat.md/simulation#Phase clock]]).

## What is broken or missing for an AI agent

- No tool exposes the malting acceptance band as a *price schedule* — the agent sees the landed `grade` and its discount rate, not the +150¢/bu contract premium or the feed fallback until `get_specialty_terms` / settlement. [[lat.md/enterprise-economics#Chains and sale paths]]
- `get_nav` per-lot views publish grade and value but not `harvestReport.proteinPct` or `testWeight` (`zone-observability.ts:250-288`); protein is only in the `saleableLots` slice, which is bounded by `SALES_SLICE_LIMIT`.
- Fallback schema inventory (`input-schema-fallbacks.json`) covers `lotId`, `crop`, `quantity` for `sell_spot`, but `get_malting_n_guidance` is not present in the JSON key map, so a native caller may need the hand-written schema to send `nitrogenTiming`/`fieldId`.

## How to fix

Add a `get_quality_schedule` read-only tool that publishes, per crop and band: test-weight band, protein band, malting acceptance gate, the engine premium/feed discount constants from `market-sale-paths.ts:195-196`, and the enabling tool. Extend `get_nav`'s per-lot view with `readGrainLotQuality` output and add `get_malting_n_guidance` to the fallback key map.

## Evidence

- `src/farmbench/engine/observe.ts:1179` (`buildObservation`), `observe-views.ts:315-370` (`saleableLots`), `harvest.ts:437-460` (`readGrainLotQuality`) — live chain `buildObservation → saleableLots → readGrainLotQuality`.
- `src/farmbench/tools/registry/observability.ts:849-890` (`get_malting_n_guidance`, read-only, live).
- `src/farmbench/tools/input-schema-fallbacks.ts:336` and `src/farmbench/tools/input-schema-fallbacks.json`.
- Probe unavailable (`bun` absent, EIO on reads) — F-09; all claims above are source-verified. [[lat.md/tool-catalog#Observation and memory]]
