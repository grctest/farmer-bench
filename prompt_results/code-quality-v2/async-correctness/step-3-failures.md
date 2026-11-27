# Step 3 — Handle failures

Map transport/HTTP failures to `ProviderError`/`classifyProviderError` and harness faults to `HarnessError`.

## Source-verified mapping

- `src/farmbench/providers/types.ts:45-54` closed `ProviderErrorCode`; `:56-80` `ProviderError` with `retryable`, `retryAfterMs` clamped to a non-negative rounded integer; `:132-215` `classifyProviderError` maps 401/403→AUTH (non-retryable), 404→MODEL_NOT_FOUND, 429→RATE_LIMIT (retryable), 408/504→TIMEOUT (retryable), 400 with context text→CONTEXT_OVERFLOW, then text patterns, then UNKNOWN.
- `src/farmbench/providers/session.ts:645-790` composes aborts, classifies each caught attempt failure, records a `TranscriptEntry`, decides retryability, and returns explicit `interrupted` / `provider_failure` outcomes. Operator abort wins over retry (`:779-781`).
- `src/farmbench/runner/failure-classification.ts#classifyFailure` folds harness/provider/agent evidence into attempt classes (`lat.md/runner-internals.md:33-37`); `core/errors.ts:206-216` `HarnessError` and `:183-203` bounded fault records are the harness side.

## Source-verified gaps (low)

- `src/farmbench/providers/session.ts:639` — telemetry failure message uses `error instanceof Error ? error.message : String(error)` rather than `errorMessage`; `:848` uses `error instanceof Error ? error.message : 'INVALID_BATCH'` for a batch exception and labels the notify as `failureClass: 'agent_failure'`. `:401,442,452,695,713` repeat the inline ternary. All produce non-`undefined` strings today, so no observed misclassification; the concern is the same audited-extractor drift described in the error-model audit (F2 here).
- Telemetry persistence is explicitly best-effort (`:641` comment: "provider outcome is authoritative"), so these errors must not fail the day — they do not.

## Proposed changes

F2 in [findings-and-fixes.md](findings-and-fixes.md): import `errorMessage` and replace the inline conversions; keep the best-effort semantics and `failureClass` values unchanged.
