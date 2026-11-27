# Step 4 — Use canonical codes

Return codes from `CANONICAL_TOOL_ERROR_CODES` and narrow handler strings with `requireToolResultCode` at the dispatcher seam.

## Source-verified code sets and narrowing

- `src/farmbench/tools/tool-codes.ts:31-56` — `CANONICAL_TOOL_ERROR_CODES` (20 literals, `as const satisfies readonly string[]`) and `CanonicalToolErrorCode`.
- `:72-80` `LEGACY_TOOL_CODE_ALIASES` maps UNKNOWN_ID/UNKNOWN_TOOL → NOT_FOUND, UNKNOWN_ACTION → VALIDATION_ERROR, INSUFFICIENT_FUNDS → INSUFFICIENT_CASH, TOOL_NOT_AVAILABLE → PHASE_NOT_ALLOWED.
- `:83-102` `BOUNDARY_RESULT_CODES` includes `BATCH_TOO_LARGE` and `PHASE_ADVANCEMENT_NOT_FINAL`.
- `:65-69` `ToolResultCode` is the closed union of canonical/boundary/handler/protocol codes.
- `:881-886` `requireToolResultCode` throws on unregistered codes; `:905-913` `isKnownToolCode` is the membership predicate.
- `:897-902` `canonicalToolCode` is deliberately wide (`CanonicalToolErrorCode | string` → effectively `string`); its doc comment says callers needing a closed union must use `requireToolResultCode`. No dispatch path was found using its wide return for branching.

## Source-verified dispatcher use

`dispatcher.ts:618-653` `envelope()` calls `toolStatusForCode(code)` (`:625`) and `requireToolResultCode(code)` (`:631`). `invokeBatch` returns `BATCH_TOO_LARGE` (`:1610-1619`) and `PHASE_ADVANCEMENT_NOT_FINAL` (`:1620-1634`) as structured rejection envelopes with `chargeRound: false`. `dispatcher.ts:1457-1470` rejects an unregistered handler code as `HARNESS_ERROR` with bounded fault evidence. This preserves retryability and agent-visible status mapping.

## Runtime-probed

`bun test tests/unit/runner/invoke-batch-rollback.test.ts tests/unit/persistence/persisted-json-boundaries.test.ts tests/unit/tools/boundary.test.ts` → 31 pass / 0 fail (19.20s).

## Proposed changes

None. Do not convert legacy codes on the wire: `tool-codes.ts:16-17` says the dispatcher deliberately leaves them for agent-visible stability.
