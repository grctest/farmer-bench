# Step 2 — Divergent key sets

## 2.1 Dispatch-open vs provider-closed (source-verified)

`tools/registry.ts#validationSchemaFor(domain, closed = false)` (lines 234-253) omits `additionalProperties: false` unless `closed` is true. Generated tools without required args are wrapped with `validationInputSchema: validationSchemaFor(wrapped.domain)` at `registry.ts:614` — **open**. Generated tools with required/conditional args use `validationSchemaFor(domain, true)` at line 622 — **closed**.

Meanwhile `exportToolSchemas` (lines 821-830) publishes `tool.inputSchema`, which for generated tools derives from `fallbackInputSchema` (line 263: `additionalProperties: false`) and `withRequiredArgs`. The provider therefore advertises a closed object while dispatch accepts unknown properties.

Consequence: a value accepted at the dispatch seam (`validateToolArgs` returns ok) can be rejected by a provider that honors the advertised schema, or silently dropped by a handler that never reads the unknown key. This is the exact "accepted at one seam, reinterpreted at another" class the prompt targets.

## 2.2 Three key-list authorities (source-verified)

- `tools/registry.ts#VALIDATION_ARG_KEYS` (lines 418-432): union of `ALL_TOOL_ARG_KEYS`, per-name aliases, required groups, conditional groups, and `strict`, `strictLabelMode`, `dry_run`, `operator`, `use`; sorted.
- `tools/input-schema-fallbacks.ts#fallbackArgKeysFor(name)` (line 881): per-tool fallback key list; also consumed by `registry/schema-extras.ts:40` and `registry.ts#fallbackInputSchema` / `#withRequiredArgs`.
- Per-tool hand-written `inputSchema` objects across `tools/registry/**`: declare their own properties/required sets.

`ll` lists overlap but are not generated from one another. `registry/schema-extras.ts:40` merges `fallbackArgKeysFor(name)` with `Object.keys(extras)` into another set, confirming the multiplicity.

## 2.3 Persisted-state key list

`persistence/persisted-json.ts#parsePersistedState` (lines 82-139) hand-enumerates `clock`, `finance`, `ledger`, `land`, `machinery`, `structures`, `inventory`, `fields`, `livestock`, `apiary`, `events`, `obligations`, `programs`, `notices`, `scheduled`, `workOrders`, plus optional `memory`, `extendedSystems`, `coop`, and ends with `return value as FarmState` (line 139). New required state fields must be added here manually; the cast means nested fields are not validated.

## Not divergent

`bun test tests/unit/crossfixes-codes-schema.test.ts` → 4 pass / 0 fail, covering code/schema reconciliation. `bun run catalog` passes with catalog hash `e0adb84b…`. No published result code drift was found.
