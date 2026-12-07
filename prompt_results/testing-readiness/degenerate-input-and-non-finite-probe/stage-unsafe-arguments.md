# Stage: unsafe arguments

## Claim under test

"`NaN`, `Infinity`, fractional kilograms and out-of-safe-range integers are rejected at the
schema boundary."

## Evidence matrix

| Axis | Evidence |
| --- | --- |
| Tool/schema | Generated fallback fragments: `toolArgSchema` (`src/farmbench/tools/input-schema-fallbacks.ts:1413-1431`). Numeric keys map to `{type:'number'}` via `NUMERIC_KEY_SUFFIX` (`:994-995`, `:1426`) or `NUMERIC_TOOL_ARGS` (`:1089-1180`). |
| Registration/availability | `validateToolArgs` compiles with `sharedAjv` (`src/farmbench/runner/tool-validation.ts:106-156`). |
| Handler | Ajv instance: `new Ajv({ allErrors: true, strict: true })` (`src/farmbench/catalog/validate.ts:18`). `strictNumbers` defaults on, so `NaN`/`Infinity` fail `type:'number'`. |
| Engine mutation | Handlers run only if validation passes. |
| Scheduler/Night caller | N/A. |
| Persisted state/invariants | `assertSafeInteger` in `core/money.ts:22-27` rejects non-safe values once they reach money math. |
| Observation/alert | `VALIDATION_ERROR` with structured issues (`tool-validation.ts:149-156`). |
| Ledger/NAV | N/A. |
| Source symbol | `src/farmbench/tools/input-schema-fallbacks.ts#toolArgSchema`; `src/farmbench/runner/tool-validation.ts#validateToolArgs`. |
| Evidence class | source-verified |

## Trace

| Argument | Schema outcome |
| --- | --- |
| `NaN`, `Infinity` for a numeric key | rejected by Ajv strict number mode (not explicitly constrained in the fragment) |
| `1.5` for `quantityKg` | **accepted** - `{type:'number'}` has no `multipleOf`/`integer` |
| `2**53 + 1` for `acres` | **accepted** - no `maximum` / safe-integer bound |
| `1e308` for `amountCents` | **accepted** at schema; later money helper may reject |

## Verdict

**Partially functional.** Non-finite values are rejected (via Ajv's strict number mode),
but fractional physical quantities and out-of-safe-range integers are not constrained by
the generated schema. See MED-1 in [findings-and-fixes.md](findings-and-fixes.md).
