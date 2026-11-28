# Verification evidence — type-contract hardening

Bun invoked as `/workspace/.bun/bin/bun`; commands were read-only.

## Gate results

| Gate | Exit | Output | Label |
|---|---|---|---|
| `bun run types` | 0 | `tsc --noEmit`, no diagnostics | runtime-probed |
| `bun run lint` | 0 | `biome check src tests scripts`: 478 warnings, 3 infos | runtime-probed |
| `bun run check` | 1 | fails at `bun run file-size` | runtime-probed |
| `bun test` | timeout | 900 s, 23 `(fail)` lines recorded | runtime-probed |
| `node_modules/.bin/lat check` | 0 | `All checks passed in 33.1s` | runtime-probed |

## Scans

- `src/**/*.ts`: 1 non-null assertion (`tools/registry/quotes.ts:569`); 0 `any` type declarations; 0 `@ts-ignore`/`@ts-expect-error`.
- 36 inline `error instanceof Error ? error.message : String(error)` sites; 40+ existing `errorMessage(...)` call sites.
- Tests: 742 files, 384 with `expect-type`, 366 with `Compile-time type contracts`, 376 with neither block.
- `scripts/**/*.ts`: 0 files referencing guard presence.

## Conclusion

The compile-time type gate itself is green and strict flags are intact. Remaining work is a one-line narrowing fix, message normalization at 36 sites, and optional guard-block expansion; none was applied during this read-only re-audit.
