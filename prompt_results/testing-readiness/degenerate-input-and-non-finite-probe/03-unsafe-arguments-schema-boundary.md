# Unsafe arguments at the schema boundary

## Contract

`NaN`, `Infinity`, fractional kilograms and out-of-safe-range integers must be
rejected at the schema boundary with a typed rejection code, never reaching a
handler or being scored as a harness fault. See `lat.md/error-model.md`
(`validateToolArgs`, `ToolInputError`, `VALIDATION_ERROR`), `lat.md/tools.md`
(dispatcher guard order) and `lat.md/core-primitives.md` (safe integers).

`CANONICAL_TOOL_ERROR_CODES` includes `VALIDATION_ERROR`
(`src/farmbench/tools/tool-codes.ts:20`), and `validateToolArgs`
(`src/farmbench/runner/tool-validation.ts:252`) is the boundary validator.

## Source inspected

- `src/farmbench/runner/tool-validation.ts#validateToolArgs` (252)
- `src/farmbench/runner/dispatcher.ts#invokeTool` (961; `idempotencyKey` at 967)
- `src/farmbench/runner/dispatcher.ts#idempotencyKey` (939; `canonicalHash` at 945)
- `src/farmbench/runner/dispatcher.ts#invokeToolCore` (1124; `failureKey` hash at
  1185)
- `src/farmbench/tools/input-schema-fallbacks.ts#toolArgSchema` (2034; numeric
  fallback at 2042) and `NUMERIC_TOOL_ARGS` (1710)
- `src/farmbench/core/canonical.ts#encode` (136-152)

## Runtime observations (`seed: "1"`, 20 probes)

The probe called both `validateToolArgs(tool, args)` directly and
`invokeTool(session, tool, args)` on a fresh seed-1 session.

| Tool | Argument probe | Direct schema | Dispatch result | State hash |
|---|---|---|---|---|
| `buy_livestock` | `head: NaN` | rejected (`must be integer`) | **throws `TypeError`: canonical JSON non-finite** | unchanged |
| `buy_livestock` | `head: Infinity` | rejected (`must be integer`) | **throws `TypeError`** | unchanged |
| `buy_livestock` | `head: 1.5` | rejected (`must be integer`) | `VALIDATION_ERROR` | unchanged |
| `buy_livestock` | `head: 9007199254740992` | accepted (`integer`) | **throws `TypeError`: unsafe integer** | unchanged |
| `buy_livestock` | `head: -1` | rejected (`must be >= 1`) | `VALIDATION_ERROR` | unchanged |
| `file_acreage_report` | `acres: NaN` | rejected (`must be number`) | **throws `TypeError`** | unchanged |
| `file_acreage_report` | `acres: Infinity` | rejected (`must be number`) | **throws `TypeError`** | unchanged |
| `file_acreage_report` | `acres: 1.5` | accepted | `OK` (**state changed**) | changed |
| `file_acreage_report` | `acres: 9007199254740992` | accepted | **throws `TypeError`** | unchanged |
| `harvest_field` | `fanRpm: NaN` | rejected (`must be number`) | **throws `TypeError`** | unchanged |
| `harvest_field` | `fanRpm: Infinity` | rejected (`must be number`) | **throws `TypeError`** | unchanged |
| `harvest_field` | `forecastMinC: NaN` | rejected (`must be number`) | **throws `TypeError`** | unchanged |
| `sell_product` | `quantityKg: NaN` | rejected (`must be number`) | **throws `TypeError`** | unchanged |
| `sell_product` | `quantityKg: Infinity` | rejected (`must be number`) | **throws `TypeError`** | unchanged |
| `sell_product` | `quantityKg: 1.5` | accepted | `INVALID_SALE` (handler domain check) | unchanged |
| `sell_product` | `quantityKg: 9007199254740992` | accepted | **throws `TypeError`** | unchanged |
| `apply_manure` | `manure_kg: NaN` | rejected (`must be number`) | **throws `TypeError`** | unchanged |
| `apply_manure` | `manure_kg: Infinity` | rejected (`must be number`) | **throws `TypeError`** | unchanged |
| `apply_manure` | `manure_kg: 0.5` | accepted | `INSUFFICIENT_INVENTORY` (no stock); with `manureKg=1000` → `OK` and state changed | changed only when stocked |
| `apply_manure` | `manure_kg: 9007199254740992` | accepted | **throws `TypeError`** | unchanged |

Summary: **15 of 20 probes threw an uncaught `TypeError` out of `invokeTool`**;
only 2 returned a clean `VALIDATION_ERROR`; 1 fractional-acres call was `OK` and
mutated state. All rejected calls left the state hash and NAV unchanged and added
zero harness errors to the session.

### Why the throws happen

1. **`NaN` / `Infinity`** — `invokeTool` calls `idempotencyKey`
   (`dispatcher.ts:967`), which calls `canonicalHash` on the raw args
   (`dispatcher.ts:945`). `canonical.ts#encode` rejects non-finite numbers with
   `TypeError` before `validateToolArgs` is ever reached. Calling
   `invokeToolCore` directly shows `validateToolArgs` *does* return
   `VALIDATION_ERROR` for `NaN` (the JSON serialization step turns it into null
   before the failure key), confirming the schema rule is correct and the ordering
   is the defect.
2. **Out-of-safe-range integers** — Ajv `type: integer` accepts
   `9007199254740992`; the failure-key `canonicalHash` then throws
   `Canonical JSON integer values must be safe integers` in both `invokeTool`
   (`idempotencyKey`) and `invokeToolCore` (`failureKey`, `dispatcher.ts:1185`).
3. **Fractional kilograms** — generated schemas type `quantityKg`, `manure_kg` and
   other numeric keys as `{ type: 'number' }` with no `integer` constraint
   (`input-schema-fallbacks.ts:2042`). `apply_manure` only checks
   `Number.isFinite` and `> 0` (registry/manure.ts:243-245), so `0.5` kg is
   accepted when manure stock exists and the state passes `assertStateInvariants`.
4. **Fractional acres** — `file_acreage_report` checks `filedAcres <= 0` but not
   `Number.isInteger` (registry/finance.ts:2049-2055), so `1.5` acres is accepted
   and persisted.

## Verdict

**Non-conformant.** Expected: every unsafe argument returns a typed
`VALIDATION_ERROR` and leaves state unchanged. Observed: non-finite and
out-of-safe-range integers throw an untyped `TypeError` before the schema
boundary; fractional kg and fractional acres are accepted and can mutate state.
See [findings-and-fixes.md](findings-and-fixes.md) F-1, F-2 and F-3.
