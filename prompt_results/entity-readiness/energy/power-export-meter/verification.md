# Verification — power export meter

## Scope and labels

Directly read: all non-test `lat.md/*.md`, root `README.md`, `CHANGELOG.md`, and current `src/farmbench` sources. No `bun test`, full check chain, dispatcher probe or model provider. **source-verified** = current code; **committed-artifact** = dated repo artifact; **historical** = prior audit prose; **runtime-probed** = none. No runtime success claimed.

## Symbol verification (grep)

Present: `POWER_EXPORT_CENTS_PER_KWH`, `POWER_BUY_CENTS_PER_KWH`, `catalogPowerPrices`, `creditPowerExportMeter`, `powerExportQuoteCents`, `settlePowerExport`, `reportGridOutage`, `powerAvailable`, `advancePowerNight`, `stormOutageDays`, `reportStormGridOutage`, `ENERGY_GRID_EXPORT_SHARE`, `ENERGY_CONTRACTED_FLOOR_SHARE`, `settleEnergyContracts`, `sell_power_export`, `settle_power_export`, `get_power_status`, `get_enterprise_status`, `buildObservation`, `computeNav`, `computeDetailedNav`, `assertStateInvariants`, `runTick`, `postLedgerEntry`, `lienSaleGuard`, `SALE_REQUIRES_LIEN_RELEASE`.

Absent/unwired (recorded as findings): `lienSaleGuard` and `SALE_REQUIRES_LIEN_RELEASE` in the export path (F-04); any read of `lastExportYearIndex`/`lastExportDay` (F-14); any production caller of `creditStandalonePowerSurplus` (F-15); any producer of `extendedSystems.power.availabilityFactor` outside the lens harness (verified neutral bucket); no `power export` entry in `ENERGY_TECHNOLOGIES` (verified by design — the meter is state, not a field).

## Cross-checks

- `TOOL_REGISTRY` asserts unique names; `sell_power_export` and `settle_power_export` are two distinct names with identical handler calls (F-08), not a duplicate-name registration.
- Dispatcher validates args using the broad generated schema (`validateToolArgs`), applies content-addressed idempotency (`idempotencyKey`), normalizes aliases and invokes handlers; caller `priceCents`/`tariffCentsPerKwh`/`exportKwh` are echoed as `ignoredArgs` and never read.
- Meter credit path: `diversification.ts#settle_energy_contracts` → `diversified-enterprises.ts#settleEnergyContracts` → `creditPowerExportMeter`; no other production caller credits the meter.
- Settlement path: `sell_power_export`/`settle_power_export` → `power-system.ts#settlePowerExport` → `postLedgerEntry` (cash debit / other_income credit) → meter zeroing and totals.
- Storm/background outage: `events.ts` → `reportStormGridOutage`/`reportGridOutage` (F-02); `advancePowerNight` via `runNightAutomations` preserves meter fields.
- NAV: power continuity bucket reads `availabilityFactor` with neutral default and no producer; export cash enters NAV through `finance.cashCents` only.

## Not established

No fixed-seed dispatcher run, no second-year measurement, no proof that a grid-down export settlement is blocked, no lien probe, and no runtime evidence that an outage preserves the meter. All economics are source-derived arithmetic. `lat check` could not be run: the `lat` CLI is not installed in this environment; no `lat.md/` file was modified by this audit.
