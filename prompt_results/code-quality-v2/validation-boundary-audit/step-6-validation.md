# Step 6 — Validation (evidence attachment)

All commands below were actually run (runtime-probed); no file was changed to make a gate pass.

```
$ bun run catalog            EXIT=0   (all catalogs load and validate)
$ bun run types              EXIT=0
$ bun run lint               EXIT=0   (478 warnings, 3 infos)
$ bun run check              EXIT=1   (file-size baseline drift, before cycles)
$ bun run cycles             EXIT=1   (71-module engine SCC)
$ ./node_modules/.bin/lat check
                             EXIT=0   All checks passed in 33.0s
$ bun test tests/unit/persistence/persisted-json-boundaries.test.ts \
           tests/unit/runner/invoke-batch-rollback.test.ts \
           tests/unit/tools/boundary.test.ts
    31 pass, 0 fail (19.20s)
$ bun -e 'boundary probes'   (see step 5; output in /tmp/opencode/ev-validation-probes.txt)
```

The full `bun test` attempt was terminated at 600 s with 10 captured failures (missing `plan-prompt/**` fixtures and an `anti-mint` 5 s timeout); no full-suite green result is claimed.

## Blocker

`bun run check` and `bun run catalog:lint` were not both made green: `check` fails on unrelated file-size/cycle issues. `catalog` is green and the targeted boundary suites pass, so the validation-boundary contract itself has positive evidence.
