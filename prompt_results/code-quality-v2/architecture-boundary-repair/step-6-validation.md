# Step 6 — Validation (evidence attachment)

All commands below were actually run (runtime-probed). No repository file was changed to make them pass.

```
$ bun run arch               EXIT=0   Architecture boundaries passed (307 engine file(s)).
$ bun run cycles             EXIT=1   import cycle (71 modules): src/farmbench/engine/... (full list in ev-cycles.txt)
$ bun run orphans            EXIT=0   Orphan-module check passed (491 layer files).
$ bun run floating-promises  EXIT=0   No floating promises found
$ bun run types              EXIT=0
$ bun run lint               EXIT=0   (478 warnings, 3 infos)
$ bun run catalog            EXIT=0
$ bun run reference:check    EXIT=0
$ bun run golden             EXIT=0
$ ./node_modules/.bin/lat check
                             EXIT=0   All checks passed in 33.0s
$ bun run check              EXIT=1   file-size baseline drift (observe-alerts 2375/2374, observe-views 3467/3466)
```

Targeted tests:
```
$ bun test tests/unit/architecture.test.ts tests/unit/engine/state-immutability.test.ts
  4 pass, 0 fail (3.58s)
```

## Blocker

A green architecture-gate run cannot be produced without editing source/config, which this read-only audit forbids. The 71-module cycle and the stale file-size baseline are recorded as observed failures, not assumed passes. Golden, reference-year, catalog, `types`, `lint` and `lat check` are green and can be used as regression baselines after the proposed repairs.
