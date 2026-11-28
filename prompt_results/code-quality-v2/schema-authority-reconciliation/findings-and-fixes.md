# Findings and fixes — schema authority reconciliation (current source)

Severity-ranked; all fixes are prose proposals, none applied. **[SRC]** source-verified, **[RT]** runtime-probed, **[ART]** committed-artifact.

## Previously reported — now resolved
### RESOLVED (was F1, High): dispatch accepted unknown keys the provider schema rejected
`tools/registry.ts:614,622` now call `validationSchemaFor(wrapped.domain, true)`, so generated tools validate against a closed schema at dispatch as well as in the provider projection; the `:824` comment is accurate. [SRC] + [RT] (`tool-schema-parity` 4/4, 987 expects). No fix remains.

### LARGELY RESOLVED (was F2, Medium): three parallel argument-key authorities
`input-schema-fallbacks.ts#ALL_TOOL_ARG_KEYS:655` feeds `VALIDATION_ARG_KEYS` (`registry.ts:418-432`) and `registry/schema-extras.ts:40` now derives from `fallbackArgKeysFor`. Two aggregations remain over shared primitives; downgraded to residual, no separate High/Medium finding.

## Current findings

### F1 — Medium **[RT]** Literal result code off the registered seam
**Location**: `tests/unit/crossfixes-codes-schema.test.ts:64` — expected `[]`, received `["WINDOW_OVERLAP"]`; owner is `src/farmbench/tools/tool-codes.ts#CANONICAL_TOOL_ERROR_CODES`.
**Fix**: register the emitted code (or normalize the emitter to a registered code) in an authorized change; require the suite to pass. Keep all published codes unchanged otherwise.

### F2 — Medium **[SRC]** Persisted-state parsing ends in an unchecked cast
**Location**: `src/farmbench/persistence/persisted-json.ts#parsePersistedState:82-139`, `return value as FarmState` at `:139`. The top-level key list is duplicated from the state model and nested fields are unvalidated; `sharedAjv` is bypassed even though `lat.md/code-quality-improvements.md#Error handling and trust boundaries` says reads re-run `assertStateInvariants` (that semantic check remains the right owner and must stay).
**Fix**: add a TypeBox state-envelope schema compiled with `sharedAjv` in `catalog/validate.ts`, require today's keys and phase enum, replace the manual sequence, keep `assertStateInvariants` after parse. Do not loosen a required key.

### F3 — Low **[SRC]** Duplicate compile caches for the same `sharedAjv`
**Locations**: `catalog/validate.ts#compiled:20`; `runner/tool-validation.ts#TOOL_ARG_VALIDATORS:16`. The same schema can be compiled twice; no correctness impact.
**Fix**: expose `compileWithSharedAjv(schema)` from `catalog/validate.ts` and use it at both sites. Memoization-only.

### F4 — Info **[SRC][RT]** Ajv options and most result codes are consistent
One `new Ajv({ allErrors: true, strict: true })`; sealed-result schemas close `additionalProperties`; `bun run catalog` passes with hash `408500d4…`; `tool-schema-parity` passes. No fix beyond F1.

## Verification posture
Valid inputs still pass and malformed inputs still fail for tool arguments (`tool-schema-parity` 4/4); the result-code seam currently fails one assertion (F1). No source, test, config, `lat.md/`, README, or artifact was edited.
