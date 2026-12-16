# Stage 3 - Field-to-energy

Verdict: **Fully functional**.

Goal: convert a field to solar/wind, settle its annual contract, export metered surplus, with capital/structure/NAV entries, crop exclusion, weather-derived revenue, once-per-year settlement and decommission liability - and one canonical export tool.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Conversion | `convert_field_to_energy` (`src/farmbench/tools/registry/diversification.ts:190`) -> `convertFieldToEnergy` (`src/farmbench/engine/diversified-enterprises.ts:639`) - records the site on field and structure, stops crop development via the `energyUse` seam, books the 10% decommission liability once behind a `decommission-book:` key | source-verified |
| Contract settlement | `settle_energy_contracts` tool (`:261`) -> `settleEnergyContracts` (`:852`) - single kWh authority, once per site-year behind a ledger once key, pays the on-farm contracted share | source-verified |
| Export | `sell_power_export` (`:301`, canonical) and `settle_power_export` (`:313`, alias) share `settlePowerExportTool` (`:98`) and the engine once key `power-export-settlement:<year>:<creditSequence>` (`src/farmbench/engine/power-system.ts:623`), so the alias cannot double-settle | source-verified |
| Quote | `powerExportQuoteCents` (`power-system.ts:596`) derives from meter truth | source-verified |
| No double count | on-farm share and exported share are settled by different meters (`settleEnergyContracts` vs `settlePowerExport`) | source-verified |
| Caller authority | caller price/quantity ignored (echoed in `ignoredArgs`, per the tool descriptions at `diversification.ts:301-320`) | source-verified |
| Crop exclusion | `createAgronomySystem` skips `energyUse` fields | source-verified |
| Lien | `powerExportLienBlock` (`diversification.ts:82`) gates both tools on lien release | source-verified |
| NAV | structure priced in both bases; decommission liability in obligations | source-verified |

## Gate results

All applicable gates pass. Settlement is manual (tool) rather than a Night caller, so the agent must act inside the published `ENERGY_SETTLEMENT_DAYS` horizon - a residual risk, not a defect.

No findings at this stage.
