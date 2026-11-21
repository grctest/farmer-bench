# Stage 6 — Trajectory

Does repeated chemistry compound resistance across seasons so that managing modes keeps the chemistry working?

## Intended behavior

`lat.md/precision-agronomy.md#Pest pressure` says `projectResistanceTrajectory` compounds same-mode spray resistance across seasons and feeds treatment decisions. `src/farmbench/engine/application-constraints.ts#resistanceFactorAfterSpray` is the per-field/per-chemistry update: under-dosing, same-mode streaks and antagonistic mixes each add resistance. `lat.md/simulation.md#Farm state and invariants` says field state carries across ticks so multi-year runs preserve history.

## What works now

- **Resistance pressure is real and accumulates within a run.** Each completed spray increments `field.sprayApplications` by `1 + resistancePasses`, where under-dosing (`subLabelRateOutcome`) or weak coverage adds an extra pass (`src/farmbench/engine/crop-operations.ts:605-609,634`). `fieldPestQuality` receives `min(0.5, sprayApplications × 0.05)` and lowers the post-spray reset efficacy accordingly (`src/farmbench/engine/agronomy.ts#fieldPestQuality`, `:284-287`, `:817`). Probe: 8 calendar sprays → `sprayApplications 16` (each under-dosed pass counted twice); 1 threshold spray → 2. Field state is not reset at tick/year boundaries, so the counter also carries into multi-year runs.
- **The per-mode update function itself is correct and testable.** `resistanceFactorAfterSpray` applies `RESISTANCE_UNDERDOSE_INCREMENT 0.15`, `0.1 × (streak - RESISTANCE_SAME_MODE_TRIP + 1)` past a two-use streak, and 0.05 for a tank-mix conflict, clamped to [0,1] (`src/farmbench/engine/application-constraints.ts#resistanceFactorAfterSpray`, `:1307-1328`). `projectResistanceTrajectory` correctly replays it season by season (`:552-587`).
- **Weed seedbank and herbicide carryover compound across years** via `advanceWeedSeedbank`/`decayHerbicideCarryover` (`src/farmbench/engine/soil.ts`), and the optional `projectWeedSeedbank` helper exists (`:902`).

## What is broken or missing now

- **No mode identity reaches resistance in `standard` (IPM-1, High).** `resistanceFactorAfterSpray` has only two callers: `projectResistanceTrajectory` (itself uncalled) and the realism-zone spray path (`src/farmbench/engine/spatial-nutrients-spray-health.ts:730`). Whole-field settlement uses the raw count `sprayApplications × 0.05` in both `fieldPestQuality` (`src/farmbench/engine/agronomy.ts:817`) and the spray gate (`src/farmbench/tools/registry/field-work.ts:121`). Rotating herbicide → insecticide → fungicide is indistinguishable from spraying the same product three times. The `RESISTANCE_LIMIT` refusal message says "same-mode resistance too high" but the tested value is only total sprays, and `SPRAY_RESISTANCE_GATE = 0.9` needs ~18 sprays (`:90,121-132`), so it is effectively unreachable in a 365-day year.
- **Even the realism path uses a count proxy, not real mode history (IPM-1 residual).** The zone call passes `sameModeStreak: (zone.sprayApplications ?? 0) >= 2 ? 2 : 0` (`src/farmbench/engine/spatial-nutrients-spray-health.ts:732`), so `RESISTANCE_SAME_MODE_TRIP` is tripped by any two sprays regardless of product. There is no `resistanceByMoa` writer on the standard field seam.
- **`projectResistanceTrajectory` is dead (IPM-5, Medium).** It has no callers in `src/`; no year-rollover tool or Night pass projects resistance forward, and nothing surfaces a multi-season trajectory to the agent. `scoutingVisibleResistance` / `resistancePenaltyPct` are likewise uncalled by production paths (`resistancePenaltyPct` is only re-exported from public barrels). The docs' "managing resistance so chemistry keeps working" is a single-season count, not a trajectory.
- **The trajectory lens is therefore shallow in the scored horizon.** One season's profit signal (stage 7) reflects chemical cost and a small count-based efficacy drag, not a compounding loss of chemistry that rotation could prevent.

## Exact fixes

1. **IPM-1:** store `resistanceByMoa` on `FieldState` (mirroring the realism zone field), update it at spray completion from the product's mode (`src/farmbench/engine/sprayer-hygiene.ts#PRODUCT_MODE` already maps four products) via `resistanceFactorAfterSpray`, and pass the current mode's factor to `fieldPestQuality` and `sprayThresholdBlock`. Base `RESISTANCE_LIMIT` on a per-mode streak of 2–3 rather than 18 total sprays. Fix the realism proxy to use the actual `productId` history.
2. **IPM-5:** call `projectResistanceTrajectory` at year rollover (or expose it through a `get_resistance_trajectory` read tool) and surface the projected next-season factor in `scout_field` advice, so a mode-rotation plan has a visible multi-season payoff.
3. Add a seed-1 regression that a same-mode streak degrades `fieldPestQuality` more than an equivalent rotated streak over two years.
