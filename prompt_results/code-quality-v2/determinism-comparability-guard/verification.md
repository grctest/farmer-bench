# Verification evidence — determinism and comparability guard

Bun invoked as `/workspace/.bun/bin/bun`; probe scripts were written only to `/tmp/opencode/` (outside the repository) and all commands were read-only against the workspace.

## Fixed-seed replay probe (runtime-probed)

```
DATED_OCCURRENCE_ROWS 13 MISMATCHES 0
initial                 09ca647bb41f… SAME
0-1-afternoon           b136acec276b… SAME
0-1-evening             15f4ddb4f702… SAME
0-1-night               29b95be010b7… SAME
0-2-morning             76e98f0c7d94… SAME
0-2-afternoon           cffc9685caf9… SAME
0-2-evening             559106778e72… SAME
0-2-night               21dfe09d8356… SAME
0-3-morning             abcb6adcd7b0… SAME
0-3-afternoon           1478a3032839… SAME
0-3-evening             cc841e669a18… SAME
0-3-night               cf5afafe8d4d… SAME
0-4-morning             231c07c941a9… SAME
UNIFORM_SAME true
UNIFORM_DAY_DIFF true
UNIFORM_STREAM_DIFF true
```

## Gate results

| Gate | Exit | Output | Label |
|---|---|---|---|
| `bun run golden` | 1 | expected `e0adb84b…`, received `408500d4…` | runtime-probed |
| `bun run reference:check` | 1 | seed-2 hash/NAV/profit + doc drift | runtime-probed |
| `bun test tests/unit/rng-isolation.test.ts` | 0 | 4 pass, 0 fail | runtime-probed |
| `bun test tests/unit/parallel-determinism.test.ts` | 0 | 2 pass, 0 fail | runtime-probed |
| `bun test tests/unit/parallel-rollup-cache.test.ts` | 0 | 6 pass, 0 fail | runtime-probed |
| `bun run catalog` | 0 | `catalogHash: 408500d47430f6e1…` | runtime-probed |
| `bun run check` | 1 | fails at `file-size` | runtime-probed |

## Source-verified specifics

- `src/farmbench/core/rng.ts:7,98` — `RNG_STREAMS`, `uniform(seed, stream, day, phase, index)`.
- `src/farmbench/engine/tick.ts:26,113`; `src/farmbench/engine/systems.ts:144`.
- `src/farmbench/core/canonical.ts:181` `compareCodeUnits`; `:176-179` forbids `localeCompare` for hash-bound ordering.
- `src/farmbench/engine/varieties.ts:324` — the single `localeCompare` tie-break.
- `src/farmbench/engine/run-config.ts:62,76,98,322`; `src/farmbench/settings.ts:80`.

## Conclusion

Seeded replay is sound; comparability enforcement is not green: golden and reference-year baselines drift, and two source-level determinism risks (locale tie-break, random default seed) remain. No fixture or source file was modified.
