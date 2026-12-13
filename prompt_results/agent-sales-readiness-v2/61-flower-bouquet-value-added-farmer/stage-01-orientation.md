# Stage 1 - Orientation: lines, raw lots, output lots, grades, shelf life, sale tool

## Probe

Command (not run in this source-only batch): `bun run farmbench smoke --seed 1`, then a dispatcher session calling `get_enterprise_status`, `get_inventory` and `get_market_channels` after one bouquet batch. Seed 1. No observed ledger delta is claimed.

## Source inspected

- Line catalogue and status: `value-added-processing.ts#PROCESSING_LINES` (`:56-195`), `buildProcessingLine`, and the line/status readouts in `tools/registry/value-added-processing.ts`.
- Finished lot shape: `InventoryLotState` output carries `productId: processed_<kind>`, `unit: kg`, `valueCents`, inherited `grade` and `storageQuality` (`value-added-processing.ts:936-960`).
- Batch shelf life: `ProcessingBatchState.shelfLifeDays` (`:483-520`), set at `:900-905` from the line profile plus the packaging bonus.
- Sale outlet: `sell_product` description names processed_* goods (`tools/registry/markets.ts:895-915`), and `sell_direct` accepts finished goods through `finishedGoodPriceCentsPerKg` (`market-channels.ts:514`).
- Observation: `buildObservation` exposes inventory, lines and market channels through the sales/enterprise views; the finished-good sale is listed with its enabling tool in `profit-opportunities.ts`.

## Assessment

Works: the agent can see installed lines, raw flower lots, finished lots with inherited grade, batch shelf life through the batch/status readouts, and the sale tool. No finding.

Runtime: not re-probed.
