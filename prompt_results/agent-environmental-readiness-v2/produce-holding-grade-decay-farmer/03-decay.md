# 3 — Decay

## Question

**Does `produceHoldingLoss` change the persisted grade on the Night cadence?**

## Sources

- `src/farmbench/engine/crop-quality.ts#produceHoldingLoss` (line 835)
- `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` (line 1319; produce branch 1494–1518)
- `src/farmbench/engine/agronomy.ts#createAgronomySystem` (Night call, line ~2401)
- `src/farmbench/engine/scoring.ts#computeNav` (line 1141)
- `lat.md/crops.md#Crop quality and rotation memory`, `lat.md/crops.md#Yield and harvest`

## What works

- The Night call is real: `agronomy.ts` invokes `advanceStoredCropQuality(state.inventory, completedClock, structures, state)` only when `completedClock.phase === 'night'`. `advanceStoredCropQuality` routes `handlingClass === 'produce'` through `produceHoldingProfileForCrop` → `produceHoldingLoss({ profile, holdingHours: elapsed * 24, temperatureC, relativeHumidityPct })`, then writes `storageLossPct`, `chillingPct`, `grade` and a scaled `valueCents` back to the lot (`source-verified`).
- `probes/probe-decay.seed1.out` (real tick, in-band 11.5 C / 72.5 %, 15 Nights from harvest day 280):

  | night | elapsed | storageLossPct | grade | valueCents |
  |---|---|---|---|---|
  | 281 | 1 | 0.0157 | null | 19,686 |
  | 287 | 7 | 0.1100 | null | 17,802 |
  | 292 | 12 | 0.1886 | null | 16,232 |
  | 293 | 13 | 0.2043 | **rotted** | 15,918 |
  | 294 | 14 | 0.2200 | rotted | 15,604 |
  | 295 | 15 | 0.2200 | rotted | 15,604 |

  - `storageLossPct` and `valueCents` change every Night; the value scales by `(1 − newLoss)/(1 − oldLoss)` so the cumulative write-down is exact.
  - `get_observation` after the Night pass reads the persisted `grade: "rotted"` and `holdingWindowExceeded: true`.
  - A produce lot with no `storageQuality` record is skipped (no decay, no error), which is the right guard.
- `computeNav` reads the lot's reduced `valueCents` into the inventory bucket (probe records `navBeforeCents` in `probes/probe-profit.seed1.out`), so the decay is not only a display field.

## What is broken or missing for an AI agent

1. **The grade ladder is binary and late.** `produceHoldingLoss` emits a grade only for `chilled` (any sub-band cold reading) or `lossPct >= 0.2` → `rotted`. A lot at 19% loss keeps `grade: null` (resolved as `US No. 1` at sale), so an agent that watches only `grade` sees no signal for 12 of the 14 in-band days; only `storageLossPct` moves. (`probes/probe-decay.seed1.out`.)
2. **Quantity never shrinks for produce.** Unlike grain (`market-system.ts` Night shrink) and root lots, the produce path scales `valueCents` only — `quantity` stays 5,000 lb at 22% loss. Loss is value-only, so the physical shrink is invisible in inventory quantity and in the tonnage an operator expects to haul.
3. **Grade threshold is not aligned with the settlement dock.** The `0.10 → B` / `0.25 → C` tiers exist only in `postharvest.ts#postharvestProduceGrade` (the post-harvest line); the Night path never uses them. The 0.1 tier is also settlement-invisible for a 4 c/lb crop (see [05-profit.md](05-profit.md)).
4. **A produce lot with `storability === undefined` is skipped.** The shared guard at the top of `advanceStoredCropQuality` returns the lot unchanged; a produce lot harvested without `storability` (never happens via the harvest overlay, which stamps `1`) silently never decays, with no alert.

## Exact fixes

- `src/farmbench/engine/crop-quality.ts#produceHoldingLoss` (line 905): replace the single `lossPct >= 0.2 ? 'rotted'` step with the same ladder `postharvestProduceGrade` uses (`>= 0.25 → 'C'`, `>= 0.10 → 'B'`, `>= 0.20` → unsound when it is a rot label) or, if only the unsound label is intended, document the proxy `storageLossPct` in the observation.
- `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` produce branch (line ~1516): shrink `quantity` by `keep` (as the root branch does) if mass loss is intended, or stamp a `quantityLossPct` readout so the harvest summary and haul math agree.
- `src/farmbench/engine/crop-quality.ts` produce branch: when `profile === undefined` for a lot stamped `handlingClass: 'produce'`, return the lot unchanged **and** raise a low-severity `PRODUCE_PROFILE_MISSING` notice rather than failing quietly.

## Status

- Evidence class: `source-verified` + `runtime-probed` (seed 1)
- Outcome: **PASS** — decay is persisted on the Night cadence; caveats on grade granularity and quantity.
