# Verification evidence — validation boundary audit

Bun invoked as `/workspace/.bun/bin/bun`; all commands read-only. Probe scripts lived in `/tmp/opencode/` only.

## Gate results

| Gate | Exit | Output | Label |
|---|---|---|---|
| `bun run catalog` | 0 | catalog hash `408500d47430f6e1…` | runtime-probed |
| `bun test tests/unit/tools/tool-arg-keys.test.ts` | 0 | 7 pass, 0 fail | runtime-probed |
| `bun test tests/unit/tools/schema-handler-parity.test.ts` | 1 | 8 pass, 1 fail — extra missing key `enforcePayback` at line 247 | runtime-probed |
| `bun test tests/unit/core/errors.test.ts` | 0 | 4 pass, 0 fail | runtime-probed |
| `bun run check` | 1 | stops at `file-size` | runtime-probed |
| `bun test` | timeout | 900 s, 23 `(fail)` lines recorded | runtime-probed |
| `node_modules/.bin/lat check` | 0 | `All checks passed in 33.1s` | runtime-probed |

## Targeted validation probe

```
sell_direct {"ok":true}                    schema: additionalProperties=false
release_lien {"ok":true}                   schema: additionalProperties=false
```

`validateToolArgs` accepts those representative calls; the failure is specific to keys absent from `ALL_TOOL_ARG_KEYS` (notably `enforcePayback`, read at `tools/registry/wildlife.ts:122`).

## Full-suite failure samples (runtime-probed)

```
tests/unit/processing-fixes-gates.test.ts:201,219  Expected "OK", Received "VALIDATION_ERROR"
tests/unit/manure-fixes-gates.test.ts:169           Expected "OK", Received "VALIDATION_ERROR"
tests/unit/runner/protection-harvest-dispatcher.test.ts:301,648  Expected "OK", Received "VALIDATION_ERROR"
```

Exact per-call `issues` were not captured because the failing fixtures are internal to the test files; the parity failure identifies at least one concrete missing key.

## Conclusion

Four trust boundaries exist and the rollback path is now correct. The live regression is the closed schema's incomplete key catalog (`enforcePayback`); the provider and persisted seams are deliberately partial and documented. No repository file was modified.
