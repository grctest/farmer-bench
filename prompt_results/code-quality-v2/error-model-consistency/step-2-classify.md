# Step 2 — Classify each error path

Family assignment as implemented today, verified against the authoritative
seams and the tests that pin them. No code was changed.

## 2.1 The five families

| Family | Signal | Canonical code | Harness fault? |
|---|---|---|---|
| Validation / shape | `FarmBenchValidationError`, `ToolInputError`, dispatcher arg-shape/schema rejection | `VALIDATION_ERROR` | No |
| Agent input | `ToolInputError` | `VALIDATION_ERROR` | No |
| Domain rejection | handler result code or `FarmBenchError` with stable `ErrorCode` | e.g. `INSUFFICIENT_FUNDS`, `UNKNOWN_WORK_ORDER` | No |
| Provider failure | `ProviderError` / `classifyProviderError` | `NOT_CONFIGURED`/`AUTH`/`RATE_LIMIT`/… separate union | No |
| Harness fault | `HarnessError`, unexpected `Error`/`RangeError`/`TypeError`, non-`Error` throw, unregistered code | `HARNESS_ERROR` | Yes |

`lat.md/error-model.md:7-11` names the four families; `core/errors.ts:4-13`
documents the throw-kind convention; `ToolInputError` is defined at
`core/errors.ts:148-157` with the comment "Agent-controlled input rejected at
the tool boundary (never a harness fault)."

## 2.2 Classification seam

`classifyToolError` (`src/farmbench/tools/tool-codes.ts:665-679`) checks, in
order:

1. `HarnessError` → `HARNESS_ERROR`, `harness: true` (`:667-669`).
2. `FarmBenchValidationError` (covers `ToolInputError`) → `VALIDATION_ERROR`,
   `harness: false` (`:670-672`).
3. `FarmBenchError` → `error.code`, `harness: false` (`:673-675`).
4. Everything else → `HARNESS_ERROR`, `harness: true` (`:676-678`).

The updated doc block at `:651-664` now matches this implementation and
explicitly states raw `RangeError`/`TypeError` from handlers are treated as
programming faults, not reclassified as agent input.

`invokeToolCore` applies it at `runner/dispatcher.ts:1390-1407`; only
`classified.harness === true` calls `pushHarnessError`
(`:1392-1394`, implemented at `:871-878`), so typed validation failures produce
zero faults.

## 2.3 Verification against the agent-input regression

`tests/unit/tools/boundary.test.ts:172-196` probes five agent-controlled
arguments and pins `VALIDATION_ERROR` + `status: 'rejected'` +
`session.harnessErrors.length === 0`:

- `manage_storage enter_bin oxygenPct:'not-a-number'` → `infrastructure.ts:49`
- `manage_storage prep_bin baited:'yes'` → `storage.ts:292`
- `manage_storage estimate maxMoisturePct:'wet'` → `storage.ts:849`
- `manage_storage estimate temperatureC:'hot'` → `storage.ts:860`
- `record_marketing_plan crops:[]` → `info-economy.ts:177`

`tests/unit/tools/boundary.test.ts:65-78` simultaneously pins that unexpected
`RangeError`/`TypeError` remain harness faults while `ToolInputError` is a
validation error — the intended split.

## 2.4 Downstream scoring consequence

`src/farmbench/providers/session.ts:970-972` converts any non-empty
`session.harnessErrors` into `result('agent_failure', 'harness_error')`;
`season/attempt.ts:80-94` (`seasonFailureClass`) maps `harness_error` straight
through, and `season/attempt.ts:642-644` persists the fault list into the
manifest. Because typed input errors now take the `harness: false` branch, a bad
tool argument no longer flips the attempt to a harness failure.

## 2.5 Provider taxonomy kept separate

`ProviderError` (`providers/types.ts:56-79`) and `classifyProviderError`
(`:132-216`) map HTTP status and message shapes to `NOT_CONFIGURED`/`AUTH`/
`MODEL_NOT_FOUND`/`RATE_LIMIT`/`TIMEOUT`/`CONTEXT_OVERFLOW`/`UNKNOWN`, preserving
`retryable` and `retryAfterMs` (`:144-215`). These codes are deliberately not in
`ERROR_CODES`/`ToolResultCode`. The only gap here is message extraction
duplication (step 3), not family confusion.
