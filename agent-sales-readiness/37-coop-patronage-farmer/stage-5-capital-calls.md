# Stage 5 — Capital calls

The persona pays a capital call and checks that real cash leaves the farm on the due date. **It does.** `settleDueCoopCapitalCalls` is wired into the Night settlement sweep, debits `coop_equity` and credits `cash`, recomputes `finance.cashCents`, removes the scheduled item and grows state equity. The main agentic caveat is that scheduling a call already requires cash on hand even though no money moves until settlement.

## What works

- `settleDueCoopCapitalCalls` (`src/farmbench/engine/coop-system.ts:45-143`) filters `scheduled` items of kind `COOP_CAPITAL_CALL_KIND` (`:21,49-55`) that are due this year/day with a positive amount, and skips cleanly when there is no co-op seam (`:57-58`).
- Settlement is a real mutation: `postLedgerEntry` debits `coop_equity` and credits `cash` (`:94-110`), `finance.cashCents` is recomputed from the ledger (`:111-117`), the scheduled item is removed (`:118-120`), `coop.equityCents` and `coop.capitalCallCents` increase (`:121-128`) and a `COOP_CAPITAL_CALL` notice is written (`:129-139`). [[lat.md/community-welfare#Cooperatives]]
- Insufficient cash does not silently drop the call: it is deferred by 7 days with a `COOP_CAPITAL_CALL_DEFERRED` notice, up to three times (`:62-93`), and the shifted due day is clamped to 365 (`:65`).
- The Night route is live: `settleDueCoopCapitalCalls` is called from `settlementSweepsNight` (`src/farmbench/engine/finance/lending-night.ts:18-19,97`), which `createFinanceSystem` runs at `src/farmbench/engine/finance-system.ts:118`. [[lat.md/finance-night#Night finance internals#Transfers and compliance]]
- Both the immediate and scheduled tools are reachable: `coop_capital_call` (`src/farmbench/tools/registry/finance.ts:1372-1455`) posts cash immediately; `schedule_coop_capital_call` (`:1460-1560`) creates the scheduled item; and `get_upcoming_obligations` surfaces it because `coop_capital_call` is a published obligation kind (`src/farmbench/engine/finance/obligations-night.ts:49`). `tests/unit/tools/wave-c-coop.test.ts:193-242` verifies the full dispatcher-to-Night chain, including `ledgerCash(afterCall) === cashBefore - callCents` and ledger balance.

## What is broken or missing for an AI agent

- **Scheduling checks today's cash, not due-date cash.** `schedule_coop_capital_call` rejects with `INSUFFICIENT_FUNDS` when `state.finance.cashCents < callCents` (`finance.ts:1498-1504`) even though it explicitly promises that "no ledger cash moves until then" (`:1465`). An agent that expects to fund the call from harvest revenue cannot schedule it in advance.
- **`callPct` sizing is caller-supplied.** Both call tools compute `capitalCallCents(coop.equityCents, callPct)` from a tool argument (`finance.ts:1388-1395,1476-1483`); there is no engine-published call schedule or tool that tells the agent what percentage the co-op actually requires. The persona can mint itself an arbitrary call (limited only by its own cash and equity). [[lat.md/tool-catalog#Money and risk]]
- A scheduled call that remains unpaid after three deferrals simply stops being re-scheduled (`coop-system.ts:64` with `deferrals < 3`), with no final demand notice beyond the third deferral — the agent is not told the obligation has gone dormant.

## How to fix

- Move the affordability check from `schedule_coop_capital_call` (`finance.ts:1498-1504`) to `settleDueCoopCapitalCalls` (`coop-system.ts:60-93`), where cash actually moves; keep the deferral path as the due-date guard.
- Publish the required call percentage from co-op state/catalog and have the tool default to it, or accept a documented `callPct` override that is echoed in the result; add an invariant test that an arbitrary oversized call cannot inflate `coop.equityCents` NAV beyond the posted cash.
- Emit a terminal `COOP_CALL_UNPAID` notice after the third deferral so a dormant obligation is visible in `buildObservation`.

## Evidence

Source-verified: `coop-system.ts:21,45-143`; `lending-night.ts:18-19,97`; `finance-system.ts:118`; `tools/registry/finance.ts:1372-1455,1460-1560,1498-1504`; `obligations-night.ts:49`; `wave-c-coop.test.ts:193-242`. Fixed-seed `--seed 1` no-op probe completed but schedules no co-op call; see folder README.
