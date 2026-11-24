# Stage 4 — Sale gates (v4)

**Intended behavior (lat.md).** Withdrawal, quarantine and reportable-standstill gates must hold on every raw-animal exit (`lat.md/compliance-trade.md#Food safety`).

**Works now (v3 PA-5 fixed).** Withdrawal length is label-derived: the treat action rejects a caller `withdrawalTicks` below the catalog minimum with `WITHDRAWAL_TOO_SHORT` (`src/farmbench/tools/livestock/registry-livestock-husbandry.ts:996-1017`) and stores `max(requested, precision.withdrawalTicks)` (`:1018-1021`). Quarantine blocks are live on both processor paths and `sell_product`; withdrawal checks return hard codes (`registry-livestock-depth.ts:245-260`, `src/farmbench/tools/registry/markets.ts:1398-1438`). Arrival standstill is enforced by `auction`/`processor_delivery` (`registry-livestock-depth.ts:223-237,451-465`).

**Broken / missing.** `send_to_processing`, the primary exit, still has no `arrivalStandstill` call (PA-3): the seed-1 probe sold a same-day feedlot purchase immediately while `auction` returned `STANDSTILL_BLOCK`. The certificate is still a movement record, not a sale gate (see movement-certificate audit MVC-1).

**Exact fix.** Add a single authoritative sale-gate helper (arrival + quarantine + withdrawal + certificate) and call it from every exit path with published codes.
