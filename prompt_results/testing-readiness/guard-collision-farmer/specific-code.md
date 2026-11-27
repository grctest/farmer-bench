# Specific code

**Verdict: GUARDED.** Each guard has its own registered code; classification keeps domain rejections distinct from harness faults.

## Design intent

The prompt expects "the result must name the guard, not a generic `NOT_FOUND`." [[lat.md/error-model.md#Error taxonomy]] requires typed errors by origin; [[lat.md/tool-domains.md#Result codes]] requires a canonical code vocabulary.

## Source trace (source-verified)

- `src/farmbench/runner/invoke-guards.ts:10-17` and `dispatcher.ts:930,959,978,992,1003,1128,1147` emit `ROUND_BUDGET_EXHAUSTED`, `PAYLOAD_TOO_LARGE`, `LIMIT_REACHED`, `UNKNOWN_TOOL`, `PHASE_NOT_ALLOWED`, `TOOL_NOT_AVAILABLE`, `BANKRUPT` respectively.
- `src/farmbench/tools/tool-codes.ts#CANONICAL_TOOL_ERROR_CODES` is the canonical set; `TOOL_RESULT_CODES` the accepted union; `requireToolResultCode` throws on an unregistered code rather than silently downgrading it; `canonicalToolCode` (`tool-codes.ts:897`) normalizes aliases but leaves codes on the wire.
- `src/farmbench/runner/failure-classification.ts:37-55` `classifyFailure` precedence: harness error → interrupted → provider error → agent error → prompt mismatch → malformed-and-empty → no-action → default `agent_failure`. `:68,70` expose `classifyProviderFailure`/`failureClassForAttempt` as aliases of the same function.
- `src/farmbench/core/errors.ts#ERROR_CODES` (39 codes) and `ERROR_MESSAGES` keep one operator string per code ([[lat.md/error-model.md#Error taxonomy]]).
- `src/farmbench/engine/scoring.ts:767` `bankruptcyReason` is the single authoritative failure reason ([[lat.md/finance.md#Obligations, tax, and bankruptcy]]), so `BANKRUPT` has a named cause behind the guard code.

## Observed state changes / rejection codes (source-derived)

- The winning code names a specific guard on both paths; the only defect is parity (see [path-parity.md](path-parity.md)), not generic `NOT_FOUND`.
- `HARNESS_ERROR` remains reserved for programming faults; a domain collision is never misclassified as a harness failure because the guards return before the handler and `classifyToolError` only runs on thrown handler errors.

## Assessment

Pass. No finding.
