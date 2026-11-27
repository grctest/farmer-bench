# Step 4 — Check error codes

Boundary failures must map to stable codes rather than generic errors.

## Source-verified code map

| Failure | Code | Closed union member | Status via `toolStatusForCode` |
|---|---|---|---|
| Wrong arg shape / schema violation / unsupported `dry_run` | `VALIDATION_ERROR` | `CANONICAL_TOOL_ERROR_CODES:32`, `ERROR_CODES:19` | `rejected` |
| Oversized batch | `BATCH_TOO_LARGE` | `BOUNDARY_RESULT_CODES:96`, `ERROR_CODES:57` | `rejected` |
| `end_phase`/`end_day` not last in batch | `PHASE_ADVANCEMENT_NOT_FINAL` | `BOUNDARY_RESULT_CODES:97` | `rejected` |
| Corrupt catalog JSON | `VALIDATION_ERROR` (`FarmBenchValidationError`) | `ERROR_CODES:19` | n/a (load-time) |
| Corrupt persisted state/score/outcome | `PersistedDataError` codes `INVALID_PERSISTED_DATA`, `STATE_HASH_MISMATCH`, `ROW_HASH_MISMATCH` | `persisted-json.ts:16-19` | n/a (read-time) |
| Tool handler throws `ToolInputError` | `VALIDATION_ERROR`, `harness: false` | canonical | `rejected` |
| Tool handler throws unexpected error | `HARNESS_ERROR`, `harness: true` | canonical | `error` |

`src/farmbench/tools/registry-types.ts:383-399` `toolStatusForCode` derives agent-visible status; `dispatcher.ts:625,631` calls it and `requireToolResultCode` for every envelope. `classifyToolError` (`tool-codes.ts:941-955`) routes typed errors; `dispatcher.ts:1440-1455` records bounded harness faults only for `harness: true`.

## Source-verified closedness

`src/farmbench/core/errors.ts:18-58` `ERROR_CODES` has 39 literals; `tool-codes.ts:31-52` canonical tool codes, `:83-99` boundary codes, `:149-664` handler codes; `:881-886` `requireToolResultCode` throws on unregistered codes and `:905-913` `isKnownToolCode` is the membership test. No generic `Error` code was found on a boundary rejection path in the sampled code.

## Runtime-probed

`bun test tests/unit/core/errors.test.ts …` → 10 pass / 0 fail; boundary suites → 31 pass / 0 fail. `bun run catalog` EXIT=0.

## Proposed changes

None. Do not add a new generic code; register any new boundary code in `ERROR_CODES`, `BOUNDARY_RESULT_CODES` and `TOOL_RESULT_CODES` together.
