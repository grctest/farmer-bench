# Stage 8 - Evidence and settlement

Question: does a stub V9 record get rejected and a real boundary breach block release, or is V9 cosmetic?

## Assessment

**Stub rejected.** `capabilityEnforcementReport` ignores a supplied `declaredToolsOnly: true` and fails unless `measureToolBoundary` was fed both live arrays (`src/farmbench/validity/capabilities.ts:327-337`), and `evaluateSecurity` additionally requires a production verifier that recomputes the boundary and finds it clean (`src/farmbench/validity/gates.ts:930-953`). A stub evidence record with a clean verifier still passes only because the *real* recomputation passed - which is the intended semantics.

**Boundary breach blocks.** If `exportToolSchemas()` exposes a tool absent from `providerVisibleTools()`, `measureToolBoundary` reports it as `undeclared`, `declaredToolsOnly` is false, `pass` is false, and V9 fails in both the supplied record and the recomputed one. A non-zero `validity:gates --collect` result makes the collection non-publishable (`scripts/validity-gates.ts:665-667`) and the release aborts (`scripts/release.ts:290-299`).

**Not cosmetic, but incomplete.** The secret half is vacuous without `--secret` input (stage 4) and seed disclosure never reaches a release (stage 6), so the lens's "and can fail a release" is only partly true.

## Fix

Feed real secret values and public artifacts into the V9 scan, and add disclosure evidence to the release path.

Runtime: not re-probed; no stub or breach was executed.
