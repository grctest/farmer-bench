# Step 3 — Normalize unknowns

`errorMessage` is now used broadly across the tool registry, but 36 inline caught-value conversions remain — including the highest-impact evidence-producing sites.

## Evidence

- **source-verified:** `src/farmbench/core/errors.ts:178` defines `errorMessage(error: unknown): string`; `harnessFaultFrom` (`:183`) and `classifyToolError` (`tools/tool-codes.ts:942`) use it.
- **source-verified:** 40+ `src/` call sites already import it (e.g. `catalog/validate.ts:58`, `runner/dispatcher.ts:1521`, `tools/registry/finance.ts:332,359,395,425,1130`), so the pattern is established.
- **source-verified:** 36 sites still inline `error instanceof Error ? error.message : String(error)`. Priority examples: `src/farmbench/season/orchestration.ts:290,377,531` (harness-failure evidence) and `src/farmbench/providers/session.ts:284,401,442,452,639,695,713,848` (transcript/telemetry evidence). `session.ts:848` uses the hard-coded fallback `'INVALID_BATCH'` rather than a normalized string.
- **source-verified:** `lat.md/error-model.md:53` calls `errorMessage` the single audited `unknown`-to-`string` extraction; `lat.md/code-quality-improvements.md:12` claims every caught value is normalized. Both statements are currently stronger than the code.

## Proposed work

Import `errorMessage` in the listed files and replace the inline ternaries, starting with `season/orchestration.ts` and `providers/session.ts`. Semantics are identical for `Error` and non-`Error` values today, so no test expectation changes. See Y2 in [findings-and-fixes.md](findings-and-fixes.md); the same work is tracked by error-model E1 and async S2.
