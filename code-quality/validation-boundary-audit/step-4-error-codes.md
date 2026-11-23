# Step 4 — Error-code / taxonomy audit

The spec requires boundary failures to map to stable codes
(`FarmBenchValidationError`, `ToolInputError`, `BATCH_TOO_LARGE`,
`PHASE_ADVANCEMENT_NOT_FINAL`) rather than generic errors. This step maps each
boundary to its error type and code and flags leaks.

## Taxonomy inventory (source verified)

- `core/errors.ts#ERROR_CODES:14-54` defines the stable protocol codes;
  `#FarmBenchError:110-130` carries a code + optional hint/cause.
- `core/errors.ts#FarmBenchValidationError:133-142` fixes the code to
  `VALIDATION_ERROR`; `#ToolInputError:145-153` extends it for agent input.
- `core/errors.ts#HarnessError:199-209` marks programming faults;
  `#errorMessage:171-173`, `#harnessFaultFrom:176-187`,
  `#appendHarnessFault:190-196` keep thrown values bounded and typed.
- `tools/tool-codes.ts#CANONICAL_TOOL_ERROR_CODES:23-34` is the canonical set;
  `#BOUNDARY_RESULT_CODES:65-80` adds dispatcher-emitted codes including
  `BATCH_TOO_LARGE` (`:78`) and `PHASE_ADVANCEMENT_NOT_FINAL` (`:79`);
  `#TOOL_RESULT_CODES:86-428` registers handler codes;
  `#requireToolResultCode:529-534` fails loudly on unregistered codes;
  `#canonicalToolCode:537-543` normalizes legacy aliases;
  `#classifyToolError:576-590` maps thrown errors to codes with a `harness`
  flag; `#toolStatusForCode` (`registry-types.ts:305-323`) maps codes to the
  agent-visible `ok|queued|partial|rejected|error` status.
- `persistence/persisted-json.ts#PersistedDataError:15-26` carries
  `INVALID_PERSISTED_DATA | STATE_HASH_MISMATCH`.

## Boundary → code mapping

| Boundary / failure | Throw or envelope | Stable code | Agent/harness visibility |
|---|---|---|---|
| Catalog schema mismatch via `validateCatalogValue` | throw `FarmBenchValidationError` | `VALIDATION_ERROR` | typed, catchable (`catalog/validate.test.ts:37-61`) |
| Catalog schema mismatch in `calendar`/`human-baselines`/`grain-handling`/`supply-shocks` | throw raw `TypeError` | **none** | leak (F-02) |
| Catalog cross-reference/range violation | throw raw `TypeError`/`RangeError` | **none** | leak (F-02) |
| Tool args wrong shape | envelope | `VALIDATION_ERROR` | `rejected`, with `issues` |
| Tool args schema mismatch (declared tools / required-alternative tools) | envelope | `VALIDATION_ERROR` | `rejected`, with `issues` |
| Tool args wrong type on generated tools | **no rejection** — handler defaults | n/a | silent default (F-01) |
| `dry_run` unsupported | envelope via `validateToolArgs` | `VALIDATION_ERROR` | `rejected` |
| Args > 64 KiB | envelope | `PAYLOAD_TOO_LARGE` | `rejected` (boundary code) |
| Batch > 12 calls | envelope, `chargeRound:false` | `BATCH_TOO_LARGE` | `rejected` (retriable) |
| `end_phase`/`end_day` not last in batch | envelope, `chargeRound:false` | `PHASE_ADVANCEMENT_NOT_FINAL` | `rejected` (retriable) |
| Handler throws `ToolInputError` | classified | `VALIDATION_ERROR` | `rejected`, `harness:false` |
| Handler throws `FarmBenchError` | classified | its `error.code` | `rejected`, stable |
| Handler throws raw `TypeError`/`RangeError` | classified | `HARNESS_ERROR` | `error`, `harness:true` (F-04) |
| Handler throws `HarnessError` / other | classified | `HARNESS_ERROR` | harness fault |
| Handler returns unregistered code | dispatcher throws internally then envelope | `HARNESS_ERROR` | `error` (`dispatcher.ts:1337-1350`) |
| Provider malformed text/args | `parseError` → failure class | failure class, not a code | attempt evidence |
| Persisted invalid JSON / shape | throw `PersistedDataError` | `INVALID_PERSISTED_DATA` | fails read closed |
| Persisted hash mismatch | throw `PersistedDataError` | `STATE_HASH_MISMATCH` | fails read closed |
| Persisted score non-reconciling | throw `PersistedDataError` | `INVALID_PERSISTED_DATA` | fails read closed |

## Code-registration invariants that hold

- `tests/unit/tools/boundary.test.ts:212-230` re-extracts every
  `code: '...'` literal from `src/farmbench/tools/**/*.ts` and asserts
  `isKnownToolCode` accepts it — tools cannot invent free-form codes silently.
- `tests/unit/tools/boundary.test.ts:92-100` asserts `requireToolResultCode`
  rejects an unregistered code loudly.
- `dispatcher.ts:1337-1350` re-validates every handler result code before it
  crosses the public seam.
- `tests/unit/tools/boundary.test.ts:57-90` pins `classifyToolError` behavior,
  including raw `RangeError`/`TypeError` → `HARNESS_ERROR` (see F-04).

## Inconsistencies

1. **F-02 — catalog raw throws.** `FarmBenchValidationError` is the documented
   boundary error (`lat.md/error-model.md:31`), but the loaders listed above
   bypass `validateCatalogValue` and throw untyped `TypeError`/`RangeError`.
2. **F-04 — stale doc comment vs behavior.**
   `tools/tool-codes.ts:573` says *"RangeError/TypeError on agent-controlled
   input: VALIDATION_ERROR"*, but `:587-589` returns `HARNESS_ERROR` for those
   types, and the test at `boundary.test.ts:57-65` asserts that behavior.
   Operationally the design relies on every parser throwing `ToolInputError`
   explicitly (`:588`); there is no test asserting that malformed inputs never
   produce `HARNESS_ERROR` across the registry — the throw sweep only checks
   code *registration* (`boundary.test.ts:184-209`).

## Error-code conclusion

Stable codes exist for every *intended* rejection path, and the two special
batch codes are present and retriable. The remaining work is narrowing the two
leak paths (catalog raw throws; agent-input raw throws) so every boundary
failure carries a typed, stable code.
