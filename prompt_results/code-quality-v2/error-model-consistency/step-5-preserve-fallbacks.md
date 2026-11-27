# Step 5 — Preserve fallbacks

Recoverable degradations remain warnings, not hard failures, in current code.
No fallback path was converted to a throw during the error-model work.

## 5.1 Mechanism

`src/farmbench/core/fallback-warnings.ts` defines `FallbackWarning` (`:5-9`),
an `AsyncLocalStorage` sink (`:11`), `withFallbackWarnings` (`:16-21`) and
`recordFallbackWarning` (`:24-26`, a no-op outside a scoped run).

The scope is opened once per attempt at
`src/farmbench/season/attempt.ts:403-411` (`withFallbackWarnings(warnings, () =>
executeAttemptInner(...))`); the collected warnings travel into the attempt
manifest alongside harness faults.

## 5.2 Recorded warning sites

| Site | Code |
|---|---|
| `src/farmbench/engine/crop-operations.ts:608` | `SPRAY_DRIFT_FALLBACK` (sets `driftFactor = 0`, continues) |
| `src/farmbench/engine/compliance.ts:287` | `COMPLIANCE_DUE_DAY_FALLBACK` (then `continue`) |
| `src/farmbench/engine/spatial/grid-tick.ts:997` | grid fallback warning |

All three are inside `catch` blocks that recover and continue; none rethrows a
typed error or turns the degradation into a `HARNESS_ERROR`.

## 5.3 Interaction with message normalization

The warning messages at `engine/compliance.ts:290`,
`engine/crop-operations.ts:611`, and `engine/spatial/grid-tick.ts:1000` use the
inline `instanceof Error ? … : String(...)` ternary instead of `errorMessage`.
Proposed fix (text only): replace with `errorMessage(error)` so warning text is
produced by the same audited extractor as rejection messages. This keeps the
fallback behavior identical while removing the duplication.

## 5.4 Guardrail

Any future work must keep these as warnings: converting them to hard failures
would change which operations succeed, which the scope guardrails
(`14-error-model-consistency.md` §5) forbid.
