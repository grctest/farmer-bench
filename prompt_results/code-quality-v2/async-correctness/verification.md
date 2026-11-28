# Verification evidence — async correctness

Bun invoked as `/workspace/.bun/bin/bun`; all commands read-only.

## Gate results

| Gate | Exit | Output | Label |
|---|---|---|---|
| `bun run floating-promises` | 0 | `No floating promises found` | runtime-probed |
| `bun test tests/unit/providers/session-day-loop.test.ts` | 0 | 5 pass, 0 fail | runtime-probed |
| `bun run types` | 0 | `tsc --noEmit` | runtime-probed |
| `bun run check` | 1 | stops at `file-size` | runtime-probed |
| `bun run cycles` | 1 | 71-module SCC | runtime-probed |
| `bun test` | timeout | 900 s, 23 failures | runtime-probed |
| `node_modules/.bin/lat check` | 0 | `All checks passed in 33.1s` | runtime-probed |

## Source-verified specifics

- `src/farmbench/engine/livestock-cohorts.ts:1019-1020` — the two synchronous `void` calls.
- `src/farmbench/providers/session.ts:284,401,442,452,639,695,713,848` — inline caught-value conversions; `:603` injectable `now`.
- `src/farmbench/providers/types.ts:107,135` — `nowMs` injection for retry hints.
- `src/farmbench/providers/openrouter.ts:100,152` and `ollama.ts:71,126` — `Date.now()` for latency only.
- Async seams: `providers/session.ts:325`, `persistence/archive.ts:212`, `season/orchestration.ts:177`.

## Conclusion

Promise handling is clean and the floating-promise gate is green. Remaining work is a dead-code cleanup and message normalization at eight provider sites; aggregate gates are red for unrelated reasons. No repository file was modified.
