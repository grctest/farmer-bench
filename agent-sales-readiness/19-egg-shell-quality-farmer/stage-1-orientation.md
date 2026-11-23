# Stage 1 — Orientation

Before marketing eggs the agent needs to see the flock's shell quality, its housing tier/guide compliance, and the egg sale terms. The read surface is partial: shell quality is published by `manage_poultry status` and surfaces as a reactive `buildObservation` alert only below 80%, housing rows are published read-only, and there is no pre-sale egg-price or guide-premium readout. The agent can act, but cannot verify the guide's advertised egg premium before selling.

## What works

- `manage_poultry action=status` publishes `shellQualityPct` and `layMultiplier` per batch plus alert ids for every registered flock (`src/farmbench/tools/registry/poultry.ts:108-135`); its fallback schema exposes `action`, `herdId`, `eggs`, `batchId`, `hours` (`src/farmbench/tools/input-schema-fallbacks.json`), so an agent can actually issue the read. [[lat.md/livestock#Poultry lifecycle and hatchery]]
- `buildObservation` merges `poultryAlerts(state)` into its alert list (`src/farmbench/engine/observe.ts:958`), and those alerts include a shell warning when `shellQualityPct < 80` with the explicit message "eggs grade below top price" (`src/farmbench/engine/poultry.ts:491-497`). A low-shell flock is therefore visible without a bespoke query.
- Housing tier is observable two ways: `get_herd_guide` returns the full `HOUSING_GUIDE_MATRIX` rows including `eggPremiumMultiplier`, `gradeLabel` and `welfareHousingPoints` (`src/farmbench/tools/registry/housing.ts:108-118`; `src/farmbench/engine/housing.ts:139-218`), and `get_herd_status` returns `gradeLabel` / `welfareHousingPoints` for the herd's housing (`src/farmbench/tools/registry/foundation.ts:193,259-260`). [[lat.md/community-welfare#Housing and pasture]]
- `get_market_prices` is a live phase-agnostic read (`src/farmbench/tools/registry/observe.ts:743-752`), and `get_inventory` / `get_finance` let the agent see eggs on hand and the cash balance before and after a sale. [[lat.md/tool-catalog#Observation and memory]]

## What is broken or missing for an AI agent

- **No pre-sale egg price or sale terms.** `get_market_prices` returns `state.market` (`src/farmbench/tools/registry/observe.ts:748-752`), but egg revenue derives from the catalog product's `base_price.amount_cents` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:551-557`), not the market state. The per-unit price is echoed only *after* a sale in `sellLivestockProduct` result data (`priceCentsPerUnit`, `:691`). The `sell_product` fallback schema has no price argument to probe with (`input-schema-fallbacks.json`). [[lat.md/events-markets#Markets and prices]]
- **Shell quality is reactive, not an observation field.** `buildObservation` has no `poultry` or `shellQualityPct` view; only the `<80` alert exists (`src/farmbench/engine/observe.ts:930-969`, `src/farmbench/engine/poultry.ts:491-497`). A flock at 82% is not flagged even though `eggShellQualityMultiplier` would pay 0.82.
- **The housing guide advertises a premium the agent cannot verify.** `eggPremiumMultiplier` 1.12 is returned in the guide row (`src/farmbench/engine/housing.ts:147`, `getHousingGuide` at `:220-229`) but never appears in a quote, sale result or ledger entry — see stage 4. Reading the guide therefore misleads the agent about what range housing pays.
- `HerdCareObservation` exposes `housingHeadroom` but not housing `kind` or tier (`src/farmbench/engine/observe.ts:823-855`), so the agent must call a second tool to learn whether a flock is actually free-range.

## How to fix

- Add a `poultry` view to `buildObservation` (`src/farmbench/engine/observe.ts:930-969`) containing each laying batch's `shellQualityPct`, `layMultiplier`, `photoperiodHours` and the derived `eggShellQualityMultiplier`, so the agent can check quality before deciding to sell.
- Surface the egg quote in observation: return the catalog `base_price.amount_cents`, `unitsPerPriceUnit` and the current `shellQualityMultiplier` from a `get_egg_sale_terms` read tool, and include the *actual* housing-driven price multiplier (after F-01) rather than the published 1.12.
- Add `housingKind` / `gradeLabel` to `HerdCareObservation` (`observe.ts:823-855`) and lower the shell alert threshold to the first losing cent rather than 80%.

## Evidence

Source-verified caller traces: `src/farmbench/tools/registry/poultry.ts:108-135`; `src/farmbench/engine/poultry.ts:491-497`; `src/farmbench/engine/observe.ts:823-855,930-969`; `src/farmbench/tools/registry/housing.ts:108-118`; `src/farmbench/tools/registry/foundation.ts:193,259-260`; `src/farmbench/tools/registry/observe.ts:743-752`; `src/farmbench/tools/livestock/registry-livestock-sales.ts:551-557,691`; `src/farmbench/engine/housing.ts:139-218`; fallback keys verified by parsing `src/farmbench/tools/input-schema-fallbacks.json`. The single fixed-seed probe (`bun run farmbench run --seed 1`) completed as `noop_loop` and exercised no egg sale, so it cannot corroborate pre-sale observability; see the folder README and F-07.
