# 07 — Profit: does a 365-day year punish mud?

**Stage question:** does a fixed-seed 365-day year punish pushing through mud and reward
patience, or is trafficability cosmetic?

**Evidence classes:** `runtime-probed` (`probe-mud-trafficability.seed1.out` → `profitLens`),
`source-verified` (`src/farmbench/runner/lifecycle-drivers-environmental.ts`,
`src/farmbench/runner/scenario-library.ts`,
`src/farmbench/runner/lifecycle-drivers.ts`),
`doc-verified` (`lat.md/season-workflows.md`).

## What the lens actually runs

The lens spec is a `fieldLens` at
`lifecycle-drivers-environmental.ts:1058-1066`:

```ts
fieldLens(
  'mud-trafficability-machine-wear-farmer',
  'field.compaction + machine wear',
  { compaction: 0, ...SOUND },     // condition 95, resale 500_000c
  { compaction: 0.95, ...WORN },   // condition 25, resale 150_000c
  ['firm', 'muddy'],
)
```

- `fieldLens` builds a spec via `lensSpec` (`lifecycle-drivers-environmental.ts:448-458`)
  with **no `horizonDays`** and **no tool steps**.
- `runLensCounterfactual` falls back to `const horizonDays = days ?? spec.horizonDays ?? 1`
  (`scenario-library.ts:902`).
- With `options.lens` set, `runLifecycleDriver('environmental_steward' | 'environmental_neglect', ...)`
  dispatches to `runPhaseLoop(driverId, seed, days, [], options)`
  (`lifecycle-drivers.ts:956-959`) — **empty
  chores**, i.e. one day of ticks with zero tool calls.
- `proxy` is left `false` (the default in `lensSpec`), so the result is published as a
  non-proxy NAV delta.

So the "lens" is a one-day mark-to-market of two opening-state patches: field 1's compaction
(0 vs 0.95) and machine 1's condition/resale (95/500,000 c vs 25/150,000 c). It never works a
field, never works wet ground, and never observes a yield, wear or fuel consequence.

## Measured output (seed 1)

```json
{
  "lens": "mud-trafficability-machine-wear-farmer",
  "family": "environmental",
  "seam": "field.compaction + machine wear",
  "metric": "nav",
  "arms": ["firm", "muddy"],
  "seed": "1",
  "carefulNavCents": 22053421,
  "controlNavCents": 21998036,
  "navDeltaCents": 55385,
  "carefulCashCents": 9859347,
  "controlCashCents": 9859347,
  "cashDeltaCents": 0,
  "pass": true
}
```

The delta is almost entirely the opening `WORN` machine's resale/condition mark (the 55,385 c
adjustment between the two patches); `cashDeltaCents` is 0.

## What works

- The lens is registered, named and runs deterministically on seed 1.
- The per-state headroom exists and is non-zero, so the pass flag is true.
- `runLensCounterfactual` is still a usable comparator seam for a real paired simulation once
  a spec sets `horizonDays` and tool steps.

## What is broken

1. **The 365-day question is not answered.** The spec has no `horizonDays`, no chores and no
   trafficability forcing. It is a 1-day static transform (F-03).
2. **It is mislabelled.** `proxy` defaults false, yet the delta is a fiat opening-state mark,
   not a simulated economic outcome.
3. **It tests compaction + condition, not trafficability.** Nothing in the arm difference
   touches `soilTrafficabilityReason`, `isTrafficable`, work-window closures or the mud wear
   multiplier.
4. **There is no other 365-day driver for this lens.** `runScriptedFarmYears` is used for the
   non-lens `environmental_steward` path but that compares "careful opening" versus
   "neglected opening" across the whole farm, not a mud-patience policy.
5. **The lens does not exercise the `TRAFFICABILITY` code path**, so the F-01 harness error is
   invisible to the season-level scoring.

## What a real 365-day probe would need

- A paired arm on one seed where the `muddy` arm creates wet/frozen field states on a schedule
  (e.g. set F-001 soil water/temperature before each chore window) and books
  `start_work_order` with and without `trafficOverride`, while the `firm` arm waits for
  trafficability.
- Tool steps for planting, spraying, harvesting and at least one `till` order per arm, so the
  run captures both the blocked-work cost (delay) and the forced-work cost (wear, fuel,
  breakdown, compaction).
- `horizonDays: 365` and `proxy: false` only after it actually simulates the season; until
  then set `proxy: true` in `lensSpec`'s final argument.

## Fixes

- Add `horizonDays: 365` and a chore/tool script to
  `src/farmbench/runner/lifecycle-drivers-environmental.ts` for the
  `mud-trafficability-machine-wear-farmer` lens (or convert it to `pairedLens(...)` with a
  real transform).
- Set `proxy: true` on the current spec immediately if the one-day version is kept, so the
  published row is not mistaken for a season result.
- Add a bounded 5-day regression test: two arms differing only in whether the wet-day pass
  uses `trafficOverride`, asserting the careful arm has higher NAV / lower wear.

**Evidence class:** `runtime-probed` (lens run) + `source-verified` (dispatch path).
