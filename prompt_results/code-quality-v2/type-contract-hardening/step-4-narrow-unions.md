# Step 4 — Narrow unions

The discriminated tool-result and error-code unions are present and used at the dispatcher seam; no cast-based narrowing was found.

## Evidence

- **source-verified:** `src/farmbench/tools/tool-codes.ts:31` `CANONICAL_TOOL_ERROR_CODES`, `:56` closed `ToolResultCode` union, `:881` `requireToolResultCode`, `:941-942` `classifyToolError` via `errorMessage`.
- **source-verified:** `src/farmbench/runner/dispatcher.ts:83-84,634` imports and calls `requireToolResultCode`; `:1460` fails closed with `isKnownToolCode` on unregistered codes.
- **source-verified:** `src/farmbench/core/errors.ts#HarnessFault`, `#harnessFaultFrom`, `#MAX_HARNESS_FAULTS` (32) bound fault records.
- **runtime-probed:** no `as`-cast narrowing of a tool envelope or result code was found in the dispatcher path.

## Proposed work

None required. Do not widen `ToolResultCode` or relax `requireToolResultCode` to silence a compile error; the boundary is audited and fails closed.
