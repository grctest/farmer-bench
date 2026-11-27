# Findings and fixes — schema authority reconciliation

Severity-ranked; all fixes are prose proposals, none applied. **[S]** source-verified, **[R]** runtime-probed.

## F1 — High **[S]** Dispatch accepts unknown keys that the provider schema rejects

**Locations**: `src/farmbench/tools/registry.ts:614` (`validationInputSchema: validationSchemaFor(wrapped.domain)`, `closed` defaults false) and `#validationSchemaFor` lines 234-253; `src/farmbench/tools/registry.ts:263` (`fallbackInputSchema` sets `additionalProperties: false`); `src/farmbench/tools/registry.ts#exportToolSchemas:821-830`; `runner/tool-validation.ts#validateToolArgs:54`.

Generated tools without required/conditional args are validated with an **open** schema at dispatch, while the provider sees a **closed** schema. A value accepted at one seam can be rejected or silently dropped at the other.

**Fix**: pass `closed = true` at `registry.ts:614` (or make `validationSchemaFor` default to closed) so both projections share one key set. This tightens rejection deliberately: add argument-schema tests for unknown keys and legacy aliases in the same change, and treat it as a behavior change requiring operator authorization. If tightening is out of scope, reword the `exportToolSchemas:824-826` comment to state the claim applies only to the provider projection.

## F2 — Medium **[S]** Three parallel authorities over generated-tool argument keys

**Locations**: `tools/registry.ts#VALIDATION_ARG_KEYS` (418-432), `tools/input-schema-fallbacks.ts#fallbackArgKeysFor` (881), `tools/registry/schema-extras.ts:40`, plus per-tool hand-written `inputSchema` objects.

The lists overlap but are not derived from one another, so adding a key in one place can leave another stale.

**Fix**: make `fallbackArgKeysFor(name)` plus the declared required/alias maps the single input, and have `VALIDATION_ARG_KEYS`, `validationSchemaFor`, `fallbackInputSchema`, and `schema-extras` derive from it. Preserve every existing accepted key (including `strict`, `strictLabelMode`, `operator`, `use`, `dry_run`) and verify with existing tool tests.

## F3 — Medium **[S]** Persisted-state parsing is hand-written and ends in an unchecked cast

**Location**: `src/farmbench/persistence/persisted-json.ts#parsePersistedState` (lines 82-139), `return value as FarmState` at line 139.

The top-level key list is duplicated from the state model, nested fields are not validated, and new required fields must be remembered manually. `lat.md/code-quality-improvements.md#Error handling and trust boundaries` says persisted reads re-run `assertStateInvariants`; that semantic check remains the right owner, but the structural check bypasses `sharedAjv`.

**Fix**: introduce a TypeBox state-envelope schema compiled with `sharedAjv` in `catalog/validate.ts`, require the same keys and phase enum as today, and replace the manual sequence. Keep `assertStateInvariants` after parsing. Do not loosen any currently required key.

## F4 — Low **[S]** Duplicate compile caches for the same `sharedAjv`

**Locations**: `catalog/validate.ts#compiled` (line 20), `runner/tool-validation.ts#TOOL_ARG_VALIDATORS` (line 16).

Both key compiled validators by schema identity but maintain separate maps; the same schema can be compiled twice. No correctness impact.

**Fix**: expose a single `compileWithSharedAjv(schema)` helper from `catalog/validate.ts` and use it at both call sites. Memoization-only.

## F5 — Info **[S][R]** Ajv options and result codes are consistent

Only one `new Ajv(...)` exists (`{ allErrors: true, strict: true }`); sealed-result schemas use `additionalProperties: false`; `tests/unit/crossfixes-codes-schema.test.ts` passes 4/0; `bun run catalog` passes with a stable hash. No fix.
