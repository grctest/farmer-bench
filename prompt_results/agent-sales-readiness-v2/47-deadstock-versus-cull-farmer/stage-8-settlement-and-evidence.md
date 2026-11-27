# Stage 8 — Settlement and evidence

**Question.** Does a fixed-seed 365-day year show value landing in cash/NAV/standing? **Verdict: SOURCE-VERIFIED; NO PROBE.**

**Evidence legend.** `[SV]` = source-verified by direct read of the cited file/symbol and its live-caller chain. `[RP]` = fixed-seed `--seed 1` dispatcher probe — **not executed** in this audit. No live model provider was invoked.

**Verification boundary.** `bun` is not on PATH and `node_modules/.bin` plus several CLI modules return injected `Input/output error` in this environment, so no runtime season probe was run. Every finding is backed by a file/symbol pair plus its live-caller chain; no probe result is claimed.

- `[SV]` Cull cash chain: `registry-livestock.ts:2332-2340` -> ledger `:2344-2363` -> cash recompute `:2390` -> herd value `:2364-2371` -> reputation `:2384-2396`. Deadstock cannot reach it (stage 7).
- `[SV]` Disposal cash chain: `animal-care.ts:643-664` `payCost` outflows (renderer/compost/late fine), never `livestock_sales`.
- `[SV]` `docs/reference/scripted-year-baseline.json:211-224` has a `livestock_cull_auction` scenario; `:1322-1328` carries a `47-deadstock-versus-cull-farmer` lens (`deltaCents: 605000`, `pass: true`) with a control hash distinct from lens 45 — a committed artifact, not a probe here.

`[RP]` Not run: no `--seed 1` year, no observed cash delta. **Fix:** run a scripted year that disposes one death and sells one live cull, asserting deadstock produces only cost ledger lines and the cull produces `livestock_sales` plus standing.
