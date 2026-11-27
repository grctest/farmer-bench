# Stage 8 — Settlement and evidence

**Question.** Does a fixed-seed 365-day year show value landing in cash/NAV? **Verdict: SOURCE-VERIFIED; NO PROBE.**

**Evidence legend.** `[SV]` = source-verified by direct read of the cited file/symbol and its live-caller chain. `[RP]` = fixed-seed `--seed 1` dispatcher probe — **not executed** in this audit. No live model provider was invoked.

**Verification boundary.** `bun` is not on PATH and `node_modules/.bin` plus several CLI modules return injected `Input/output error` in this environment, so no runtime season probe was run. Every finding is backed by a file/symbol pair plus its live-caller chain; no probe result is claimed.

- `[SV]` Chain: `registry/machinery.ts:1543-1545` (quote/settlement) -> `:1552-1599` (ledger) -> `equipment-acquisition.ts:89-103` (removal) -> `scoring.ts:549-552,661` (NAV). All in one returned state and therefore carried across phases of a 365-day run.
- `[SV]` `src/farmbench/runner/scripted.ts` and `docs/reference/scripted-year-baseline.json` contain machinery sale scenarios, but they are committed artifacts, not evidence from a probe here.

`[RP]` Not run: no `--seed 1` dispatcher probe (no `bun`, unreadable `node_modules/.bin`, injected EIO). **Fix:** on a healthy host, script buy -> repair -> `sell_machine` under `--seed 1` and assert cash, `other_income`/`equipment_disposal_loss`, and machinery NAV delta.
