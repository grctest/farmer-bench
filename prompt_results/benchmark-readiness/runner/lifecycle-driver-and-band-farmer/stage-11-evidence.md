# Stage 11 — Evidence

## What was exercised

1. **Inventory and coverage probe** (`bun /tmp/fbprobes/lifecycle2.ts`):
   - 25 drivers, 24 bands, missing `protected_cultivation_year`.
   - `assertDriverBandCoverage()` threw `RangeError`.
   - `evaluateDriverBands([], 'standard')` threw the same `RangeError`.
   - `driverWithinBand` rejected 0/NaN opening and unknown driver; accepted a valid ratio.
   - `driverSeedSet` produced 200 deterministic seeds.
2. **Fixed-seed no-op run** (`bun /tmp/fbprobes/run-drivers.ts`, seed `1`, 3 days, `traceCalls: true`):
   ```json
   {"nav":22132141,"opening":22178500,"outcome":"completed","hash":"923c8f2235cec0f0905ff80002c10f38fcd3a24ab1618b76abd5d9be02bbc46c"}
   ```
   `driverRealismReport('noop_loop', ...)` returned `withinBand: true`, `probeCount: 12`, `traced: true`.
3. **Full scripted year probe** (`/tmp/fbprobes/run-survivalist.ts`, seed `1`, 365 days, default dispatcher path): failed after ~3m24s with `scripted planting failed: FROST_RISK` at `src/farmbench/runner/scripted-day-loop.ts:443`.

## What is observable

- Band semantics, seed-set determinism and no-op trace evidence are observable.
- Whole-registry band evaluation is **not** observable because coverage fails before any check runs.
- Paired-check execution is unreachable for the same reason.
- Scripted trace population is missing for the scripted drivers (stage 08).
- The scripted survivalist path is not even completable on seed `1` because of the unhandled `FROST_RISK` refusal.

## Verdict

The seam is partly live and partly cosmetic: the guard is real, the band evaluator is not evaluating most bands, and the trace seam is empty for scripted drivers.
