# Findings and fixes — controlled-drainage-retention farmer

Counts: Critical 0, High 0, Medium 1, Low 2.

## FB-CD-01 [Medium] — Retention models controlled drainage, not a blocked outlet

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/water-operations.ts:703-716`
  (`controlledDrainageRetention`) and `src/farmbench/engine/tile-drainage.ts:185-203`
  (`effectiveDrainageCoefficientMmPerDay`).
- **Why:** Retention grows with `currentDay - outletSetDay` for
  `outletControl === 'controlled'` and saturates at 0.6. A *blocked* outlet is a
  different flag and gets a fixed `0.25` derate (`tile-drainage.ts:192`) that
  never grows with days blocked. The lens ("blocked outlet retains a growing
  share") is therefore only satisfied for controlled mode, and the two knobs
  can disagree (e.g. controlled + blocked multiplies 0.6-retained flow by 0.25).
- **Exact fix:** Unify the semantics: either have `outletBlocked` also accrue a
  retention share from a persisted `blockedSinceDay`, or rename the lens
  behavior to controlled drainage and document that blocking is a fixed
  derate. Add a `blockedSinceDay` field set by the block action.
- **Positive regression:** block outlet on day 1, unblock on day 20 → retention
  higher on day 20 than day 2.
- **Negative regression:** free outlet → retention exactly 0; unblocked →
  no retention from blocking.

## FB-CD-02 [Low] — No fixed-seed open-vs-retained counterfactual

- **Evidence class:** source-verified (absence); economics not re-probed.
- **File/symbol:** repo-wide; path via `src/farmbench/engine/scoring.ts#computeNav`.
- **Why:** The work-window/yield cost claim cannot be checked without paired
  seeded runs, which were not authorized.
- **Exact fix:** Add a scripted pair (same seed; outlet free vs controlled) that
  reports trafficable days, yield and NAV.
- **Positive regression:** wet seed → free outlet has more workable days.
- **Negative regression:** dry seed → identical outcomes.

## FB-CD-03 [Low] — Ponding observation ignores outlet management

- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/tile-drainage.ts:346-354`
  (`wetSpotPondingDays`).
- **Why:** It reads `field.tile.drainageCoefficientMmPerDay` (design), not
  `effectiveDrainageCoefficientMmPerDay(field)`, so a blocked or controlled
  outlet does not change the published ponding estimate even though it changes
  real drainage.
- **Exact fix:** Use `effectiveDrainageCoefficientMmPerDay(field)` in the
  `drainedShare` term.
- **Positive regression:** same field, blocked outlet → ponding estimate rises.
- **Negative regression:** as-new free outlet → unchanged from today.
