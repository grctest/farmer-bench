# Stage 2 — Co-op

**Current state: works.**

`join_coop`, patronage cash split, `coopEquityValueCents`, `coop_capital_call`, `leave_coop` and failure write-down are registered and settle real cash/NAV. Direct and Night capital calls credit `equityCents` (`src/farmbench/tools/registry/finance.ts`; `src/farmbench/engine/coop-system.ts:93`), so NAV falls only by the 15% illiquidity haircut (CH-1 FIXED). Failure write-down clears the ledger asset and equity (`coop-system.ts:114-181`, CH-2 FIXED); scheduled calls are created and consumed at Night (CH-3 FIXED). Source-verified, runtime not re-probed.
