# Step 4 — Use canonical codes

Canonical codes and dispatcher narrowing are intact; one gap remains in how rolled-back batches are labeled to callers.

## Evidence

- **source-verified:** `src/farmbench/tools/tool-codes.ts:31,56,881,941` provide the canonical list, closed union, narrowing helper and classifier; `src/farmbench/runner/dispatcher.ts:83-84,634,1460` uses `requireToolResultCode`/`isKnownToolCode` and fails closed on unregistered codes.
- **source-verified:** `src/farmbench/runner/dispatcher.ts:1727-1739` remaps successful envelopes from a failed batch to `ok: false`, `status: 'rejected'`, `code: 'VALIDATION_ERROR'`, with `data.reason: 'ROLLED_BACK'` and `rolledBack: true`. The earlier "returns ok:true for reverted calls" finding is **resolved** in source.
- **source-verified:** no `BATCH_ROLLED_BACK` code is registered; the rollback is expressed through the existing `VALIDATION_ERROR` plus a data marker.

## Proposed work

If agents/tests must distinguish a batch rollback from a genuine validation failure, register a dedicated canonical code (e.g. `BATCH_ROLLED_BACK`) in `CANONICAL_TOOL_ERROR_CODES`/`ERROR_CODES` and use it at `dispatcher.ts:1732`. That changes agent-visible status mapping and needs operator sign-off; otherwise keep the current data marker and document it (E2, LOW).
