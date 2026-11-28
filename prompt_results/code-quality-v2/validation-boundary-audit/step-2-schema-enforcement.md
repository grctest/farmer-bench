# Step 2 — Check schema enforcement

Closed schemas reject unknown keys, but the allowed-key vocabulary is incomplete, so valid legacy keys are now rejected.

## Evidence

- **source-verified:** `src/farmbench/tools/registry.ts:234-253` `validationSchemaFor(domain, closed)` adds `additionalProperties: false` only when `closed`; `:418-420` builds `VALIDATION_ARG_KEYS` from `ALL_TOOL_ARG_KEYS`; `:260-268` `fallbackArgKeysFor(name)` supplies per-tool keys.
- **runtime-probed:** `bun test tests/unit/tools/schema-handler-parity.test.ts` → 8 pass, 1 fail. The failing assertion at `:247` reports an extra missing key:
  ```
  @@ -22,2 +22,3 @@
     "energyCostCentsPerKwh",
  +  "enforcePayback",
     "evidenceArtifactId",
  ```
- **source-verified:** `src/farmbench/tools/registry/wildlife.ts:122` reads `input['enforcePayback']`, and its description at `:109` advertises `enforcePayback=true`. The key is absent from `ALL_TOOL_ARG_KEYS`, so the closed generated schema for that tool rejects it.
- **runtime-probed:** the full test run recorded multiple dispatcher/processing/manure failures with `Expected: "OK", Received: "VALIDATION_ERROR"`, e.g. `tests/unit/processing-fixes-gates.test.ts:201,219`, `tests/unit/manure-fixes-gates.test.ts:169`, `tests/unit/runner/protection-harvest-dispatcher.test.ts:301,648`. Exact per-call `issues` were not captured because the failing fixtures are internal to those tests.

## Proposed work

Add `enforcePayback` to `ALL_TOOL_ARG_KEYS` and re-run the parity suite; then reconcile the remaining failing fixtures against the closed schemas. Do not loosen `additionalProperties: false` and do not accept previously rejected values just to make a test pass.
