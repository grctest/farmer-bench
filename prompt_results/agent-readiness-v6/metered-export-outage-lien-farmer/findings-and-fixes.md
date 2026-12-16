# Findings and fixes - metered-export-outage-lien farmer

Resolved items in the prompt (shared lien gate on both names, shared Night carry, one-time metered settlement, M104-01/M104-03) are not re-reported.

## MEX-01 - `generatorUsable` accepts a generator without the auto-transfer asset (Low)

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/power-system.ts#generatorUsable` (137-158): after checking `power.autoTransfer`, fuel and kW, it returns `true` when `automationAssets.assets` has no `generator_auto_transfer` entry.
- **Why:** the automation asset is the physical transfer switch; without it the standby is a notice-only switch, yet backup power is granted.
- **Fix:** require a serviceable `generator_auto_transfer` asset (or a persisted `transferSwitchInstalled` flag) before returning true; keep the no-asset case for legacy states only behind an explicit legacy flag.
- **Positive regression:** a generator with no transfer asset does not power critical load during an outage and the status names `buy_automation`.
- **Negative regression:** with the asset installed and fuelled, the same outage keeps load alive.

## MEX-02 - The export meter accrues while the grid is down (Medium)

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/power-system.ts#powerExportQuoteCents` has no grid check, and `#settlePowerExport` (630-665) refuses with `GRID_DOWN` but reports `exportMeterKwh: quote.exportableKwh`, leaving `exportedKwh`/the meter balance untouched. Settlement after restoration then credits all accumulated kWh, including outage-day generation that could not have been exported.
- **Why:** this is a meter-truth defect: during an outage the generated energy should serve the farm or be curtailed, not banked as exportable.
- **Fix:** zero the exportable quantity on outage days (accumulate only when `gridUp`), or explicitly cap the settlement quote by grid-up intervals.
- **Positive regression:** a 3-day outage produces zero added export kWh; after restoration only post-restoration surplus settles.
- **Negative regression:** with a live grid the quote and once-key settlement are unchanged.

## MEX-03 - The `power_export` lien branch may be unreachable (Low, unconfirmed)

- **Evidence class:** historical lead, not confirmed this session.
- **Where:** `src/farmbench/tools/registry/diversification.ts#powerExportLienBlock` maps collateral id `power_export` through `lienSaleGuard`, but no source path found in this pass pledges that id; energy-site ids are pledgeable.
- **Fix:** confirm the pledge writer (`recordCollateralPledge`) accepts `power_export`; if not, remove the dead id or add a pledge path for the meter.
- **Positive regression:** pledging the export meter blocks settlement.
- **Negative regression:** an unpledged meter settles.

## MEX-04 - Export/outage margin unproven (High, economic)

- **Evidence class:** committed-artifact (absence).
- **Where:** no export/outage attempt; mixed reference unprofitable on seeds 1-3.
- **Fix:** add a lens that prices outage losses and export credits on one seed.
- **Positive regression:** lens reports a negative or positive delta explicitly.
- **Negative regression:** no-outage arm unchanged.
