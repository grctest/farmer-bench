# Step 6 — Validation (evidence attachment)

All commands below were actually run (runtime-probed); no file was changed to make a gate pass.

```
$ bun test tests/unit/engine/state-immutability.test.ts tests/unit/architecture.test.ts
    4 pass, 0 fail (3.58s)
$ bun run golden             EXIT=0   (1,460-tick no-op hash fixtures)
$ bun run reference:check    EXIT=0
$ bun run catalog            EXIT=0
$ bun run types              EXIT=0
$ bun run lint               EXIT=0   (478 warnings, 3 infos)
$ bun run arch               EXIT=0
$ bun run orphans            EXIT=0
$ bun run cycles             EXIT=1   (71-module engine SCC)
$ bun run check              EXIT=1   (file-size baseline drift, before cycles)
$ ./node_modules/.bin/lat check
                             EXIT=0   All checks passed in 33.0s
```

Invariant tests named in the prompt ("invariant-violation tests") were not run as a separate targeted command in this session; `tests/unit/engine/invariants.test.ts` exists and the full `bun test` attempt was terminated at 600 s with unrelated failures (missing `plan-prompt/**` fixtures). No claim is made about that file's current result.

## Interpretation

Golden/reference green plus the three passing immutability tests support the conclusion that current state updates preserve hashes and behavior. The two proposed fixes are preventive: they tighten documentation and remove the one identity-keyed subtree hash cache that relies on conventions rather than enforcement.
