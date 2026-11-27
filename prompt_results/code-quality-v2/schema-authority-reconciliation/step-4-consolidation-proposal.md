# Step 4 — Consolidation proposal (not applied)

All items below are proposals. No rejection is loosened and no published code changes.

## C1 — Make one key-set authority for generated tools

**Files**: `src/farmbench/tools/registry.ts#validationSchemaFor`, `#VALIDATION_ARG_KEYS`, `#fallbackInputSchema`, `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`, `src/farmbench/tools/registry/schema-extras.ts:40`.

Proposal: derive `VALIDATION_ARG_KEYS` and `validationSchemaFor` from `fallbackArgKeysFor(name)` (per tool, not just per domain) plus the declared required/alias sets, and pass `closed = true` for every generated tool so dispatch matches the provider-visible closed schema. Keep `TOOL_ARG_KEYS_BY_NAME`, `REQUIRED_TOOL_ARGS`, `CONDITIONAL_REQUIRED_TOOL_ARGS` as inputs, not parallel authorities.

**Behavior caution**: passing `closed = true` will newly reject unknown keys that dispatch currently accepts. Treat that as a deliberate behavior change requiring argument-schema tests; do not bundle into a "hygiene" pass without operator authorization.

## C2 — Collapse duplicate validator caches

**Files**: `catalog/validate.ts#compiled`, `runner/tool-validation.ts#TOOL_ARG_VALIDATORS`.

Proposal: expose a single compile-through-`sharedAjv` helper from `catalog/validate.ts` and use it in both places, keyed by schema identity. Memoization-only; no validation result changes. Benefit: one cache instead of two compilations of the same schema.

## C3 — Bring persisted-state parsing under the same contract

**File**: `persistence/persisted-json.ts#parsePersistedState`.

Proposal: define a TypeBox `FarmStateEnvelopeSchema` covering the top-level required keys and phase enum, compile it with `sharedAjv`, and replace the hand-written `requireRecord`/`requireArray`/`requireFiniteNumber` sequence plus `return value as FarmState`. Keep `assertStateInvariants` on the returned state as the semantic owner. **Caution**: schema validation must be at least as strict as today — any key currently required must remain required.

## C4 — Keep codes as-is

`tool-codes.ts` lists are multiple but are normalized at runtime by `requireToolResultCode` / `isKnownToolCode` and verified by `tests/unit/crossfixes-codes-schema.test.ts` (4 pass). No consolidation needed; changing code literals would alter published values.

## What was NOT changed

No schema, test, config, or generated file was edited. C1-C3 need a separate implementation request with the relevant tests in the same change.
