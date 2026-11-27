# Stage 8 — Settlement and evidence

**Question.** Does a fixed-seed year show repair spend recovered in cash/NAV? **Verdict: SOURCE-VERIFIED; NO PROBE.**

**Evidence legend.** `[SV]` = source-verified by direct read of the cited file/symbol and its live-caller chain. `[RP]` = fixed-seed `--seed 1` dispatcher probe — **not executed** in this audit. No live model provider was invoked.

**Verification boundary.** `bun` is not on PATH and `node_modules/.bin` plus several CLI modules return injected `Input/output error` in this environment, so no runtime season probe was run. Every finding is backed by a file/symbol pair plus its live-caller chain; no probe result is claimed.

- `[SV]` Chain: repair write (`machinery.ts:366` -> `withRecomputedResale` `:453-466`) -> NAV sum (`scoring.ts:549-552,661`) -> engine quote (`registry/machinery.ts:1543`) -> settlement/removal (`:1544-1606`). All in one returned state.
- `[SV]` `docs/reference/scripted-year-baseline.json:1331-1337` has a `48-used-equipment-sale-farmer` lens and a machinery scenario; these are committed artifacts, not a probe here.

`[RP]` Not run: no `--seed 1` repair-resale year. **Fix:** script buy -> repair -> `sell_machine`, asserting that condition gain increases `machine.resaleValueCents`, the machinery NAV bucket, and final cash.
