# Stage 5 - Capital calls

**Question:** does `settleDueCoopCapitalCalls` remove real cash on the due date?

**Answer:** yes, when the member is still a member. Departure and the year boundary leave gaps.

## What works (source-verified)

- The engine issues one call per crop year on day 30 if equity is positive, using `coopCapitalCallTerms` (10% of equity, due after the 14-day notice) and a year-keyed guard (`src/farmbench/engine/coop-system.ts:91-140`; `COOP_CAPITAL_CALL_ISSUE_DAY = 30`, `COOP_CAPITAL_CALL_PCT = 0.1` in `src/farmbench/engine/coop.ts:32-38`).
- `settleDueCoopCapitalCalls` (`coop-system.ts:341-466`) posts `coop_equity` debit / `cash` credit for the call, increments `coop.equityCents` and `capitalCallCents`, removes the scheduled item and emits a notice. Cash really falls; NAV falls by the haircut share of the added equity (the 15% haircut makes the NAV gain 85% of the cash paid).
- If cash is short, the call is deferred seven days, capped at `COOP_CALL_DEFERRAL_CAP = 3`, then defaulted by `settleOverdueCoopCalls` through `applyCoopCallDefault` (`:195-299`), which writes down equity, records debt, lowers standing and reputation.
- The manual tools `coop_capital_call` and `schedule_coop_capital_call` are exposed and reject/echo caller `callPct`/dates (`src/farmbench/tools/registry/finance.ts:2099-2368`).
- Call settlement is part of the Night lending pass (`src/farmbench/engine/finance/lending-night.ts:118-121`).

## What is broken or missing for an agent

### C37-02 - Departure leaves the membership record active for calls

`leave_coop` sets equity to 0 and shares to 0 but keeps `extendedSystems.coop` (`finance.ts:2446-2462`). `settleDueCoopCapitalCalls` and `coop_capital_call` only check `coop !== undefined` (`coop-system.ts:353-354`, `finance.ts:2120-2127`), so an outstanding call can still be charged to a departed member, and paying it revives equity in a co-op the agent has left.

**Fix:** on departure, cancel or settle outstanding calls (or refuse departure while one is outstanding), and gate call settlement on shares > 0.

### C37-03 - Defaulted call debt is stranded across a year boundary

`applyCoopCallDefault` writes the unpaid amount to `coopCallDebtKey(clock.yearIndex)` (`coop-system.ts:185-188`, `:233-238`). `pay_coop_call` reads only `coopCallDebtKey(state.clock.yearIndex)` (`finance.ts:2496-2500`), and `coopDefaultExposure` does the same (`coop-system.ts:311-337`). If the debt is not paid before the year rolls, it becomes invisible and unpayable, even though the standing penalty was applied.

**Fix:** enumerate all `coop_call_default_cents:*` keys, expose them, and let `pay_coop_call` settle a chosen year (or roll the debt forward).

## Evidence

- Source symbols: `settleDueCoopCapitalCalls`, `applyCoopCallDefault`, `pay_coop_call`, `scheduleEngineCoopCapitalCall`.
- Live-caller chain: Night -> `lending-night.ts:118-121` -> `settleDueCoopCapitalCalls` (`coop-system.ts:341`) -> ledger (`:417-433`).
- No dispatcher probe was run.
