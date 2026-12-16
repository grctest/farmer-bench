# Findings and fixes - net metering

Severity: Critical / High / Medium / Low. Every finding cites a file/symbol pair and caller chain. No runtime probe was executed; probe convention `--seed 1`.

## High

### F54-1 - Standalone generator surplus is advertised as sellable but has no settlement path
- `src/farmbench/tools/registry/operations.ts:999-1005` publishes `standaloneSurplus: { generatedKwh, meteredKwh: standalonePowerSurplusKwh(state, generatedKwh), enablingTool: 'settle_power_export' }`.
- `src/farmbench/engine/power-system.ts#creditStandalonePowerSurplus` (`:587-593`) has zero live callers; `settlePowerExport` (`:630`) reads only `exportMeterKwh`, which is credited solely by `creditPowerExportMeter` from `settleEnergyContracts` (`diversified-enterprises.ts:1006-1008`).
- Effect: an agent with a generator but no energy site is told to call `settle_power_export` and receives `NO_POWER_EXPORT`; the surplus is never a receivable.
- Fix: call `creditStandalonePowerSurplus` inside the export action (once-keyed) or remove `enablingTool` and disclose that standalone surplus is unsellable.

## Medium

### F54-2 - Electricity catalog row is an unreachable buy-only input
- `src/farmbench/catalog/data/products/utility.json`: `electricity`, 12 c/kWh, `supplier_id: null`, no price index, low confidence.
- No input-order path exists for it (`input-market.ts#placeInputOrder` needs a supplier policy); the actual power cost settles through `utilities` postings (generator fuel `power-system.ts:375-391`, irrigation `water-rights.ts#irrigationEnergyCostCents`).
- Fix: delete the row, or add a supplier and a live order path; document that power costs settle through `utilities`.

## Low

### F54-3 - Export path requires a converted energy site
- Only `settleEnergyContracts` credits the export meter (`diversified-enterprises.ts:1006-1008`); a farm without `energySites` cannot reach export even though the grid-export tool is globally available.
- Fix: state the prerequisite in the tool description or add the standalone credit (F54-1).

## Passing checks (no finding)

- `powerAvailable` is a live gate across automation, security, herd work, digester and scoring (`power-system.ts:233`; callers listed in stage 2).
- `reportGridOutage`/`advancePowerNight` mutate state and post priced generator fuel (`power-system.ts:246-410`).
- `irrigationEnergyCostCents` has live callers and prices pumping (`water-rights.ts:815`, `:1845`; `tools/registry/water.ts:263`).
- Metered export settles once at the catalog tariff, caller price ignored (`diversification.ts:98-143`, `power-system.ts:596-679`).
