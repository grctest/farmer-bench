# Step 4 — Check error codes

Boundary failures map to stable codes; the rollback uses an existing code with a data marker rather than a new one.

## Evidence

- **source-verified:** `src/farmbench/tools/tool-codes.ts:31` `CANONICAL_TOOL_ERROR_CODES`, `:56` closed `ToolResultCode`, `:881` `requireToolResultCode`, `:941` `classifyToolError`.
- **source-verified:** `src/farmbench/runner/dispatcher.ts:1635-1654` returns `BATCH_TOO_LARGE` and `PHASE_ADVANCEMENT_NOT_FINAL` as retriable rejections; `:1212-1228` returns `VALIDATION_ERROR` with structured `issues`.
- **source-verified:** `src/farmbench/persistence/persisted-json.ts` raises `PersistedDataError` with `INVALID_PERSISTED_DATA`, `STATE_HASH_MISMATCH`, `ROW_HASH_MISMATCH`.
- **runtime-probed:** `decodeJsonArtifact('{', 'state')` in the previous audit produced `INVALID_PERSISTED_DATA`; current source retains the same code paths (source-verified).

## Proposed work

None required. Do not invent a competing code namespace; if adding `BATCH_ROLLED_BACK`, register it in both `CANONICAL_TOOL_ERROR_CODES` and `ERROR_CODES` first.
