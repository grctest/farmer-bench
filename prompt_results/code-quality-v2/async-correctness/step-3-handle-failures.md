# Step 3 — Handle failures

Transport/HTTP failures and harness faults use typed errors at the classification seam, but provider evidence still records inline string conversions.

## Evidence

- **source-verified:** `src/farmbench/providers/types.ts#ProviderError`, `#classifyProviderError` (closed seven-value code set with retry hints) keep transport errors separate from farm-domain errors (`lat.md/error-model.md:25-31`). Harness faults flow through `HarnessError`/`harnessFaultFrom`.
- **source-verified:** `src/farmbench/providers/session.ts:284,401,442,452,639,695,713` still use `error instanceof Error ? error.message : String(error)` for transcript/telemetry evidence; `:848` uses `error instanceof Error ? error.message : 'INVALID_BATCH'` for a caught `invokeBatch` exception and emits `failureClass: 'agent_failure'`.
- **source-verified:** `src/farmbench/core/errors.ts:178` defines `errorMessage` as the audited extractor; `lat.md/error-model.md:53` says call sites never cast a caught value to `Error`.
- **runtime-probed:** `bun test tests/unit/providers/session-day-loop.test.ts` → 5 pass, 0 fail.

## Proposed work

Import `errorMessage` in `providers/session.ts` and replace the eight conversions (S2), including `:848` (use `errorMessage(error)` rather than the hard-coded fallback, preserving the `notify` shape). Keep the best-effort telemetry semantics and failure-class values; this is message normalization only.
