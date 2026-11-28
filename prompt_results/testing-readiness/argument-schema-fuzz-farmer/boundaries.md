# Boundaries

Checks invalid enums/numbers/array sizes are rejected without throwing or half-applying.

## Documented intent
- `lat.md/error-model.md#Boundaries`, `lat.md/runner-internals.md#Guards`: 64 KiB argument bound, 3-strike locks, transactional rollback.

## Current source / runtime
- `validateToolArgs` compiles schemas with shared Ajv and returns structured issues; `hasValidArgShape` rejects non-object args. `[source-verified]` (`runner/tool-validation.ts`).
- `[runtime-probed]` oversized `crop` array (3,000 elements) was accepted for `get_observation` because that key's schema is `{}` (see FS-1′); no crash occurred. Wrong-typed declared keys with typed schemas (e.g. `fieldId`) are rejected. `[runtime-probed]`
- Dispatcher batch rollback and round-budget locks are intact. `[source-verified]`.

## Finding
- FS-1′ covers the oversized/wrong-type acceptance; no session crash or half-applied mutation reproduced. `[runtime-probed]`.

## Verdict
Crash/rollback safety: **pass**. Type bounds on untyped keys: **gap** (FS-1′).
