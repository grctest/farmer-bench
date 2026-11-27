# Stage 8 — Evidence and settlement

Question: does the probe show per-cell weather changing grid state and downstream outcomes, or is the field advisory-only?

## Probe results [runtime-probed]

- **Determinism:** two identical `cellDelta` calls matched exactly (`pure.ts`).
- **Cell inputs:** `cellWeatherInputs` produced precip/temp values that `updateDirtyChunks` feeds to water and GDD (source chain + `pure.ts` values).
- **Hail:** active seeded band contiguous at columns 11–15 with physical-quality debit implied by `1 - 0.5*hailSwath01` (`state.ts`, `pure.ts`).
- **Night close:** a realism cropped field wrote `gridQuality` with zone means and factor 1 (`state2.ts`).
- **Season:** `bun run farmbench run --seed 1` completed 1460 steps; the 1 m realism year did **not** complete within 300 s, so no 365-day grid-weather evidence is claimed.

## Verdict

The per-cell weather path is **real, deterministic and state-mutating**: it changes moisture, quality accumulators, nightly `qDay`, crop completion and NAV through documented seams. It is not advisory-only. Two limitations prevent the persona from closing the loop:

1. no tool exposes the per-cell deltas or their quality outcomes (F2), so the agent cannot read the evidence it helped create;
2. `driftExposure01` is advisory-only (F1), so downwind exposure never prices a spray outcome;
3. at 1 m, a full seeded season was too slow for this audit budget (F3).

## Fix

Expose qDay/zone weather fields through `get_grid_status` and `buildObservation`; wire drift into spray settlement; add a bounded `realism_v1 --cellM 5` scripted season probe that asserts a hailed zone's lower quality and NAV delta in the result.
