# Stage 8 — Settlement and evidence

**Question.** Does a fixed-seed 365-day year show value landing in cash/receivables/NAV/standing? **Verdict: SOURCE-VERIFIED; NO RUNTIME PROBE.**

**Evidence legend.** `[SV]` = source-verified by direct read of the cited file/symbol and its live-caller chain. `[RP]` = fixed-seed `--seed 1` dispatcher probe — **not executed** in this audit. No live model provider was invoked.

**Verification boundary.** `bun` is not on PATH and `node_modules/.bin` plus several CLI modules return injected `Input/output error` in this environment, so no runtime season probe was run. Every finding is backed by a file/symbol pair plus its live-caller chain; no probe result is claimed.

- `[SV]` Chain `registry-livestock.ts:2332-2340` -> `:2344-2363` (ledger) -> `:2390` (cash) -> `:2364-2371` (herd value) -> `:2384-2396` (standing), all in one returned state.
- `[SV]` `docs/reference/scripted-year-baseline.json:211-224` has a `livestock_cull_auction` scenario invoking `cull_livestock`; `:1304-1310` carries a `45-cull-cow-sale-farmer` counterfactual lens (`deltaCents: 418333`, `pass: true`). These are committed artifacts, not a probe run here.
- `[SV]` Lens 45 and 46 entries (`:1304-1319`) are identical in delta and hashes, so the artifact does not distinguish this lens.

`[RP]` **Not run:** no `--seed 1` dispatcher year and no cash/NAV delta measured; `bun` absent, `node_modules/.bin` unreadable, CLI modules return injected EIO. No probe result claimed. **Fix:** on a healthy host run `bun run farmbench smoke --seed 1` and diff cash/livestock_sales/herd value/standing.
