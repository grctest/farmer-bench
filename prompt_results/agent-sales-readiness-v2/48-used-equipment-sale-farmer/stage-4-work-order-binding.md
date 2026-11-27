# Stage 4 — Work-order binding

**Question.** Does `MACHINE_IN_USE` block a bound machine explicitly? **Verdict: REAL BLOCK.**

**Evidence legend.** `[SV]` = source-verified by direct read of the cited file/symbol and its live-caller chain. `[RP]` = fixed-seed `--seed 1` dispatcher probe — **not executed** in this audit. No live model provider was invoked.

**Verification boundary.** `bun` is not on PATH and `node_modules/.bin` plus several CLI modules return injected `Input/output error` in this environment, so no runtime season probe was run. Every finding is backed by a file/symbol pair plus its live-caller chain; no probe result is claimed.

- `[SV]` `sell_machine` calls `boundMachineIds(state.workOrders).includes(machineId)` and returns `MACHINE_IN_USE` before quoting (`registry/machinery.ts:1534-1540`). Cancel/delivered-machine path uses the same guard (`:1365-1371`).
- `[SV]` Auction listing/settlement also guard (`src/farmbench/tools/registry/machinery-auction.ts:50-52,157-163`), so a bound machine cannot escape via auction.
- `[SV]` `MACHINE_IN_USE` is in the canonical error vocabulary (`src/farmbench/tools/tool-codes.ts:329`).

No defect.
