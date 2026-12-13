# Findings and fixes - metered-export-outage-lien farmer

Fixed setup: seed `42`, ruleset `realism_v1`, scenario "standard diversified farm", horizon 365 days. Runtime not re-probed; all findings are source-verified against current `src/farmbench`.

Counts: Critical 0, High 0, Medium 0, Low 3.

## MEX-01 (Low) - Transfer switch is optional for generator carry

- Evidence class: source-verified.
- Where: `src/farmbench/engine/power-system.ts#generatorUsable` (lines 147-155), `#installGenerator` (lines 477-521), `src/farmbench/engine/automation-assets.ts` (`generator_auto_transfer` install).
- Why: `installGenerator` always sets `autoTransfer: true`, and `generatorUsable` returns `true` when the automation asset list exists but holds no `generator_auto_transfer` asset (it only checks condition when one exists). A generator registered through `buy_infrastructure` therefore carries outage load without a live transfer-switch asset, while a farm that owns a worn transfer switch is blocked. The stage-3 requirement is that auto-transfer be a real asset, not a flag.
- Fix: derive `autoTransfer` in `installGenerator` from a serviced `generator_auto_transfer` asset (and from the infrastructure path only if it registers an equivalent switch), and make `generatorUsable` return `false` with an enabling tool when backup is claimed without one.
- Positive regression: registering a generator with no transfer-switch asset leaves `powerAvailable` false during an outage and pauses automation with an enabling tool.
- Negative regression: with a serviced transfer switch, the 3-day outage keeps cold chain and irrigation rules running while fuel posts.

## MEX-02 (Low) - Export meter accrues while the grid is down

- Evidence class: source-verified.
- Where: `src/farmbench/engine/power-system.ts#creditPowerExportMeter` (lines 524-565) versus `#settlePowerExport` grid check (lines 656-671); caller `src/farmbench/engine/diversified-enterprises.ts#settleEnergyContracts` (lines 1006-1011).
- Why: `settleEnergyContracts` credits the grid-export share to `exportMeterKwh` even when `power.gridUp` is false. Settlement is correctly refused during the outage, but the meter accumulates exportable kWh for a period in which no grid export was physically possible, and pays it after restoration. The prompt's stage-2 intent is that an outage pauses export.
- Fix: in `creditPowerExportMeter`, hold or skip credits while `power.gridUp === false` (or discount the export share by outage days at settlement), keeping the meter balance unchanged rather than silently accruing.
- Positive regression: settling energy contracts during a 3-day outage leaves the export meter unchanged; after restoration, only post-outage export settles.
- Negative regression: normal settlement with a live grid still credits and settles the export share once.

## MEX-03 (Low) - `power_export` lien branch is unreachable

- Evidence class: source-verified.
- Where: `src/farmbench/tools/registry/diversification.ts#powerExportLienBlock` (lines 82-95) versus `src/farmbench/engine/lender.ts#resolveCollateralValueCents` (lines 710-745).
- Why: the guard checks collateral id `power_export` plus each energy-site id, but `pledge_collateral` can only accept ids that resolve to a machine, structure or receipted lot. No structure, machine or lot has id `power_export`, so that branch can never be pledged; only converted energy-site structures can. The guard is not wrong, but its advertised meter collateral is dead.
- Fix: register the export meter as a pledgeable structure (or asset id) with a resale/NAV basis, or drop `power_export` from the guard and document that only site ids are pledgeable.
- Positive regression: pledging an energy site blocks both export tool names with `SALE_REQUIRES_LIEN_RELEASE`.
- Negative regression: an unpledged meter settles once.

## Prior M104 items

- M104-01 (caller `cause` persisted verbatim): current `reportGridOutage` normalizes `cause` against known storm/`power_outage`/`unspecified` ids and stores `unclassified` otherwise; not re-reported.
- M104-02: re-derived as MEX-01 above.
- M104-03 (notice ids keyed by array length): current pledge/release notices use `nextCreditSequence(funds['credit_request_seq'])`; not re-reported.
