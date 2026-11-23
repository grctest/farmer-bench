# Stage 7 — Settlement

The fourteen-day receivable must convert to real cash. `settleDueProcessing` does exactly that on the night path: a seed-1 direct probe posted a 776-cent day-15 receivable at send, and on day 16 the ledger showed a 776-cent `receivables` credit with the scheduled item consumed. Settlement is genuine balance mutation, not cosmetic. The remaining gap is rescheduling: the only advertised reschedule tool is a phantom with no registration.

## What works

- `settleDueProcessing` (`src/farmbench/engine/market-system.ts:641-661`) filters due `kind:'processing'` scheduled items across year boundaries (`:642-648`) and same-year by day (`:650-659`), calling `settleProcessingItems` (`:664-701`), which posts a balanced `cash`/`receivables` entry (`:673-685`) and refreshes `finance.cashCents` from the ledger (`:686-693`) before removing the item (`:695-698`). [[lat.md/finance-night]]
- It is wired to the real night path: `createMarketSystem` calls it when `clock.phase === 'night'` (`market-system.ts:184-185`); the markets system is part of `createStandardSystems` (`systems.ts:181`) and `CANONICAL_SYSTEM_ORDER` (`tick.ts:29`), so every standard 365-day run executes it.
- The 14-day lag is real: `send_to_processing` defaults `pickupDay` to `state.clock.day + 14` (`markets.ts:1378-1382`) and the item `dueDay` is the booked slot day (`:1563-1570`). The `sell_product` processor channel uses the dedicated `processorPickupFromSale` helper (`livestock-processing.ts:35-56`, `registry-livestock-sales.ts:690-703`), which also defaults to +14 days. [[lat.md/tool-plumbing#Tool plumbing#Livestock sales and processing]]

## What is broken or missing for an AI agent

- **F-04 — phantom reschedule tool.** `reschedule_processing_pickup` exists in `input-schema-fallbacks.json` with `pickupDay`/`scheduledItemId` args but has no tool registration or handler anywhere in `src/`; `invokeToolCore` resolves tools via `findTool` (`dispatcher.ts:937-964`), so calling it returns `UNKNOWN_TOOL`. The send tool's own description invites timing the pickup "around a forecast" (`markets.ts:1366`), but once booked the agent cannot move the receivable.
- The two 14-day paths build the receivable differently: `send_to_processing` constructs the item inline (`markets.ts:1564-1574`, wrapping `dueDay` with `>365 ? -365`), while `processorPickupFromSale` uses modulo arithmetic (`livestock-processing.ts:45-55`). A duplicate or divergent helper (F-10) means the same "14-day" contract has two implementations to keep in sync.
- Settlement is night-only (`market-system.ts:184`); the 3-day deadline window (`observe.ts:48`) means the agent sees the due receivable late, and a `scheduledDeadline` carries no `enablingTool` (`observe.ts:2399-2413`), so there is no "collect now" affordance even though collection is automatic.

## How to fix

- Either implement `reschedule_processing_pickup` (validate the new day against slot capacity, update `item.dueDay`/`dueYearIndex`, re-key usage) or delete it from the fallback schema; regenerate `input-schema-fallbacks.json` and add its absence/presence test. [[lat.md/tool-domains#Schema fallbacks]]
- Route both paths through `processorPickupFromSale` so year/due-day math has one owner.
- Add a `processing` deadline `enablingTool` (or an explicit read of outstanding receivables) so the agent can observe settlement progress; keep automatic cash posting.

## Evidence

Source-verified: `market-system.ts:184-185,641-701`; `systems.ts:181`; `tick.ts:29`; `markets.ts:1378-1382,1564-1574`; `livestock-processing.ts:35-56`; `registry-livestock-sales.ts:690-703`; `input-schema-fallbacks.json` (`reschedule_processing_pickup` present only there); `dispatcher.ts:937-964`; `observe.ts:48,2399-2413`. Seed-1 probe: at send `receivables.debitsCents 776`, `scheduled 1`; day 15 still `scheduled 1`, `receivables.creditsCents 0`; day 16 `receivables.creditsCents 776`, `scheduled 0` — settlement into cash confirmed. [[lat.md/finance#Night settlement]]
