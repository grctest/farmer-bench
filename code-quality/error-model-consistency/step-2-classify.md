# Step 2 — Classify each failure into a family

This step assigns every inventoried path to one of the documented families and
checks the assignment against the dispatcher's actual classification seam. The
design intent is stated in `lat.md/error-model.md:3-11` and in the throw-kind
convention at `core/errors.ts:4-12`.

## 2.1 Family map

| Family | Owner type / code | Intended paths | Observed reality |
|---|---|---|---|
| Validation / shape | `FarmBenchValidationError`, `ToolInputError` → `VALIDATION_ERROR` | Catalog loads (`catalog/validate.ts:48`), tool args (`registry-types.ts:142,156`), provider payloads, persisted reads | Correct for `validateToolArgs` (`runner/tool-validation.ts:39-71`) and the two `required*Arg` helpers. **Not** used by the six agent-input `RangeError`/`TypeError` sites in step 1. |
| Agent input | `ToolInputError` (subclass of `FarmBenchValidationError`) | Bad tool arguments | Only 2 production throw sites; most handler-level field checks throw `RangeError`/`TypeError` instead, which the dispatcher treats as harness faults. |
| Domain rejection | `FarmBenchError(code)` or a handler result code from `DOMAIN_REJECTION_CODES` | Valid call refused by farm rules | `classifyToolError`'s `FarmBenchError` branch (`tool-codes.ts:584-586`) has **zero** production throwers; domain rejections in practice arrive as result-string codes from handlers, not as thrown errors. |
| Provider failure | `ProviderError(code, retryable, retryAfterMs)` | Transport/HTTP failures | `classifyProviderError` (`providers/types.ts:129-211`) keeps this family separate and preserves retryability/status mapping. Works as documented. |
| Harness fault | `HarnessError` → `HARNESS_ERROR`, `HarnessFault` record | Programming faults that must fail the attempt | `classifyToolError` maps **all** unexpected `Error`/`TypeError`/`RangeError`/non-`Error` to this family (`tool-codes.ts:576-590`). Correct for real internal faults; over-broad for agent-input throws. |

## 2.2 The classification seam

`invokeToolCore` (`runner/dispatcher.ts:1307-1336`) wraps every `tool.invoke` in
a `try/catch`:

```
catch (error) {
  const classified = classifyToolError(error);          // :1320
  if (classified.harness) pushHarnessError(...);         // :1321-1323
  return rejectedToolEnvelope(session, classified.code, // :1324-1333
    { tool, message: classified.message, harness: true? }, ...);
}
```

`classifyToolError` (`tools/tool-codes.ts:576-590`) branches in this order:

1. `HarnessError` → `HARNESS_ERROR`, `harness: true` (`:578-580`).
2. `FarmBenchValidationError` (and thus `ToolInputError`) → `VALIDATION_ERROR`,
   `harness: false` (`:581-583`).
3. `FarmBenchError` → its stable `error.code`, `harness: false` (`:584-586`).
4. Everything else — including **all** `TypeError` and `RangeError` — →
   `HARNESS_ERROR`, `harness: true` (`:587-589`).

The doc block at `:568-575` claims step 4 is "RangeError/TypeError on
agent-controlled input: VALIDATION_ERROR", but the implementation and the
pinned test (`tests/unit/tools/boundary.test.ts:57-65`) both assert
`HARNESS_ERROR`. The implementation is internally consistent but contradicts
both the design docs and its own doc comment.

## 2.3 Why the misclassification has scoring impact

`pushHarnessError` (`:872-878`) appends through `appendHarnessFault`, so the
fault is bounded but never ignored. Downstream:

- `providers/session.ts:947-948`:
  `if (session.harnessErrors.length > 0) return result('agent_failure', 'harness_error');`
- `season/attempt.ts:577-579` copies `harnessErrors` into the attempt manifest;
  `season/orchestration.ts:376` records `failureClass: 'harness_error'`.

A single malformed agent argument therefore changes the attempt's failure class
from a scored model outcome to a harness fault — the exact inversion the
taxonomy promises to prevent (`lat.md/error-model.md:3-5`).

## 2.4 Duplicate-path contrast (proof the family is wrong, not the input)

Two tools validate the same `oxygenPct` field differently:

- `manage_storage/enter_bin` (`storage.ts:380-386` → `infrastructure.ts:41-55`)
  throws `RangeError` → `HARNESS_ERROR`, `harness: true`.
- `bin_entry` (`operations.ts:454-474`) checks `Number.isFinite` and returns
  `{ code: 'VALIDATION_ERROR', data: { field: 'oxygenPct' } }` directly →
  `VALIDATION_ERROR`, `status: 'rejected'`, no fault.

Both were exercised with the same malformed value under `seed 1` (step 1.5).
The correct family for this input is unambiguously **agent input**, so the
first path is misclassified.

## 2.5 Correctly classified paths (no change needed)

- `validateToolArgs` schema failures → `VALIDATION_ERROR` with `issues`
  (`runner/tool-validation.ts:43-70`; test `boundary.test.ts:129-162`).
- Non-object args → `VALIDATION_ERROR` (dispatcher `:905-914`;
  `hasValidArgShape` at `tool-validation.ts:74-77`).
- Unregistered handler result codes → `HARNESS_ERROR` plus a fault
  (`dispatcher.ts:1337-1350`) — a genuine programming fault.
- All 36 uppercase literal codes emitted by the dispatcher are registered in
  `TOOL_RESULT_CODES`/`BOUNDARY_RESULT_CODES`, so `requireToolResultCode`
  (`dispatcher.ts:601`) will not spuriously throw for current code paths.
- Provider transport/HTTP classification (`providers/types.ts:129-211`) keeps
  retryability and retry-after intact.
