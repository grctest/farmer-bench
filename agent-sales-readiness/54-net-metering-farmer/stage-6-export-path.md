# Stage 6 — Export path

The decisive question: does the dispatcher expose any grid-export or power-sale tool that credits surplus electricity back to the grid? **No.** An exhaustive search of the assembled tool registry finds only outage status/report tools and the separate solar/wind field-conversion enterprise. There is no exported-kWh state, no export tariff, no credit balance, and no receivable from power. This is the central break for the persona. [[lat.md/enterprise-economics#Diversified enterprises]]

## What works

- Power-adjacent tools do exist and are registered (`tools/registry.ts:152,153,168`): `report_grid_outage` and `get_power_status` (`operations.ts:686-730`), `refuel_generator` (`infrastructure.ts:442`), `buy_automation`/`service_automation` (`operations.ts:612,643`), and `get_grid_status` (`observability.ts:461`, spatial only).
- A genuine energy-revenue path exists **for a different strategy**: `convert_field_to_energy` (`diversification.ts:72-103`) records a solar/wind site through `convertFieldToEnergy` (`diversified-enterprises.ts:390`) and `settle_energy_contracts` (`diversification.ts:107-142`) calls `settleEnergyContracts` (`:544-657`), which posts metered revenue to cash (`:598-610`). The price is a module constant `ENERGY_REVENUE_CENTS_PER_KWH = 8` (`:94`). Per scope guardrails this is a generation contract, not net metering of purchased/consumed power, and is **not** accessible from the electricity catalog row. [[lat.md/enterprise-economics#Diversified enterprises]]

## What is broken or missing for an AI agent

- **No grid-export/power-sale tool (F-01, Critical).** A name scan of all `src/farmbench/tools/registry/*.ts` for power/energy/electric/export/meter/grid/outage yields exactly five results: `convert_field_to_energy`, `settle_energy_contracts` (diversification.ts:72,107), `report_grid_outage`, `get_power_status` (operations.ts:688,715), and `get_grid_status` (observability.ts:461, spatial raster). No `sell_power`, `sell_electricity`, `grid_export`, or `net_meter` tool exists.
- **No state to settle.** `PowerState` (`power-system.ts:9-18`) has no exported-kWh, export rate, or credit field; `buildObservation` (`:709-714`) exposes none. Nothing to observe, nothing to sell.
- **No receivable or standing effect.** Grep for `electricity`/`kWh` in settlement code finds only the irrigation *debit* path (`water-rights.ts`) and the solar/wind generation path (`diversified-enterprises.ts`). No power-derived `receivables`, `other_income`, or buyer-standing delta exists for net metering.
- The electricity catalog row has no sale counterpart product (Stage 4), so even a generic product-sale tool has nothing to sell.

## How to fix

- Add an explicit `sell_power` / `net_meter_credit` tool in the `markets` domain that settles metered exported kWh at an engine-derived tariff, posts a balanced `cash`/`other_income` or `receivables` ledger entry, updates buyer standing if a buyer is involved, and emits an observation/alert with an `enablingTool`.
- Extend `PowerState` with `exportedKwh`, `exportTariffCentsPerKwh`, and `exportCreditCents`, and feed it from a bounded metered-seam (irrigation consumption vs. on-site generation), rejecting caller-supplied rates (Stage 7).
- Add a seeded dispatcher test that calls the new tool and asserts a receivable/cash increase and NAV effect; publish its score band alongside the baseline.

## Evidence

Registry name scan results: `diversification.ts:72,107`; `operations.ts:688,715`; `observability.ts:461`. State shape: `power-system.ts:9-18`. Revenue path for the out-of-scope alternative: `diversified-enterprises.ts:94,390,544-657`; `diversification.ts:72-142`. Grep for power-sale terms across `src/**` produced no export/credit settlement. See [[lat.md/events-markets#Markets and prices]], [[lat.md/marketing-channels#Ecosystem markets]]. Probe: single seed-1 scripted run (README) shows no power receivable; no live model provider used.
