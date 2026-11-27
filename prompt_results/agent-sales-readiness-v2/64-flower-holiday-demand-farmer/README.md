# Flower holiday-demand farmer — agentic readiness audit (v2)

Audit of one narrow lens: seeded seasonal price pulses create holiday flower demand spikes, while daily capacity and perishability decide realized proceeds and unsold inventory. Home life and crop yield agronomy are out of scope.

## Scope and method

- Grounded in `lat.md/events-markets#Markets and risks#Markets and prices`, `lat.md/events-markets#Market report rhythm`, `lat.md/marketing-channels#Marketing channels`, `lat.md/catalog-domains#Products, markets, and finance`, `lat.md/validity#Exploits, metamorphic, and counterfactual`, `lat.md/flowers#Markets and settlement`, `lat.md/validity-evidence#Baselines`, and root `README.md`.
- Caller chains source-verified over 601 TS files. The `--seed 1` CLI probe was attempted five times and blocked each time by injected `EIO` in CLI command modules; no ledger delta observed or claimed.

## Verdict

**Pulse mechanics work in code; provenance and evidence are weak.** The suspected "no flower price profile" seam is false: `cut_flowers` (day-45 peak, 650c/bunch) and `sunflower_flowers` (day-130 peak, 900c/bunch) are real profiles consumed by a nightly seeded mean-reverting close. Gaps: the profiles are code literals with low-confidence provenance, the provenance helper has no callers, sale-time expiry depends on a nightly flag, and the season evidence is a priced proxy.

## Document index

| Stage | Document | Status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Price observation exposes closes and profiles. |
| 2. Seeded daily path | [stage-2-seeded-daily-path.md](stage-2-seeded-daily-path.md) | Deterministic evening-only mean-reverting step, nightly caller live. |
| 3. Holiday pulse | [stage-3-holiday-pulse.md](stage-3-holiday-pulse.md) | Flower-specific day-45/day-130 pulses reach the quoted close. |
| 4. Price profile state | [stage-4-price-profile-state.md](stage-4-price-profile-state.md) | Catalog base prices load; provenance helper has zero callers. |
| 5. Daily capacity | [stage-5-daily-capacity.md](stage-5-daily-capacity.md) | `directCapacityRemaining` caps peak sales. |
| 6. Unsold perishability | [stage-6-unsold-perishability.md](stage-6-unsold-perishability.md) | Nightly 60% write-down; sale date-vs-flag seam. |
| 7. Caller-price rejection | [stage-7-caller-price-rejection.md](stage-7-caller-price-rejection.md) | Caller close keys reported ignored. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | Cash path real; proxy lens only. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | F-01…F-05. |

## Cross-cutting facts

- `DEFAULT_PRICE_PROFILES` (`engine/markets.ts:247-356`) includes `cut_flowers` (`:344-349`) and `sunflower_flowers` (`:350-355`); `MARKET_PRICE_UNITS` maps both to `bunch` (`:216-219`).
- `seasonalMarketFactor` (`:433-457`) adds a 4% pre-harvest pulse and 10% harvest discount with 45/36-day Gaussian widths; `stepMarketPrices` (`:460-534`) is evening-only with 0.12 mean reversion; nightly caller `market-system.ts:234` via `createMarketSystem` (`systems.ts:206`).
- `marketPriceProvenance` (`markets.ts:422-430`) has **zero callers** in `src/farmbench` (F-02, advisory-only). `createMarketState` stores provenance at `:405-408` from `scenario.ts:557`.
- `directCapacityRemaining` (`engine/direct-channels.ts:115-126`) is called at `market-channels.ts:715,724,882,1066` and `logistics.ts:419`.
- `SHELF_LIFE_SPOILAGE_SHARE` 0.6 (`value-added-processing.ts:283`) has four readers (`value-added-processing.ts:847,878`; `postharvest.ts:600,631`); nightly caller `labor-system.ts:691`.
- Registered lens: `proxyLens(marketLens('64-flower-holiday-demand-farmer', 'holiday flower demand pulse (priced proxy)', 650, 300))` at `runner/lifecycle-drivers-environmental.ts:1505-1512`.
