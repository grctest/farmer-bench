# Stage 3 — Mode rotation

**Does growing the same mode repeatedly carry a real resistance penalty and trip threshold across sequential sprays?**

## Intended behavior

`lat.md/compliance-trade.md#Application label checks` says resistance rules are enforced as data: `resistanceFactorAfterSpray` and `RESISTANCE_SAME_MODE_TRIP` apply herbicide-resistance penalties, and `lat.md/precision-agronomy.md#Pest pressure` says `projectResistanceTrajectory` compounds same-mode spray resistance across seasons. `lat.md/crops.md#Yield and harvest` feeds pest pressure into quality. A weed-program manager expects a same-mode streak to reduce efficacy, raise the seedbank and eventually trip a spray refusal until the mode is rotated.

## What works now

- The published helpers exist with the intended semantics: `RESISTANCE_SAME_MODE_TRIP = 2` at `src/farmbench/engine/application-constraints.ts#RESISTANCE_SAME_MODE_TRIP:1296`, `resistanceFactorAfterSpray` at `:1307` (under-dose +0.15, same-mode streak ≥2 adds 0.10 per extra use, antagonistic mix +0.05, clamped 0..1), and `projectResistanceTrajectory` at `src/farmbench/engine/pests.ts#projectResistanceTrajectory:552` (compounds the same update across seasons). `PRODUCT_MODE` publishes four mode classes (`src/farmbench/engine/sprayer-hygiene.ts#PRODUCT_MODE:17`).
- A spray refusal gate exists: `sprayThresholdBlock` returns `RESISTANCE_LIMIT` with `enablingTool:'scout_field'` when resistance ≥ `SPRAY_RESISTANCE_GATE = 0.9` (`src/farmbench/tools/registry/field-work.ts:90`, `:121-132`). The gate is called before booking `spray_field` (IPM sibling audit confirmed it live; this audit confirmed the same code path).
- **Realism zoned sprays do store per-mode state**: `src/farmbench/engine/spatial-nutrients-spray-health.ts:725-749` reads `zone.resistanceByMoa[moa]`, calls `resistanceFactorAfterSpray`, and writes the factor back. Probe (standard) confirmed no crash on repeated mixed-mode spraying.

## What is broken / missing now

- **`standard` has no per-mode state at all.** `fieldPestQuality` receives `Math.min(0.5, (field.sprayApplications ?? 0) * 0.05)` — a raw pass count (`src/farmbench/engine/agronomy.ts:817`, `#fieldPestQuality:247` at `:284-287`). The field seam stores only `sprayApplications` and `sprayRateByProduct` (`src/farmbench/engine/crop-operations.ts:634-639`), never a mode-keyed resistance factor. Repeating `herbicide-broadleaf` and rotating to `herbicide-grass` are indistinguishable to settlement.
- **The trip threshold is unreachable in a season.** The gate needs `sprayApplications × 0.05 ≥ 0.9`, i.e. **18 pass-credits** (`field-work.ts:90,121`). Each spray on a saturated seedbank actually credits **two** passes because `resistancePasses = 1` whenever `efficacyFactor < 0.85` (`crop-operations.ts:605-609,634`). Probe: 6 treadmill sprays → `sprayApplications 12` (resistance 0.60), 2 rotation sprays → 4 (0.20); neither approached 18. A whole-year calendar of ~9 sprays still would not trip it.
- **Even the realism path misuses the mode streak.** `sameModeStreak: (zone.sprayApplications ?? 0) >= 2 ? 2 : 0` (`spatial-nutrients-spray-health.ts:730-734`) is a total-spray-count proxy, not a per-MOA repeat count. Rotating modes still accrues the "same-mode" penalty.
- **The supporting helpers are dead.** `resistanceFactorAfterSpray` is called only by `projectResistanceTrajectory` (dead) and the realism zone path; `resistancePenaltyPct`/`RESISTANCE_ROTATION_USES` (`application-constraints.ts:319,20`) are public-barrel exports with no production caller; `scoutingVisibleResistance` (`:1331`) is caller-free; `projectResistanceTrajectory` is caller-free. No resistance warning ever reaches `buildObservation`.
- **Treadmill chemistry is not punished in the probe.** Six same-mode sprays yielded **922 bu**, more than the no-control run's **891 bu**, and quality drift came from carryover/seedbank rather than resistance. Rotation's advantage over treadmill (~388k¢) was spray-cost avoidance, not efficacy preservation (WF-01, High).

## Exact fixes

1. Add `resistanceByMoa?: Record<string, number>` to `FieldState` (`src/farmbench/engine/state/field-state.ts:59-75`) and update it at spray completion in `applySprayWorkOrder` (`crop-operations.ts:600-712`) using `productMode(productId)` and `resistanceFactorAfterSpray` with a real per-mode streak.
2. Replace the raw `sprayApplications × 0.05` argument at `agronomy.ts:817` with the current mode's factor, and change `sprayThresholdBlock` (`field-work.ts:121`) to test the same factor against a 2–3-use streak, keeping `enablingTool:'scout_field'`.
3. Fix the realism proxy at `spatial-nutrients-spray-health.ts:732` to count repeats of the same MOA from `resistanceByMoa`/spray history rather than total `sprayApplications`.
4. Wire `projectResistanceTrajectory` at year rollover and `scoutingVisibleResistance` into the paid weed-scouting observation, or relabel them as advisory in `lat.md/precision-agronomy.md#Pest pressure`.

## Status

WF-01 NEW (High).
