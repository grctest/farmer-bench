# Stage 1 — Orientation

Before marketing a welfare-priced lot the agent needs to see the score, the >65 / <50 bands and the sale terms. `buildObservation` does not provide any of that: it exposes care-due reasons and counterparty reputation but no welfare field, so orientation depends on a separate `get_welfare_report` call that the observation never recommends. The underlying data is available and live; only the default view is blind to the persona's edge.

## What works

- `get_welfare_report` is registered in `src/farmbench/tools/registry/animal-care.ts:498-533` (assembled at `src/farmbench/tools/registry.ts:173`), is phase `*`, and returns `herdWelfare(state, herd)` per herd (`:514-529`) or `farmWelfare(state)` farm-wide (`:531`). That payload already contains `score`, `band`, `meetsMinimumStandard` and `premiumMultiplier` (`src/farmbench/engine/livestock-welfare.ts:35-49,151-165`), i.e. the exact value the sale handler will multiply. [[lat.md/livestock-systems#Welfare and husbandry]]
- `get_herd_status` publishes ledger-derived care ages, neglect flags and reasons so the agent can see *why* a score is low ([[lat.md/livestock#Herds]]); `buildObservation` likewise publishes a `readiness.herdCare` view with `due`, `neglected`, `withdrawalTicks` and `housingHeadroom` (`src/farmbench/engine/observe.ts:813-857`). [[lat.md/tools#Observations]]
- The one actionable sale opportunity is present: `visibleProfitOpportunities` emits `livestock_processing` with `tool: 'send_to_processing'` and `requires: 'a market-ready herd and a processor slot'` (`src/farmbench/engine/profit-opportunities.ts:150-155`), which `buildObservation` folds into its bounded opportunity list. [[lat.md/tools#Observations]]
- Counterparty standing is observable: `Observation.reputation` carries `counterpartyId`/`score`/`band` (`observe.ts:518-523`) populated from state at `:1145-1146`. Buyer terms are therefore visible, if not welfare-linked.
- The provider-facing schema for `get_welfare_report` accepts `herdId` (`src/farmbench/tools/input-schema-fallbacks.json`, tool `get_welfare_report`, generated through `input-schema-fallbacks.ts:11-13,375-383`), so a text agent can actually ask for the report.

## What is broken or missing for an AI agent

- **No welfare view in `buildObservation`.** `HerdObservation` is `id`/`speciesId`/`head` plus reserve, health, weight and lactation fields only (`observe.ts:193-210`); a whole-file search of `observe.ts` finds no use of `welfareScore`, `welfareBand` or either threshold. The agent cannot tell from `get_observation` that a premium is in reach or that a <50 penalty is about to fire.
- **The 65/50 thresholds are never advertised.** `WELFARE_PREMIUM_FLOOR = 65` and `WELFARE_MINIMUM_STANDARD = 50` (`livestock-welfare.ts:18,21`) are used in the pricing math but are not echoed in any observation or tool description; `get_welfare_report`'s description (`animal-care.ts:502-503`) mentions a "premium multiplier" and "buyer-standard status" but no numbers. [[lat.md/livestock-systems#Welfare and husbandry]]
- **No enabling hint ties the report to the sale.** The opportunity catalog names `send_to_processing` but never `get_welfare_report` (`profit-opportunities.ts:133-168`), so an agent that does not already know the doc cannot discover the measurement step before marketing.
- **Sale terms are absent from the observation.** Per-unit catalog price, channel, transport terms and processor slot capacity are only discoverable by calling the selling tools or `get_processor_queue` (`src/farmbench/tools/registry/markets.ts:1638-1648`); none appear in `Observation`. [[lat.md/events-markets#Markets and prices]]

## How to fix

- Add a `welfare` slice to `Observation` (`observe.ts:480-560`) generated from `farmWelfare(state)`, carrying `averageScore`, `minimumScore`, `belowStandardCount`, `band`, `premiumMultiplier`, and the published `WELFARE_PREMIUM_FLOOR`/`WELFARE_MINIMUM_STANDARD` values, with one entry per herd.
- Add a `welfareAlerts()` source to `buildObservation` (alongside the `herdCare` assembly at `observe.ts:813-857`) that fires when `score >= 65` ("premium available") and when `score < 50` ("penalty / processor rejection"), each with `enablingTool: 'get_welfare_report'` and the follow-up `sell_product` or `send_to_processing`.
- Include `priceCentsPerUnit`, `productId` and `processorSlotsRemaining` in the opportunity entry at `profit-opportunities.ts:150-155` so terms are visible before the sale, and add `dailyCapacityHead`/`horizonDays` to the `get_processor_queue` fallback keys (`input-schema-fallbacks.json`) so the read is parameterisable.

## Evidence

Source-verified: `observe.ts:193-210,480-560,813-857,1145-1146`; `animal-care.ts:498-533`; `livestock-welfare.ts:18,21,35-49,151-165`; `profit-opportunities.ts:133-168`; `markets.ts:1638-1648`; `registry.ts:173`; `input-schema-fallbacks.ts:11-13,375-383` and `input-schema-fallbacks.json` key `get_welfare_report`. Runtime dispatcher probe unavailable — the single fixed-seed attempt failed with `Canonical JSON does not allow values of type undefined` (see folder README, F-11).
