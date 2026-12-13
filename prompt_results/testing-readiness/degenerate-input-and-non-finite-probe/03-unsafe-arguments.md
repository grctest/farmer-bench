# Edge 3: unsafe arguments at the tool boundary

Objective 3 - `NaN`, `Infinity`, fractional kilograms and out-of-safe-range
integers are rejected at the schema boundary.

## Intended behaviour

`lat.md/error-model.md#Validation boundaries`: malformed input is rejected with a
typed code before a handler runs. `lat.md/core-primitives.md`: money and
quantities are checked integers.

## Source evidence

- Every registered tool gets a compiled `inputSchema`
  (`src/farmbench/tools/registry.ts#TOOL_REGISTRY:784-853`): hand-written when
  declared, otherwise generated from the fallback argument table
  (`fallbackInputSchema`, `registry.ts:390-420`) via `toolArgSchema`
  (`src/farmbench/tools/input-schema-fallbacks.ts:1851-1869`).
- The shared validator is Ajv 8.20 with `{ allErrors: true, strict: true }`
  (`src/farmbench/catalog/validate.ts:18`). With `strictNumbers` defaulting to
  true, `type: 'number'` requires a finite number and `type: 'integer'`
  requires `Number.isInteger` - so `NaN`, `Infinity` and fractional values for
  integer-typed keys fail schema validation.
- `src/farmbench/runner/tool-validation.ts#validateToolArgs:286-357` compiles
  and applies the schema, returning `VALIDATION_ERROR` issues; the dispatcher
  rejects before the handler (`dispatcher.ts:1284-1301`).
- Numeric keys default to `{ type: 'number' }` via `NUMERIC_KEY_SUFFIX`
  (`input-schema-fallbacks.ts:1432-1433`) and `NUMERIC_TOOL_ARGS`
  (`:1527+`); explicit tighter fragments live in `TYPED_TOOL_ARGS`
  (`:1621-1845`, e.g. `targetMoisturePct` bounded 0..100).
- Handlers re-validate: `numberArg`
  (`src/farmbench/tools/registry-types.ts:409-416`) returns a fallback for any
  non-finite value, and engine helpers use
  `assertSafeInteger`/`assertNonNegativeInteger`
  (`src/farmbench/core/money.ts:26-50`).
- Post-handler guard: `dispatcher.ts:1540-1556` runs
  `assertStateInvariants(nextState)` on every state-mutating tool result and
  rejects with `VALIDATION_ERROR` + `reason: 'INVARIANT_VIOLATION'`.

## Assessment

`NaN`, `Infinity` and unsafe integers: **rejected** at the schema boundary
(finite/integer checks), and again by money helpers and the invariant guard.

Fractional kilograms: **not** rejected at the schema boundary. `quantityKg` and
`quantity` resolve to `{ type: 'number' }`, so a fractional value passes Ajv; the
handler (`sell_forage`, `src/farmbench/tools/registry/markets.ts:693-720`)
accepts any finite positive value, and `sellSpotLot`'s
`assertSaleAmounts` (`src/farmbench/engine/markets.ts:1140-1159`) explicitly
allows fractional quantities for `kg`/`lb`/`L` lots. `consumeInventoryQuantity`
(`src/farmbench/engine/storage-logistics.ts:885-926`) would then store a
fractional inventory quantity, which the post-handler invariant guard rejects
(`invariants.ts:1453-1456`, `1530-1545`) with `VALIDATION_ERROR` /
`INVARIANT_VIOLATION`, leaving state unchanged. So the outcome is a clean
rejection, but it comes from the invariant layer after the handler, not from
the schema. Reported as **LOW-1** in
[findings-and-fixes.md](findings-and-fixes.md).

Out-of-safe-range integers: canonical/money helpers reject them
(`money.ts:26-33`), and a handler that would push cash or a lot value past
`MAX_SAFE_INTEGER` is caught by `postLedgerEntry`'s safe-integer sums or the
invariant guard; see [05-score-integrity.md](05-score-integrity.md).

Runtime not re-probed.
