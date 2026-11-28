# Step 4 — Add type guards

Existing suites end each test file with a `Compile-time type contracts` block using `expect-type`. Proposed new tests should follow that convention: [source-verified / committed-artifact]

- `persistScoredRun` test: assert the CLI result envelope shape and that the error path's result type does not widen to `never`/`any`.
- `applyHarvestCompletion` test: assert the completion result discriminated union narrows on the cover-termination vs lot-settlement branch.
- `invokeToolCore` test: assert `ToolEnvelope` `ok: true` / `ok: false` arms narrow correctly through `isSuccessfulEnvelope` / `isFailedEnvelope`.
- `orchestrateSeason` test: assert `SeasonOptions` fields remain required/readonly.

The existing `tests/unit/core/errors.test.ts`, `tests/unit/core/rng.test.ts` and `tests/unit/engine/tick-completeness.test.ts` already carry their backlinks and type contracts; do not duplicate or loosen them. [source-verified]
