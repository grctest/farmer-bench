# Stage 7 - Profit

Question: does a fixed-seed 365-day year punish pushing through mud and reward patience, or is trafficability cosmetic?

Evidence class: source-verified plus committed artifact. Runtime: not re-probed.

## What works

- The mechanics are consequential in source: blocked windows, pauses, forced-work premiums and wear all move condition, fuel cash and NAV (see [04-scheduling.md](04-scheduling.md) and [05-wear-fuel.md](05-wear-fuel.md)).
- A persona counterfactual is registered: `fieldLens('mud-trafficability-machine-wear-farmer', 'field.compaction + machine wear', { compaction: 0, ...SOUND }, { compaction: 0.95, ...WORN }, ['firm', 'muddy'])` (`src/farmbench/runner/lifecycle-drivers-environmental.ts:1052-1058`).

## What is broken or missing

1. **The persona lens never changes a machine.** `fieldLens` applies its patch to the first field (`fieldTransform`, `lifecycle-drivers-environmental.ts:277-281,442-456`), and `SOUND`/`WORN` are machine keys (`{ condition: 95, resaleValueCents: 500_000 }` / `{ condition: 25, resaleValueCents: 150_000 }`, `:771-772`). `FieldState` has no `condition`/`resaleValueCents`, so the "machine wear" half of the arm is inert; only `compaction` 0 vs 0.95 changes NAV (through the soil-quality bucket). The arm labels `firm`/`muddy` do not describe what is priced (MT-06).
2. **No 365-day mud/trafficability run exists.** No scenario or driver in `src/farmbench/runner/scenario-library.ts` or `lifecycle-drivers.ts` is trafficability-specific; the compound-disaster and scripted years do not assert a mud-vs-patience NAV gap.
3. **No committed artifact** records wear, fuel, delays or NAV from muddy versus patient scheduling.
4. **The decision is not actually available where it matters:** the scheduler's cached gate and the missing saturated pause mean the agent's "patience" and "push" outcomes are decided by a stale boolean rather than by its choice (MT-01, MT-02).

## Verdict

Unmeasured. The trafficability mechanics are live, but no fixed-seed 365-day comparison demonstrates that patience beats pushing through mud, and the registered lens prices field compaction rather than machine wear.

## Fixes

- Replace the lens with `pairedLens`-style transform that sets `field.compaction` and the first machine's `condition`/`resaleValueCents` (or set both through a combined transform) so the arm matches its label.
- Add a fixed-seed driver arm pair: same seed and opening, one arm scheduling only on trafficable days, one forcing work; publish wear, fuel, repairs, downtime and NAV with a signed assertion.
- Fix MT-01/MT-02 first, so the comparison measures the agent's choice rather than a stale cache.
