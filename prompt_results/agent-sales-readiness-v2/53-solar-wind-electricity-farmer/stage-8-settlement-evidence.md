# Stage 8 - Settlement and evidence

- Status: **works** (not cosmetic).
- Probe convention: `--seed 1`; no dispatcher run executed (source-verified only).
- Symbols inspected: `settleEnergyContracts` ledger block, `creditPowerExportMeter`, `power-system.ts#settlePowerExport`, `scoring.ts#computeNav`.

## What works

- Contracted energy revenue reaches `cash` through a balanced posting, and export energy reaches the export meter and then cash through a second once-keyed settlement. Both are auditable in the ledger.
- The structure contributes NAV (60% resale) while the decommission payable reduces obligations, so terminal NAV reflects both sides.
- Over one 365-day year an agent can convert, settle at least once per site, sell export and retire, with each step keyed against replay - a real value flow.

## What is broken

No settlement defect beyond stages 5 and 7: the full-season payout on a newly installed site and the structure-sale bypass both make the value flow richer than the modelled asset justifies.

## Fix

See F53-1 and F53-2.
