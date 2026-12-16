# Stage 2 — Purchase

Question: is `buy_sensor` from `infoEconomyToolEntries` exposed, routed and a real cash debit under a fixed `--seed 1`?

## What works

- The entry is registered in the `observe` domain and dispatched by `src/farmbench/runner/dispatcher.ts#invokeTool`; the handler is `invoke` on the `buy_sensor` definition in `src/farmbench/tools/registry/info-economy.ts` (source-verified).
- It validates the sensor id against `SENSOR_CATALOG` (`UNKNOWN_ID` with the published list), refuses duplicate active units per sensor+scope (`DUPLICATE_SENSOR`), enforces `MAX_SENSORS = 40` against active units, refuses `INSUFFICIENT_FUNDS` (naming `borrow_operating_line`) and `NO_OPERATOR` above 16 owner hours (lines ~320–400).
- Cash is really debited: `payCash(state, costCents, 'Sensor purchase: <id>', 'equipment')` posts debit `equipment` / credit `cash` and recomputes `finance.cashCents` from the ledger (`src/farmbench/tools/registry/info-common.ts#payCash`). `equipment` is an asset account (`src/farmbench/engine/ledger.ts#CHART_OF_ACCOUNTS` line 70).

## What is broken or missing

- Nothing at purchase time. The debit is real, not notice-only.

## Evidence

- Source-verified: `info-economy.ts` buy_sensor handler; `info-common.ts#payCash`; `ledger.ts#CHART_OF_ACCOUNTS`.
