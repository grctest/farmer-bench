# Stage 8 - Settlement and evidence

- Status: **works** for metered export; **no receivable** for standalone surplus.
- Probe convention: `--seed 1`; no dispatcher run executed (source-verified only).
- Symbols inspected: `settlePowerExport` ledger posting, `powerExportSettlementOnceKey` (619), `src/farmbench/engine/scoring.ts#computeNav` (margin bucket via `futuresMarginAssetCents`, receivables via ledger).

## What works

- Metered export settles to cash exactly once (once key on year and sequence), and the export meter keeps any unsettled balance across outages (`GRID_DOWN` returns without clearing).
- Over a fixed-seed 365-day year with a converted energy site, export share accrues on the meter at each annual energy settlement and can be cashed; the ledger and NAV move accordingly.
- Without an energy site, the standalone surplus path leaves the ledger flat: the mechanic is a readout only.

## What is broken

The standalone path is cosmetic (stage 6), and the misleading `enablingTool` makes it look otherwise.

## Fix

See F54-1.
