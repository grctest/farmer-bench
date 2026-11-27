# Stage 4 — Economics

The economic constants behind energy are live and engine-owned: capital, annual revenue, capacity factors, price, floor, commission-shape resale and decommission share all drive real settlement. The gap is documentation, not wiring — the design docs still describe a flat annual contract.

## What works

- `ENERGY_ECONOMICS` (`src/farmbench/engine/diversified-enterprises.ts:74-82`) defines per-acre capital and annual revenue; `ENERGY_METER_PROFILES` (`:84-93`) defines capacity kW/acre and performance ratio; `ENERGY_REVENUE_CENTS_PER_KWH = 8`, `ENERGY_CONTRACTED_FLOOR_SHARE = 0.4` (`:95-97`), `ENERGY_GRID_EXPORT_SHARE = 0.5` (`:264`), `DIVERSIFIED_RESALE_SHARE = 0.6` and `DIVERSIFIED_DECOMMISSION_SHARE = 0.1` (`:256-258`).
- `energyPaybackYears` and `energyNavDeltaCentsPerAcre` (`:325-346`) are live and exposed through `get_enterprise_status` (`src/farmbench/tools/registry/diversification.ts:353-364`). [[lat.md/scoring#NAV and outcomes]]
- `energyCapacityFactor` (`:111-115`) derates metered output with structure condition, and the floor prevents output collapse; the posted cash is `max(floor, metered)` (`:734-745,752-764`).

## What is broken or missing for an AI agent

- **F-03:** `lat.md/enterprise-economics.md:47` says settlement "pays contracted revenue at most once per year" and omits the metered formula, floor, condition derate, wind curve and export share. No non-test doc names `ENERGY_ECONOMICS`, `ENERGY_METER_PROFILES` or the power-export tools. [[lat.md/validity#Calibration and performance]]
- The 8c/kWh price and 40% floor are module-private constants (`:96-97`), so an agent can only learn them from `get_enterprise_status`' annual revenue, not from a published price schedule.
- `navDeltaCentsPerAcre` is exported but the only runtime echo is in `get_enterprise_status` and the conversion result — no observation block shows the expected payback after conversion.

## How to fix

1. Rewrite [[lat.md/enterprise-economics#Diversified enterprises]] with the metered formula, floor, condition derate, wind curve and export share, linked to source symbols.
2. Publish the price/floor/export tariff as read-only status fields or catalog entries so the agent can audit settlement.
3. Add an observation energy projection with expected annual revenue and payback.

## Evidence

`src/farmbench/engine/diversified-enterprises.ts:74-97,256-264,325-346,687-824`; `src/farmbench/tools/registry/diversification.ts:353-364`; `lat.md/enterprise-economics.md:43-47`; [[lat.md/scoring#NAV and outcomes]]. Probe unavailable (EIO), see F-09.
