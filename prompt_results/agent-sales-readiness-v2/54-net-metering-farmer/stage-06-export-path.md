# Stage 6 - Export path: is there a grid-export or power-sale tool, and what does it settle?

## What the docs intend

`lat.md/enterprise-economics.md#Final energy settlement guards`: `settleEnergyContracts` is the single kWh authority; it pays the on-farm contracted share and sends only the exported share to the power-export meter, cashed by `settlePowerExport`. `creditStandalonePowerSurplus` is explicitly advisory-only and reaches cash only through metered export.

## What the source does

- Meter credit: `settleEnergyContracts` (`diversified-enterprises.ts:855-1030`) settles each energy site once per site-year, computes `kwhGenerated`, splits `exportKwh = round(kwhGenerated * ENERGY_GRID_EXPORT_SHARE)` (`ENERGY_GRID_EXPORT_SHARE = 0.5`, `:284`) and `contractedKwh`, pays contracted revenue to `cash`/`other_income`, then calls `creditPowerExportMeter(settledState, exportKwh)` (`:1010`).
- Meter cash-out: `settlePowerExport` (`power-system.ts:634-759`) reads the meter, quotes at `POWER_EXPORT_CENTS_PER_KWH = 8`, refuses `GRID_DOWN`, `ALREADY_SETTLED`, `NO_POWER_EXPORT`, then posts `cash` debit / `other_income` credit with once key `power-export-settlement:<year>:<sequence>`.
- Tools: `sell_power_export` (canonical, order 132.4) and `settle_power_export` (alias, order 132.5) in `tools/registry/diversification.ts:299-330`; `settle_energy_contracts` (order 132, `:263-298`); `convert_field_to_energy` (`:200-260`).
- Lien gate: `powerExportLienBlock` (`diversification.ts:86-97`) checks `power_export` and each energy site id; `pledge_collateral` resolves only machines/structures/lots (`finance-credit.ts:778+`), so in practice a converted energy site (recorded as a structure) is the pledgeable collateral; `power_export` itself is never pledgeable.
- Standalone surplus: `creditStandalonePowerSurplus` (`power-system.ts:587`) has **no public settlement tool**; `get_enterprise_status` says so explicitly (`diversification.ts:547`) and exposes it as advisory.

## Assessment

Works for a farm that has converted a field to solar/wind. The export path is real: meter -> quote -> once-keyed cash settlement, with a live-grid precondition. Two gaps:

- F2: there is no export path for a farm with no converted energy site. `standalonePowerSurplusKwh` is bounded by `generatorKw + installedAutomationLoadKw` (`power-system.ts:568-584`) and is advisory only, so a generator-owning farm can never turn surplus into a receivable.
- F4: `creditStandalonePowerSurplus` (`power-system.ts:587`) has **no production caller** - it is declared `advisory-no-caller` in `src/farmbench/validity/authority-map.ts:62-68` and is only exercised by `tests/unit/sales-tails-energy.test.ts`. The published helper therefore never credits the meter; the advisory readout in `get_enterprise_status` cannot be realized.

Runtime status: not re-probed.
