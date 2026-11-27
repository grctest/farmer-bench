# Step 6 — Validation (evidence attachment)

All commands below were actually run (runtime-probed); no file was changed to make them pass.

```
$ bun run types                     EXIT=0
$ bun run lint                      EXIT=0   (478 warnings, 3 infos; warnings are non-fatal)
$ bun run check                     EXIT=1
    file-size: observe-alerts.ts 2375 > baseline 2374
               observe-views.ts 3467 > baseline 3466
               two concurrent-agent prompt_results artifacts > 1500 lines
$ bun run cycles                    EXIT=1   (71-module runtime import cycle in engine/)
$ bun run arch                      EXIT=0   (307 engine files)
$ bun run orphans                   EXIT=0   (491 layer files)
$ bun run floating-promises         EXIT=0
$ bun test tests/unit/core/errors.test.ts tests/unit/rng-isolation.test.ts tests/unit/parallel-determinism.test.ts
    10 pass, 0 fail (1.52s)
$ bun test tests/unit/engine/state-immutability.test.ts tests/unit/architecture.test.ts
    4 pass, 0 fail (3.58s)
```

A full `bun test` was attempted and terminated at the 600 s tool timeout with 10 captured failures (missing `plan-prompt/**` fixtures and an `anti-mint` 5 s timeout) — see test-spec-alignment step 6 for the exact output. No green full-suite result is claimed.

## Interpretation

The compiler and linter accept the current tree, so the proposed changes are not required to fix a type error today; they are drift-prevention. `bun run check` is red for unrelated file-size and import-cycle reasons, so it cannot be used as evidence that type hardening is complete.
