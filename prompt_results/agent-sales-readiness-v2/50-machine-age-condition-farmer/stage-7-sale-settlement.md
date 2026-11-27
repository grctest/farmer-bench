# Stage 7 — Sale settlement

**Question.** Is the engine quote authoritative and caller price rejected? **Verdict: WORKS.**

**Evidence legend.** `[SV]` = source-verified by direct read of the cited file/symbol and its live-caller chain. `[RP]` = fixed-seed `--seed 1` dispatcher probe — **not executed** in this audit. No live model provider was invoked.

**Verification boundary.** `bun` is not on PATH and `node_modules/.bin` plus several CLI modules return injected `Input/output error` in this environment, so no runtime season probe was run. Every finding is backed by a file/symbol pair plus its live-caller chain; no probe result is claimed.

- `[SV]` `sell_machine` (`src/farmbench/tools/registry/machinery.ts:1493`) computes `grossCents = machineSaleQuoteCents(machine, state.clock)` at `:1543` and `auctionSettlement` at `:1544`; it reads no caller price argument, and the fallback schema admits only `machineId` (`src/farmbench/tools/input-schema-fallbacks.json`, `sell_machine`).
- `[SV]` Gain/loss and cash are posted at `:1552-1599`; `sellMachine` removes the machine with `cashAlreadyPosted:true` (`equipment-acquisition.ts:97-103`; tool call at `:1601-1603`).

No defect.
