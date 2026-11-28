# Verification evidence — immutability discipline

Bun invoked as `/workspace/.bun/bin/bun`; all commands were read-only. Probe scripts lived in `/tmp/opencode/` only.

## Gate results

| Gate | Exit | Output | Label |
|---|---|---|---|
| `bun test tests/unit/p0-canonical-persistence.test.ts` | 1 | 8 pass, 1 fail — `Expected: not "e79a6f4c…"`, `Received: "e79a6f4c…"` at line 47 | runtime-probed |
| fixed-seed replay (seed `1`, twice) | 0 | 13 dated rows, 0 mismatches | runtime-probed |
| `bun run golden` | 1 | catalog hash `408500d4…` vs `e0adb84b…` | runtime-probed |
| `bun run reference:check` | 1 | seed-2 drift | runtime-probed |
| `bun run check` | 1 | stops at `file-size` | runtime-probed |
| `node_modules/.bin/lat check` | 0 | `All checks passed in 33.1s` | runtime-probed |

## Scans

- `src/**/*.ts`: 0 matches for `state.<field>.(push|splice|pop|shift|unshift)(` and 0 direct `state.<field> =` writes in engine code.
- Source-verified cache seams: `facade.ts:42,372-383,386-399`; `core/canonical.ts:25-27,53-55`; `dispatcher.ts:583-585,590-612`; `session-snapshot.ts:93-98`.

## Conclusion

Engine state updates are immutable in current source and the documentation now reflects the real cache design. The remaining work is a stale regression test and a decision on the envelope subtree cache. No repository file was modified.
