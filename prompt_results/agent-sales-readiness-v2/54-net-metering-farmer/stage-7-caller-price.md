# Stage 7 - Caller price

- Status: **works**.
- Probe convention: `--seed 1`; no dispatcher run executed (source-verified only).
- Symbols inspected: `src/farmbench/tools/registry/diversification.ts#settlePowerExportTool` (98-143), `power-system.ts#powerExportQuoteCents` (596).

## What works

The export tool never reads a caller price or quantity: `priceCents`, `tariffCentsPerKwh` and `exportKwh` are filtered into `ignoredArgs` (`diversification.ts:105-107`) and returned in the result data. The tariff and exportable kWh come from `powerExportQuoteCents(state)` - catalog tariff and persisted meter balance. A replay is a no-op through the once key.

## What is broken

No defect. The only caller-controlled surface is choosing *when* to settle, which is legitimate.

## Fix

None.
