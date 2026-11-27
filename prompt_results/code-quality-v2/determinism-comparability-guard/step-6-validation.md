# Step 6 — Validation (evidence attachment)

All commands below were actually run (runtime-probed); no repository file was changed to make a gate pass.

```
$ bun run golden             EXIT=0   (whole no-op run hash fixtures)
$ bun run reference:check    EXIT=0   (scripted-year baseline)
$ bun run catalog            EXIT=0
$ bun run types              EXIT=0
$ bun run lint               EXIT=0   (478 warnings, 3 infos)
$ bun run arch               EXIT=0   (307 engine files)
$ bun run orphans            EXIT=0   (491 layer files)
$ bun run floating-promises  EXIT=0
$ bun run cycles             EXIT=1   (71-module engine SCC)
$ bun run check              EXIT=1   (file-size baseline drift, before cycles)
$ ./node_modules/.bin/lat check
                             EXIT=0   All checks passed in 33.0s
$ bun test tests/unit/core/errors.test.ts tests/unit/rng-isolation.test.ts tests/unit/parallel-determinism.test.ts
    10 pass, 0 fail (1.52s)
```

Repeated-seed probes (`bun -e`, seed `1`, two fresh processes each):
```
weather + 3 named streams:   diff empty; HASH ae2e9bd...df4af8b4 in both
weather + market close + events: diff empty; HASH a237c8f0...3da0ed6c3e1cfc3 in both
event-roll series at pYear=1: diff -q identical
Full files: /tmp/opencode/det-run-{1,2}.txt, det-occ-{1,2}.txt, det-events{,-2}-{1,2}.txt
```

## Limits

- A full 1,460-tick deterministic-vs-parallel parity run was not executed here; the existing `parallel-determinism` unit test was run and passed, but no new whole-season trace was collected.
- No live provider was contacted; only deterministic in-process engine functions and fixed seed `1` were used.
- `bun run check` could not be made green without modifying forbidden files.
