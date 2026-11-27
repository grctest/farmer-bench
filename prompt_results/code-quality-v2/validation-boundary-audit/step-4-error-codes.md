# Step 4 — Check error codes

Requirement (prompt §3.4): boundary failures must map to stable codes
(`FarmBenchValidationError`, `ToolInputError`, `BATCH_TOO_LARGE`,
`PHASE_ADVANCEMENT_NOT_FINAL`) rather than generic errors.

## 4.1 Stable vocabularies that exist

- `core/errors.ts#ERROR_CODES:18-58` and `ERROR_MESSAGES:64-104` define the
  closed protocol code set, including `VALIDATION_ERROR` and `BATCH_TOO_LARGE`.
  `FarmBenchError:114-134` carries `code`; `FarmBenchValidationError:137-146`
  fixes it to `VALIDATION_ERROR`; `ToolInputError:148-157` subclasses it for
  agent input; `HarnessError:206-216` marks programming faults.
- `tools/tool-codes.ts`: `CANONICAL_TOOL_ERROR_CODES:31-42`,
  `BOUNDARY_RESULT_CODES:73-89` (incl. `BATCH_TOO_LARGE:86`,
  `PHASE_ADVANCEMENT_NOT_FINAL:87`), `TOOL_RESULT_CODES:138-492`,
  `isKnownToolCode:629-637`, `requireToolResultCode:605-610`,
  `classifyToolError:665-679`, `toolStatusForCode`
  (`registry-types.ts:332-350`). Batch guards use the two named stable codes at
  `dispatcher.ts:1561-1585`.
- `catalog/validate.ts#validateCatalogValue:48` throws
  `FarmBenchValidationError`; `readCatalogJson:57-60` does the same for JSON
  parse failures.
- `persistence/persisted-json.ts#PersistedDataError:15-32` carries
  `INVALID_PERSISTED_DATA`, `STATE_HASH_MISMATCH`, `ROW_HASH_MISMATCH`.
  `providers/types.ts#ProviderError:56-79` and `#classifyProviderError:132-216`
  carry stable provider codes and retry hints.

## 4.2 Code mapping by boundary

| Boundary | Failure | Code / type | Source |
|---|---|---|---|
| Catalog | schema/JSON via `validateCatalogValue` / `readCatalogJson` | `FarmBenchValidationError.code = VALIDATION_ERROR` | `catalog/validate.ts:48,57-60` |
| Catalog | cross-ref/range and ~20 loaders' schema failures | raw `TypeError`/`RangeError`/`SyntaxError` | F-01 |
| Tool args | shape, schema, dry_run, undefined, call-id, serializability | `VALIDATION_ERROR` envelope + structured `issues` | `dispatcher.ts:830-837,909-920,966-1012,1154-1179` |
| Tool args | oversized payload | `PAYLOAD_TOO_LARGE` | `dispatcher.ts:921-934` |
| Tool args | handler throws typed input error | `VALIDATION_ERROR`, `harness:false` | `tool-codes.ts:670-672` |
| Tool args | handler throws harness/unexpected error | `HARNESS_ERROR`, `harness:true` + bounded fault | `tool-codes.ts:667-669,678`, `dispatcher.ts:1391-1394` |
| Batch | > `MAX_TOOL_CALLS_PER_ROUND` | `BATCH_TOO_LARGE` retriable, no round charged | `dispatcher.ts:1561-1570` |
| Batch | phase tool not final | `PHASE_ADVANCEMENT_NOT_FINAL` retriable | `dispatcher.ts:1571-1585` |
| Provider | transport/HTTP status | `ProviderError` stable code + retry hint | `providers/types.ts:132-216` |
| Provider | malformed text calls | `parseError` string → `errorCode` evidence; no typed error | `prompt.ts:682-729`, `session.ts:817-840` |
| Provider | malformed native calls | silent drop / late generic VALIDATION_ERROR | F-02 |
| Persisted | state/score/tool-call/outcome errors | `PersistedDataError` typed codes | `persisted-json.ts:15-207` |
| Persisted | snapshot hash/invariant | `STATE_HASH_MISMATCH` / `INVALID_PERSISTED_DATA` | `snapshot-storage.ts:335-348` |
| Persisted | season/archive manifest | raw `TypeError` / generic `Error` | F-05 |
| Persisted | transcript `error_code` | returned raw, unchecked | F-06 |

## 4.3 Notable inconsistencies

1. **Catalog:** `management-zones.ts:28-36` and `ecosystem-markets.ts:28-36`
   duplicate the Ajv details formatting from `validateCatalogValue` but throw
   `TypeError` instead of `FarmBenchValidationError`. Because `classifyToolError`
   treats a raw `TypeError` as a harness fault (`tool-codes.ts:678`), a catalog
   failure reaching a tool path would be misattributed. (F-01)
2. **Persisted score:** `parsePersistedScore` checks only `typeof === 'string' &&
   length > 0` for `outcome` (`:169-174`) while callers treat it as
   `FarmOutcome` (`engine/scoring.ts:718`); `parsePersistedOutcome` (`:193-207`)
   is not used there. (F-04)
3. **Persisted manifest:** `readSeasonManifest` throws `TypeError`
   (`season/manifests.ts:250,255,262`); archive verification throws plain
   `Error` (`archive.ts:312,319,346`); grid snapshots cast without shape check
   (`grid-snapshots.ts:97-100`). (F-05)
4. **`verifyRunManifest` catch mismatch:** the function documents "returns
   false on tampering" and catches `SyntaxError` (`run-manifest.ts:75,106-118`),
   but its decoder now throws `PersistedDataError` for invalid JSON
   (`persisted-json.ts:69-77`). Invalid JSON therefore propagates instead of
   returning `false`. This fails closed (safe) but breaks the documented
   boolean contract. (F-05)
5. **Verified correct:** `classifyToolError`'s doc comment
   (`tool-codes.ts:651-664`) now matches behavior — raw `TypeError`/`RangeError`
   are explicitly documented as programming faults → `HARNESS_ERROR`
   (`:676-678`). The prior audit's F-04 doc/behavior contradiction is fixed;
   no test currently proves that *no* handler throws a raw type error on
   malformed agent input, but inspected raw throws in tools are state-derived
   invariants (e.g. `tools/registry/compliance.ts:121-139`,
   `registry/storage.ts:266`), not direct argument parsing.

## 4.4 Verdict

Stable codes exist at every boundary, but the catalog, native provider, and
several persisted-read seams still emit generic errors. Those are the code-mapping
gaps tracked as F-01/F-02/F-05/F-06.
