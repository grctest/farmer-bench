# Stage 7 - Mitigation payoff

Under `--seed 1`, compare a stony uncaught-rock year with a clean year; cash must differ.

## Evidence matrix

| Item | Value | Source | Evidence |
|---|---|---|---|
| Stone pick removes a class | `max(0, min(3, stoneLoad) - 1)` | `src/farmbench/engine/crop-operations.ts:1922-1935` | source-verified |
| Stone conditions | stony flag at `stoneLoad >= 2` | `src/farmbench/engine/crop-operations.ts:1950-1969` | source-verified |
| Trap avoids damage | `if (!rockPresent || trapEngaged) return 0` | `src/farmbench/engine/harvest.ts:521-523` | source-verified |
| Picker pass prevents dock | comment + sensitivity path | `src/farmbench/engine/crop-completion-harvest.ts:689-697` | source-verified |

## Trace

Mitigation has real, source-verified levers: picking lowers the load class, which lowers both the
quantity dock and the rock damage probability; an engaged trap zeroes the rock outcome. The
quantitative stony-vs-clean cash comparison was **not run** (no dispatcher probe authorized).

## Verdict

Functionally plausible and source-verified; the seed-1 cash delta is **not re-probed**.
