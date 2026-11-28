# Stage 7 — Tool wiring

Design intent: `tools#Tool registry` and `tools#Dispatcher sessions` require `settle_elevator` to be exposed, routed and settled rather than notice-only.

**Status: exposed, reachable, settled. (source-verified)**

`settle_elevator` is defined at `src/farmbench/tools/registry/logistics.ts:1292` (`action:'settle_elevator'`, `phase:'M/A/E'`), exported in `logisticsToolEntries` (`:892`) and the global registry (`tools/registry.ts:159`); the dispatcher reaches it by name (`runner/dispatcher.ts`).

Two branches: no lot supplied (`:1302-1317`) returns `PREVIEW_ONLY` with `calculator:true` and an explicit "no mutation" reason — correctly notice-only; lot supplied (`:1319-2007`) derives a replay key (`engine/elevator.ts:1113-1133`), refuses duplicates with `ALREADY_SETTLED` (`:1335-1351`), enforces moisture/lien gates (`:1359-1380`), requires the lot at the elevator with `NOT_AT_ELEVATOR`/`enablingTool:'haul_load'` (`:1381-1418`), then posts cash/inventory via `sellSpotLot` (`:1764-1775`).

**Finding (low, source-verified):** caller `priceCentsPerBu`, `basisCentsPerBu`, `premiumCentsPerBu` are read (`:1466-1468`) but only echoed in `ignoredArgs` (`:1951-1956`); payable price is `realized.realizedPriceCentsPerBu` (`:1469`). Cash is safe, but there is no `INVALID_SALE` signal. Fix: hard-reject those keys when a lot is supplied while keeping the no-lot preview calculator.

Live chain: registry → `settle_elevator` (`:1292`) → gates → `sellSpotLot` (`:1764`) → ticket (`:1838`) → reconciliation (`:1847`).
