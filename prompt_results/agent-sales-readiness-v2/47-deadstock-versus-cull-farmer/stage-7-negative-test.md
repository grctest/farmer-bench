# Stage 7 — Negative test

**Question.** Does selling deadstock post cash — and is the failure explicit? **Verdict: EXPLICIT REJECTION, NO CASH (source-verified).**

**Evidence legend.** `[SV]` = source-verified by direct read of the cited file/symbol and its live-caller chain. `[RP]` = fixed-seed `--seed 1` dispatcher probe — **not executed** in this audit. No live model provider was invoked.

**Verification boundary.** `bun` is not on PATH and `node_modules/.bin` plus several CLI modules return injected `Input/output error` in this environment, so no runtime season probe was run. Every finding is backed by a file/symbol pair plus its live-caller chain; no probe result is claimed.

- `[SV]` `livestockSaleGate` returns `allowed:false`, `code:'DEADSTOCK_NOT_SALEABLE'` with `blockedIds` when any scoped individual is dead (`livestock-sale-gate.ts:380-397`). `sellLivestock` returns that block via `liveHeadSaleGateBlock` at `registry-livestock.ts:2252-2253`, before the ledger at `:2344`.
- `[SV]` `sellLivestock` also has a direct dead-id guard returning `DEADSTOCK_REJECTION_CODE` with `domainCode:'DEADSTOCK_NOT_SALEABLE'` and reason "deadstock must be disposed of, not sold" (`:2268-2289`).
- `[SV]` `cull_livestock` inherits the same gate (`animal-care.ts:899-901`). Neither path reaches `postLedgerEntry`, so no cash is posted.

`[RP]` This is a source-verified negative test, **not** a runtime probe; no `--seed 1` dispatcher call was run.

**Finding (MEDIUM).** Two different rejection codes for the same condition (`DEADSTOCK_NOT_SALEABLE` vs `DEADSTOCK_REJECTION_CODE`, `livestock-sale-gate.ts:391` vs `registry-livestock.ts:2281,2102`) make agent-side error handling brittle. **Fix:** return one canonical code and put the alias in `data.domainCode`.
