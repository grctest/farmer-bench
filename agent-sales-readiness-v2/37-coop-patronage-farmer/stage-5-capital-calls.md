# Stage 5 — Capital calls

A due capital call must remove real cash on the due date, add member equity and reconcile the ledger — not merely log a notice. Current source does all three, with a bounded deferral when cash is short.

## What works

- `settleDueCoopCapitalCalls` (`src/farmbench/engine/coop-system.ts:56-154`) filters `state.scheduled` for `kind === COOP_CAPITAL_CALL_KIND`, due year/day and a positive amount (`:60-66`), and is invoked by `settlementSweepsNight` (`src/farmbench/engine/finance/lending-night.ts:97-98`) composed at `finance-system.ts:137`.
- Settlement posts a balanced `coop_equity` debit / `cash` credit and rebuilds `finance.cashCents` from the ledger (`:105-128`), removes the scheduled item (`:129-131`) and increments both state `equityCents` and `capitalCallCents` (`:132-139`), with a `COOP_CAPITAL_CALL` notice (`:140-150`). [[lat.md/finance#Credit and debt]]
- Insufficient cash no longer blocks the call silently: up to three 7-day deferrals are written back to `scheduled` with a `COOP_CAPITAL_CALL_DEFERRED` notice (`:73-104`).
- `schedule_coop_capital_call` (`src/farmbench/tools/registry/finance.ts:1368+`) is exposed through `financeToolEntries` (`registry.ts:146`; `finance.ts:152`), and `coop_capital_call` (`:1280+`) demonstrates the same ledger-membership posting immediately.

## What is broken or missing for an AI agent

- The deferral logic uses `state.finance.cashCents` at settlement time, which is correct, but `schedule_coop_capital_call` still checks affordability when scheduling (`finance.ts:1368+`), so a forward-funded call can be refused before the due date even though deferral would be available later.
- The call's `amountCents` is caller-supplied at scheduling; `capitalCallCents(equityCents, callPct)` (`src/farmbench/engine/coop.ts:79-87`) is a published calculator with no production caller, so there is no engine check that a call is proportional to standing equity.
- No read surfaces due calls beyond the `capitalCallCents` aggregate in `get_coop_status` (`observe.ts:1238`); the scheduled item itself is visible only through scheduler tools.

## How to fix

1. Move affordability from scheduling to settlement (the deferral path already handles it) and echo `dueDay`/`amountCents` in `get_coop_status`.
2. Bind scheduled call amounts to `capitalCallCents(state.coop.equityCents, publishedPct)` and retire or wire the dead helper.
3. Add a seeded test that a day-N call reduces `cashCents` by exactly `amountCents` and raises NAV equity accordingly. [[lat.md/validity#Validity#Nightly harness]]

## Evidence

`coop-system.ts:32,56-154,60-66,73-104,105-150`; `lending-night.ts:97-98`; `finance-system.ts:137`; `coop.ts:79-87`; `finance.ts (tools):1280,1368+`; `observe.ts (tools):1238`. Source-verified; probe unavailable. [[lat.md/finance#Credit and debt]]
