# Stage 3 — Boundary measurement

Does `measureToolBoundary` compare declared against exposed tools and detect an undeclared tool?

**Source-verified [S].** `src/farmbench/validity/capabilities.ts#measureToolBoundary:206-219` builds sets from `declaredTools`/`exposedTools`, computes sorted `undeclared = exposed - declared` and `missing = declared - exposed` (`:212-213`), and sets `declaredToolsOnly = undeclared.length === 0 && missing.length === 0` (`:215`). `#capabilityEnforcementReport:245-253` calls it only when both lists are supplied; otherwise it falls back to the legacy `declaredToolsOnly` boolean, defaulting `false`.

**Runtime probe [R]:** `capabilityEnforcementReport({declaredTools:['a'], exposedTools:['a','evil']})` → `declaredToolsOnly:false`, `pass:false`. `collectAutomatedValidityEvidence()` supplies both live lists, proving the real measurement path exists.

**What is broken [S].** `scripts/validity-gates.ts#runSelfCheck:205-207` calls `capabilityEnforcementReport({declaredToolsOnly:true})` — no lists — so the `capabilities` field printed by `--self-check` is the legacy stub path. Runtime probe showed that stub returns `pass:true` with `forbiddenCapabilities:[]`, `exposedSecrets:[]`. Although `release.v9` in the same output is measured (stage 5), two different V9 records coexist in one artifact; an operator reading `capabilities` sees a boolean that was never measured.

**Fix.** Remove the legacy boolean input from `capabilityEnforcementReport` in production callers; have `runSelfCheck` reuse `evidence.v9` from `collectAutomatedValidityEvidence()` instead of constructing a stub.
