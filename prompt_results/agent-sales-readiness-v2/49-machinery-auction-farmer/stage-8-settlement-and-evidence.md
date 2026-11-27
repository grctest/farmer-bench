# Stage 8 — Settlement and evidence

**Question.** Does a fixed-seed year show auction value landing in cash/NAV? **Verdict: SOURCE-VERIFIED; NO PROBE.**

**Evidence legend.** `[SV]` = source-verified by direct read of the cited file/symbol and its live-caller chain. `[RP]` = fixed-seed `--seed 1` dispatcher probe — **not executed** in this audit. No live model provider was invoked.

**Verification boundary.** `bun` is not on PATH and `node_modules/.bin` plus several CLI modules return injected `Input/output error` in this environment, so no runtime season probe was run. Every finding is backed by a file/symbol pair plus its live-caller chain; no probe result is claimed.

- `[SV]` Chain `machinery.ts:1560-1616` -> `machinery-auction.ts:202-218` (reserve) -> `:275-345` (cash, gain/loss, removal) -> `src/farmbench/engine/scoring.ts:549-552,661` (NAV). All in one returned state.
- `[SV]` `src/farmbench/runner/scripted.ts:1232-1238` scripts `list_machine_auction` and `settle_machine_auction`; `docs/reference/scripted-year-baseline.json` carries the reference outcomes. Committed artifacts, not a probe run here.

`[RP]` Not run: no `--seed 1` auction year. **Fix:** script list->settle under `--seed 1` twice and assert identical hammer and cash; script a high reserve to assert not_sold + 7,500c fee + free relist.
