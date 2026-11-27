# Step 6 — Validation (evidence attachment)

All commands below were actually run (runtime-probed); no file was changed to make a gate pass.

```
$ bun run types              EXIT=0
$ bun run lint               EXIT=0   (478 warnings, 3 infos)
$ bun run check              EXIT=1   (file-size baseline drift, before cycles)
$ bun run cycles             EXIT=1   (71-module engine SCC)
$ ./node_modules/.bin/lat check
                             EXIT=0   All checks passed in 33.0s
$ bun test tests/unit/core/errors.test.ts tests/unit/rng-isolation.test.ts tests/unit/parallel-determinism.test.ts
    10 pass, 0 fail (1.52s)
$ bun test tests/unit/runner/invoke-batch-rollback.test.ts tests/unit/persistence/persisted-json-boundaries.test.ts tests/unit/tools/boundary.test.ts
    31 pass, 0 fail (19.20s)
```

Error-model-specific unit file `tests/unit/core/errors.test.ts` passed within the first batch. A dedicated error-model suite run (`tests/unit/crossfixes-codes-schema.test.ts`, `tests/unit/final-cross-codes-schema.test.ts`, etc.) was not executed; the full `bun test` attempt was terminated at 600 s with unrelated missing-fixture failures, so no full-suite result is claimed.

## Interpretation

The classifier, canonical code union, dispatch narrowing and bounded fault records are green under the tests that were run. The proposed fixes are consistency hardening, not fixes for observed failing assertions. `bun run check` is red for unrelated reasons and cannot be used as an error-model gate today.
