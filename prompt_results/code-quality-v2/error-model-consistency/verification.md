# Verification evidence — error-model consistency

Bun invoked as `/workspace/.bun/bin/bun`; all commands read-only.

## Gate results

| Gate | Exit | Output | Label |
|---|---|---|---|
| `bun test tests/unit/core/errors.test.ts` | 0 | 4 pass, 0 fail | runtime-probed |
| `bun test tests/unit/tools/tool-codes.test.ts` + runner suites | 1 | dispatcher suites show 2 `VALIDATION_ERROR` mismatches | runtime-probed |
| `bun run types` | 0 | `tsc --noEmit` | runtime-probed |
| `bun run check` | 1 | stops at `file-size` | runtime-probed |
| `bun test` | timeout | 900 s, 23 failures | runtime-probed |
| `node_modules/.bin/lat check` | 0 | `All checks passed in 33.1s` | runtime-probed |

## Source-verified seams

- `core/errors.ts:167,178,183` — `MAX_HARNESS_FAULTS`, `errorMessage`, `harnessFaultFrom`.
- `tools/tool-codes.ts:31,56,881,941-942` — canonical codes, closed union, `requireToolResultCode`, `classifyToolError`.
- `runner/dispatcher.ts:83-84,634,1460,1727-1739` — narrowing, fail-closed code check, rollback envelope remap.
- `core/fallback-warnings.ts` — warning sink (10 `src/` call sites).
- 36 inline `error instanceof Error ? error.message : …` conversions remain, 40+ `errorMessage(...)` calls exist.

## Conclusion

The error taxonomy and canonical-code seams are sound; the live gaps are message normalization at 36 sites and red aggregate gates. The previously reported rollback-envelope and "all gates green" findings no longer reproduce. No repository file was modified.
