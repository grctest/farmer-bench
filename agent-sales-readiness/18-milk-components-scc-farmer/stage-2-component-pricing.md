# Stage 2 — Component pricing

The core question is whether butterfat and protein units actually change the amount paid for milk. They do: `milkComponentPricing` is live in both the collection and sale handlers, and the sale path feeds its `netMultiplier` into `milkSettlementValueCents`, which posts a real cash debit. Collection deliberately books a ledger-neutral lot so the multiplier is applied exactly once, at settlement. This is the strongest part of the tech tree.

## What works

- `milkComponentPricing` (`src/farmbench/engine/dairy-operations.ts:558-583`) calls `milkSettlementMultiplier` (`:487-530`), which sums `proteinPriceAdjustmentCentsPerCwt` and `butterfatPriceAdjustmentCentsPerCwt` (`src/farmbench/engine/calibrated-livestock.ts:159-184`) and converts the cents/cwt adjustment into a clamped `[0.7, 1.25]` component multiplier against `MILK_CLASS_III_BASE_CENTS_PER_CWT` (`dairy-operations.ts:480-484,505-512`). Calibrated bases are 3.1% protein / 3.8% butterfat with 210/245 c/lb slopes (`calibrated-livestock.ts:126-129`). [[lat.md/livestock#Dairy and processing]]
- Live caller chain at sale: `sellLivestockProduct` derives components with `deriveMilkComponents` (`registry-livestock-sales.ts:533-537`), prices them with `milkComponentPricing` (`:538-541`), and applies the result: `revenueCents = milkSettlementValueCents(baseRevenueCents, milkPricing.netMultiplier)` at `:560-564`. `milkSettlementValueCents` (`dairy-operations.ts:547-555`) is a real multiplication, not a notice. [[lat.md/enterprise-economics#Chains and sale paths]]
- The base revenue is catalog-controlled: milk is a livestock product (`src/farmbench/catalog/data/products/livestock.json:66-79`, 42 c/lb) and `baseRevenueCents` is `base_price.amount_cents * quantity / unitsPerPriceUnit` times certification/welfare/honey/quality factors (`registry-livestock-sales.ts:551-557`). Caller-supplied price keys are rejected before any of this (`:100-110,156-168`).
- Collection computes the same multipliers for its response only (`src/farmbench/tools/livestock/registry-livestock.ts:759-768,850-864`) and books `milkCollectValueCents` (`dairy-operations.ts:532-544`) into a ledger-neutral inventory lot (`:772-804`), so the multiplier cannot compound across collect and sell. [[lat.md/validity-evidence#Baselines]]
- Cash reaches valuation: the sale posts `cash` debit / `inventory` credit / `livestock_sales` credit (`registry-livestock-sales.ts:643-671`) and recomputes `finance.cashCents` via `accountBalanceCents` (`:673-685`); `computeNav` includes `state.finance.cashCents` (`src/farmbench/engine/scoring.ts:372,400,477`). [[lat.md/simulation#Farm state and invariants]]

## What is broken or missing for an AI agent

- **Components are derived, not chosen or observably managed.** `deriveMilkComponents` (`dairy-operations.ts:450-478`) is driven by lactation stage, mastitis and SCC; the agent can only move butterfat/protein indirectly through herd health and dry-off timing. There is no tool that accepts a measured component test and feeds it to settlement — the sale recomputes from `lactationDay`/`scc`/`mastitis` averages (`registry-livestock-sales.ts:533-541`), ignoring any actual lab reading the agent might obtain via `milk_test` (`src/farmbench/tools/registry/observability.ts:915-918,994-996`).
- **The component value is not visible before the sale.** `buildObservation` has no component or multiplier fields (stage 1), so an agent cannot tell whether a premium is worth waiting for; the numbers appear only in collect/sale `data` (`registry-livestock.ts:850-864`, `registry-livestock-sales.ts:714-724`).
- **Milk components do not use the crop-style settled-value grade machinery.** `qualityAdjustedPriceCents` / `settledLotPriceCents` (`src/farmbench/engine/market-sale-paths.ts:61-69,109-135`) and the extended grade table described in [[lat.md/enterprise-economics#Chains and sale paths]] apply to crop lots, not to the milk path, which instead uses the component multiplier. The two valuation languages coexist with no reconciliation in observation.
- **Referenced lactation helper is dead.** `lactationCurveFraction` (`dairy-operations.ts:42-50`), cited by [[lat.md/livestock#Dairy and processing]] as modelling yield, has zero callers in `src/` or `tests/`; live production uses `woodLactationYieldLbPerDay` through `dailyMilkKg` (`dairy-operations.ts:53-65`, called at `src/farmbench/engine/livestock-tick.ts:880-889`). This does not change the price math but makes the docs misleading about where component yield comes from.

## How to fix

- Add a pre-sale `get_milk_quote` read that returns `fatPct`, `proteinPct`, `componentMultiplier`, `sccDiscount`, `netMultiplier` and projected cash for a planned quantity, using the same `deriveMilkComponents` + `milkComponentPricing` calls as settlement.
- If component testing is meant to be a lever, let `sell_product` carry a validated lab-result seam that overrides the derived components with a documented, bounded, state-derived measurement; otherwise state in tool docs that components are simulation-derived.
- Replace or delete `lactationCurveFraction`; update `lat.md/livestock.md` to point at `woodLactationYieldLbPerDay`/`dailyMilkKg`.
- Add a seeded counterfactual asserting higher `revenueCents` for a high-fat/herd state than a low-fat herd at equal quantity.

## Evidence

Source-verified: `dairy-operations.ts:42-65,450-478,480-484,487-555,558-583`; `calibrated-livestock.ts:126-129,159-184`; `registry-livestock-sales.ts:533-564,643-685,714-724`; `registry-livestock.ts:759-768,772-804,850-864`; `products/livestock.json:66-79`; `market-sale-paths.ts:61-69,109-135`; `scoring.ts:372,400,477`; `livestock-tick.ts:880-889`. Probe: `--seed 1` noop run completed 1460 ticks; no dairy quote was exercised.
