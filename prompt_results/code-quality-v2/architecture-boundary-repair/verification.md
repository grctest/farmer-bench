# Verification evidence — architecture boundary repair

Bun invoked as `/workspace/.bun/bin/bun`; all commands read-only.

## Gate results

| Gate | Exit | Output excerpt | Label |
|---|---|---|---|
| `bun run arch` | 1 | `Forbidden engine dependency in src/farmbench/engine/livestock/call-vet.ts: ../../tools/registry-types.ts` | runtime-probed |
| `bun run orphans` | 1 | `Modules with no consumer: engine/livestock/call-vet.ts` | runtime-probed |
| `bun run cycles` | 1 | `import cycle (71 modules)` | runtime-probed |
| `bun run file-size` | 1 | 12 files grew past baseline | runtime-probed |
| `bun run function-size` | 1 | 12 functions exceed 800 lines | runtime-probed |
| `bun run check` | 1 | stops at `file-size` | runtime-probed |
| `bun test tests/unit/architecture.test.ts` | 1 | 0 pass, 1 fail (`violations` expected `[]`) | runtime-probed |
| `node_modules/.bin/lat check` | 0 | `All checks passed in 33.1s` | runtime-probed |

## Targeted replay of the architecture rule

A read-only script reusing `forbiddenSegmentsFor`/`importSpecifiers`/`isForbiddenImport` scanned 309 engine files:

```
ENGINE_FILES 309 VIOLATIONS 1
src/farmbench/engine/livestock/call-vet.ts: ../../tools/registry-types.ts
```

## Committed artifacts

`git ls-files` filtered for backup suffixes returned 5 escapees outside the current scan (listed in step 2 and findings A4).

## Conclusion

The documented layer direction is not enforced end to end: one upward import, one orphan, a 71-module cycle, and two size ratchets are live. All proposed repairs are described but were not applied; no source, script, or `lat.md/` file was modified.
