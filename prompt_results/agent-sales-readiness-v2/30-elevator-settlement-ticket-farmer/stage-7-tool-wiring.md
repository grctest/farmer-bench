# Stage 7 — Tool wiring

**Status: exposed, reachable, and settled through the dispatcher.**

`settle_elevator` is defined at `src/farmbench/tools/registry/logistics.ts:1290-2008` (`name` at `:1292`, `action:'settle_elevator'` at `:1294`, `phase:'M/A/E'` at `:1295`), exported in `logisticsToolEntries` (`:892`) and spread into the global registry (`tools/registry.ts:159`). The dispatcher reaches it by name through `invokeTool` (`runner/dispatcher.ts:832-915`).

Two branches matter to the agent:

- **No lot supplied** (`:1302-1317`): returns `PREVIEW_ONLY` with `calculator:true`, `previewOnly:true` and an explicit `reason:'no lot: no cash, ledger or inventory mutation'`. A caller-supplied `priceCentsPerBu` is used only in this preview; it never posts cash. This is correctly notice-only.
- **Lot supplied** (`:1319-2007`): derives a state-based replay key via `elevatorSettlementTicketId` (`engine/elevator.ts:1113-1133`), refuses duplicates with `ALREADY_SETTLED` (`:1335-1351`), enforces moisture and lien gates (`:1359-1380`), requires the lot to be at the elevator with `NOT_AT_ELEVATOR`/`enablingTool:'haul_load'` (`:1381-1418`), then posts cash and inventory through `sellSpotLot` (`:1764-1775`).

Caller-supplied `priceCentsPerBu`, `basisCentsPerBu` and `premiumCentsPerBu` are read at `:1466-1468` but only echoed in `ignoredArgs` (`:1951-1956`); the payable price is `realized.realizedPriceCentsPerBu` (`:1469`). That silent-ignore pattern is the same low-grade issue recorded in the spot-sale audit (F-05 there); it does not change cash.

**No wiring finding.** Source-verified, not runtime-probed.
