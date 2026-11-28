# Findings and fixes — error-model consistency (current source)

Severity-ranked proposals only. No repository file was changed. Resolved items are listed at the end.

## E4 — HIGH — aggregate and test gates are red, so error-model claims are not machine-enforced end to end

**Evidence (runtime-probed):** `bun run check` EXIT=1 at `file-size` (12 files grew past baselines); `bun run cycles` EXIT=1 (71-module SCC); `bun run arch`/`orphans` EXIT=1 (`call-vet.ts`); `bun test` timed out at 900 s with 23 failures. Targeted `tests/unit/core/errors.test.ts` is green (4 pass). `lat.md/code-quality-improvements.md:33` now records the red gates honestly.

**Exact fix:** resolve the size ratchets and source regressions owned by the architecture/validation audits, then re-run `bun run check`. Do not relax an error-model test or status mapping to reach green.

## E1 — MEDIUM — `errorMessage` bypassed at 36 evidence-producing sites

**Evidence (source-verified):** `src/farmbench/core/errors.ts:178` defines the single audited extractor, already used at 40+ sites, but `error instanceof Error ? error.message : String(error)` remains at 36 sites. Highest impact: `src/farmbench/season/orchestration.ts:290,377,531` (harness-failure progress/manifest evidence) and `src/farmbench/providers/session.ts:284,401,442,452,639,695,713,848` (transcript/telemetry evidence; `:848` hard-codes `'INVALID_BATCH'` as the non-`Error` fallback). `lat.md/error-model.md:53` and `lat.md/code-quality-improvements.md:12` claim universal normalization.

**Exact fix:** import `errorMessage` from `../core/errors.ts` (adjust path depth) and replace each inline ternary, prioritizing orchestration and session. At `session.ts:848` use `errorMessage(error)` while preserving the `notify` envelope shape and `failureClass`. Add a `tests/unit/core/errors.test.ts` case for `errorMessage({})` and `errorMessage('x')`. Behavior is unchanged for `Error` and non-`Error` values.

## E2 — LOW — rolled-back batches reuse `VALIDATION_ERROR` with a data marker

**Evidence (source-verified):** `src/farmbench/runner/dispatcher.ts:1727-1739` maps earlier successful envelopes of a failed batch to `ok: false`, `status: 'rejected'`, `code: 'VALIDATION_ERROR'`, with `data.reason: 'ROLLED_BACK'` and `rolledBack: true`. No dedicated canonical code exists. This is a deliberate use of an existing code rather than the previously proposed new one.

**Exact fix:** optional only. If callers must distinguish rollback from an ordinary validation rejection, register `BATCH_ROLLED_BACK` in `CANONICAL_TOOL_ERROR_CODES` and `ERROR_CODES` and use it at `:1732`; that alters agent-visible status mapping and requires operator sign-off. Otherwise document the `data.reason` marker and keep the current behavior.

## Resolved since the previous audit

- **MEDIUM — docs claim all gates green:** **resolved**. `lat.md/code-quality-improvements.md:33` now records the red `file-size` and `cycles` gates.
- **LOW — rolled-back batch returns `ok: true` envelopes for reverted calls:** **resolved in source**. `dispatcher.ts:1729-1739` flips those envelopes to `ok: false`/`rejected` with a rollback marker, and idempotency entries are only cached on fully successful batches (`:1715-1718`).
- **LOW — provider/domain error namespaces separate:** confirmed deliberate; merging would change agent-visible status mapping. No change.
- **Handler result codes loose until dispatcher:** confirmed deliberate and audited (`requireToolResultCode`, `isKnownToolCode`); no change.
