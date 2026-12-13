# Stage 8 - Settlement and evidence: does the value land, or is the mechanic cosmetic?

## What the docs intend

`lat.md/enterprise-economics.md#Energy lifecycle`: settlements use once keys (`energy-settlement:`, `biogas-settlement:`) and metered export settles once per meter credit sequence (`power-export-settlement:`); `settlePowerExport` requires a live grid.

## Source-traced settlement

1. Generation is metered at `settleEnergyContracts` (`diversified-enterprises.ts:855`): each site is due only when `lastSettledYearIndex !== clock.yearIndex` **and** no ledger once key `energySettlementOnceKey(site, yearIndex)` exists (`:867-874`). Contracted revenue is posted per site-year (`:930-947`).
2. Exported kWh is credited by `creditPowerExportMeter` (`power-system.ts:524-565`), which rounds the kWh and increments `exportCreditSequence`.
3. `settlePowerExport` (`power-system.ts:634`) computes the quote from state only, refuses while `!gridUp` (`GRID_DOWN`, `:661-671`), refuses a replay (`hasLedgerOnceKey` or same-year sequence guard, `:675-694`), and posts `cash` debit / `other_income` credit with the once key (`:705-718`). It then clears `exportMeterKwh`, accumulates `exportedKwh` and `exportCreditTotalCents`, and stamps `lastExportYearIndex`/`lastExportDay`/`lastExportSequence` (`:720-758`).

The value is a real ledger posting (cash and other income), which flows into net assets and therefore NAV; it is not a notice-only mechanic. Buyer standing is not touched by this path (no counterparty is involved).

## Fixed-seed evidence

The prompt asks for evidence from a `--seed 1` 365-day run. This batch is explicitly source-only: no app, dispatcher probe, or model provider was run, so no fixed-seed transcript is claimed here. The evidence above is the complete source path plus its live-caller chain; runtime behavior is **not re-probed**. A reproducible probe would be: `--seed 1`, convert one field with `convert_field_to_energy`, call `settle_energy_contracts`, then `sell_power_export`, and read `get_power_status` (`lastExportDay`, `exportCreditTotalCents`) plus the ledger memo `Net-metered power export`.

## Assessment

Settlement is once-keyed and replay-safe by source inspection. The residual risk is timing: `settle_energy_contracts` has no day gate in the engine (`diversified-enterprises.ts:867-874`), and the tool sums the full `ENERGY_SETTLEMENT_DAYS = 365` weather horizon regardless of the current day (`diversification.ts:270-284`), so an agent can settle a full year's metered energy on day 1 of a year. That is informational (F5): it does not double-pay, but it front-loads cash and the export meter.
