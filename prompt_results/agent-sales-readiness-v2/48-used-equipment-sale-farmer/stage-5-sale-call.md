# Stage 5 — Sale call

**Question.** Are `sell_machine` and `sellMachine` exposed/settled through the dispatcher with engine quote authoritative? **Verdict: WORKS, with a naming clarification.**

**Evidence legend.** `[SV]` = source-verified by direct read of the cited file/symbol and its live-caller chain. `[RP]` = fixed-seed `--seed 1` dispatcher probe — **not executed** in this audit. No live model provider was invoked.

**Verification boundary.** `bun` is not on PATH and `node_modules/.bin` plus several CLI modules return injected `Input/output error` in this environment, so no runtime season probe was run. Every finding is backed by a file/symbol pair plus its live-caller chain; no probe result is claimed.

- `[SV]` The dispatcher tool is `sell_machine` (`registry/machinery.ts:1493-1620`, registered at `registry.ts:181` via `machineryToolEntries` `:1627`). There is **no tool named `sellMachine`** — that is an engine helper (`src/farmbench/engine/equipment-acquisition.ts:83-104`) called by the tool at `registry/machinery.ts:1601-1603` with `cashAlreadyPosted:true` to avoid double cash.
- `[SV]` Quote is engine-derived: `machineSaleQuoteCents(machine, state.clock)` at `:1543`, then `auctionSettlement(grossCents)` at `:1544` nets 3% commission and flat transport; no caller price argument is read.
- `[SV]` Fallback schema for `sell_machine` admits only identity keys (`machineId`/`machine_id`), not price (`src/farmbench/tools/input-schema-fallbacks.json`, `sell_machine`).

**Finding (LOW).** Prompt/docs naming a `sellMachine` dispatcher route is stale; fix by documenting the helper/tool distinction.
