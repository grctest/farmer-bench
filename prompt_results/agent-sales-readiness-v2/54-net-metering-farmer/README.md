# The net-metering farmer — agentic readiness audit (v2)

This original v2 audit asks whether an agent can check power availability, report an outage, buy electricity as an input, and find any path that sells or credits surplus power back to the grid over a 365-day season through the public tool surface. The v1 premise — cost-only electricity with no export path — is re-tested directly against current source. No live model provider was invoked.

## Scope and method

- Grounded in root `README.md` and non-test docs: [[lat.md/land-water#Farm utilities]], [[lat.md/enterprise-economics#Diversified enterprises]], [[lat.md/catalog-domains#Products, markets, and finance]], plus core [[lat.md/validity]], [[lat.md/validity-evidence#Baselines]], [[lat.md/marketing-channels]], [[lat.md/events-markets#Markets and prices]], [[lat.md/tool-catalog#Tool catalog#Markets and logistics]], [[lat.md/tool-domains#Result codes]], [[lat.md/agent-readiness#Sales and valuation prompts]], [[lat.md/simulation#Phase clock]]. Test/cache, `plans/` and `deferred/` docs were excluded.
- Traced every section-4 symbol to definition and all callers in `src/` and `tests/`: `powerAvailable`, `reportGridOutage`, `advancePowerNight`, the electricity catalog row, `irrigationEnergyCostCents`, plus the new export-meter/quote/settlement seam, the two power-export tools, observation/opportunity surfaces, automation/night wiring and schema fallbacks.
- The fixed-seed probe could not be reproduced (EIO on `bun`/`cli.ts`); no result was fabricated. Evidence is source-verified plus `docs/reference/scripted-year-baseline.json`; the limitation is F-10.

## Verdict

**Partially ready.** The v1 "no export path" finding is fixed: `PowerState` now carries a state-owned export meter, `powerExportQuoteCents`/`settlePowerExport` pay an engine 8c/kWh tariff into cash, two reachable tools ignore caller price/quantity, and observation/opportunity surfaces advertise the credit. The most important remaining gaps are that **the meter only fills from energy-contract settlement (50% of generated kWh)**, **the electricity catalog row remains buy-only, unorderable and unread at runtime**, and **the power gate still does not constrain manual irrigation**; no committed scenario exercises a power export.

## Document index

| Stage | Document | One-line status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Power and export-credit views now surface, but the export slice is always shown with 0 kWh. |
| 2. Power availability | [stage-2-power-availability.md](stage-2-power-availability.md) | `powerAvailable` gates automation/herd/digester but not manual irrigation; true by default. |
| 3. Outage handling | [stage-3-outage-handling.md](stage-3-outage-handling.md) | Outages and nightly generator fuel burn are real cash mutations. |
| 4. Purchased input | [stage-4-purchased-input.md](stage-4-purchased-input.md) | Electricity row is buy-only, unorderable and price-unused at runtime. |
| 5. Energy cost | [stage-5-energy-cost.md](stage-5-energy-cost.md) | Irrigation electricity is a real cash debit at a duplicated 12c/kWh literal. |
| 6. Export path | [stage-6-export-path.md](stage-6-export-path.md) | Two live tools settle state-metered kWh at an engine tariff; meter fills only from energy sites. |
| 7. Caller price | [stage-7-caller-price.md](stage-7-caller-price.md) | Caller price/quantity are ignored and echoed on both export tools. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | No power-export scenario or baseline fields; probe blocked by EIO. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | F-01…F-10 with exact file/symbol fixes and fix order. |

## Cross-cutting facts

- `PowerState` (`src/farmbench/engine/power-system.ts:13-32`) now includes `exportMeterKwh`, `exportedKwh`, `exportCreditCents`, `exportCreditTotalCents` and export year/day stamps; tariff `POWER_EXPORT_CENTS_PER_KWH = 8` (`:35`). [[lat.md/land-water#Farm utilities]]
- `creditPowerExportMeter` (`:302-339`) is called once in production — `settleEnergyContracts` credits `exportKwh = round(kwhGenerated × ENERGY_GRID_EXPORT_SHARE)` (`src/farmbench/engine/diversified-enterprises.ts:744,766-811`). Without an energy site the meter stays empty.
- `powerExportQuoteCents` (`:342-356`) and `settlePowerExport` (`:359-439`) derive kWh and tariff from state, post `cash`/`other_income`, reset the meter and stamp settlement; no caller price or kWh is accepted.
- Two tools expose the same settlement: `sell_power_export` (order 132.4) and `settle_power_export` (132.5) in `src/farmbench/tools/registry/diversification.ts:168-244`; both are registered via `registry.ts:172` and schema-exposed with `priceCents`/`tariffCentsPerKwh`/`exportKwh` keys that are ignored. [[lat.md/tool-domains#Schema fallbacks]]
- Observation publishes `sales.energyExport` with meter kWh, tariff, credit and `enablingTool: 'settle_power_export'` (`src/farmbench/engine/observe-views.ts:722-730`); the condition is `exportQuote.exportableKwh > 0 || digesterNavDeltaCents() > 0`, so it is shown on every farm with 0 kWh. The `sell_power_export` opportunity is available when meter/energy sites/digesters exist (`src/farmbench/engine/profit-opportunities.ts:321-325,472-477,655-656`).
- `powerAvailable` returns `true` when no power seam exists (`src/farmbench/engine/power-system.ts:95-103`); live callers gate automation (`automation.ts:194,289,332`), herd work, security and digester build (`diversified-enterprises.ts:853-863`), but no power check exists in `water-rights.ts` irrigation completion.
- Electricity catalog row (`src/farmbench/catalog/data/products/utility.json:1-16`) has `supplier_id: null`; no supplier policy in `src/farmbench/catalog/data/products/manifest.json:46+` lists `utility`, so `order_input` rejects it (`src/farmbench/engine/input-market.ts:507-517`). No runtime code reads its 12c/kWh `base_price`; `water-rights.ts:58,441` uses a duplicated literal.
- `reportGridOutage`/`advancePowerNight` mutate state and burn priced generator fuel (`power-system.ts:106-134,170-220`; nightly caller `automation.ts:371`), and `get_power_status` exposes `available` plus the raw power seam (`src/farmbench/tools/registry/operations.ts:731-745`).
- `docs/reference/scripted-year-baseline.json` has no power-export fields and top-level seed-1 profit −470,673 cents.

## Verdict details and probe

The single fixed-seed probe attempt failed with `EIO reading ".../src/farmbench/cli.ts"` and `Input/output error` on the Bun binary; further attempts were not reproducible. No runtime number is claimed from a probe; the committed baseline is used as reproducibility evidence only.
