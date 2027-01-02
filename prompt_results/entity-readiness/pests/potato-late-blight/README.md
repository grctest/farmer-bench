# Potato late blight — FarmBench single-entity readiness audit

Audit of `potato_late_blight` (disease, potato; 7.2/29 °C band, 320 degree-days,
10 h leaf wetness, 4,200 ¢/acre control, 0.7 efficacy, 0.5 max loss) against
`prompts/plan-prompt/pest-06-potato-late-blight.md`.

- Date of re-derivation: 2026-12-29
- Seed/ruleset/opening scenario/horizon: **not probed** — no fixed-seed
  dispatcher run was executed (operator authorization was not supplied), so all
  evidence below is `source-verified` or `committed-artifact` unless noted.
- Source tree: current `src/` on 2026-12-29; `prior/` and `probes/` untouched.

## Overall verdict

**Fully functional** (implementation pass 2027-01-02; see
`findings-and-fixes.md#implementation-status`).

The whole-field and zoned potato late-blight loop exist end to end: the
published profile is unambiguous, weather/GDD infection pressure is seeded and
bounded, daily pressure reaches yield via the quality product, and both the
whole-field and zoned harvest apply the protectant-window grade/value
adjustment to the lot that sale outlets read. The implementation pass closed
the previously open gaps:

- Zoned potato harvest now runs the protectant-window settlement (F-01).
- Potato harvest grading and the crop spray-window alert use the profile-driven
  `stand.infectionPressure` (7.2/29 °C, 320 GDD, 10 h leaf wetness) as the
  blight authority, with the legacy `cropQuality.blightPressure` only as a
  fallback (F-02).
- `scout_field` records the persisted infection pressure and alerts follow it
  (F-03).
- A `bacillus_subtilis` biofungicide beneficial targets `potato_late_blight`
  (F-04).
- The spray booking gate enforces `susceptibleStages` and refuses out-of-stage
  potato fungicides (F-05).
- `pestDailyGrowth` is wired into the advisory output (F-06).
- The disease-profile `pestSettledValueFactor` bypass is documented (F-07).
- The potato spray-window alert names its 0.3 window floor as "spray-window
  action pressure" rather than an unqualified action threshold (F-08).
- The stale potato blight record is scoped to potato and cannot leak into a
  following non-potato lot (F-09).

Regression coverage lives in
`tests/unit/entity-readiness/pests-potato-late-blight.test.ts` (12 tests) and
`tests/unit/engine/potato-late-blight-zoned.test.ts` (5 tests).

## Separate results

- **Technical support:** Fully functional. All 11 stages are wired and verified
  by source and targeted regression tests; stage 11 remains source-derived for
  the seeded 365-day economics (no fixed-seed dispatcher run was executed).
- **Economic result:** Not measured. No fixed-seed 365-day run was probed.
  Source arithmetic only: potato catalog value = 550 cwt/ac × 1,200 ¢/cwt =
  660,000 ¢/acre, so the published breakeven pressure is
  4,200 / (660,000 × 0.5 × 0.7) ≈ 0.018 (1.8 %), and the whole-field
  protectant path caps in-window loss at 10 % of `blightPressure`. Whether a
  season is profitable is unverified.

## Report contents

- [verification.md](verification.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [stage-01-identity-and-profile.md](stage-01-identity-and-profile.md)
- [stage-02-pressure-and-infection-model.md](stage-02-pressure-and-infection-model.md)
- [stage-03-advisory-only-separation.md](stage-03-advisory-only-separation.md)
- [stage-04-live-settlement-path.md](stage-04-live-settlement-path.md)
- [stage-05-economic-threshold-and-treatment.md](stage-05-economic-threshold-and-treatment.md)
- [stage-06-crop-loss-and-quality.md](stage-06-crop-loss-and-quality.md)
- [stage-07-resistance-across-seasons.md](stage-07-resistance-across-seasons.md)
- [stage-08-beneficial-and-wildlife-interaction.md](stage-08-beneficial-and-wildlife-interaction.md)
- [stage-09-observation-and-alerts.md](stage-09-observation-and-alerts.md)
- [stage-10-failure-modes-and-recovery.md](stage-10-failure-modes-and-recovery.md)
- [stage-11-profit-invariants-and-repeatability.md](stage-11-profit-invariants-and-repeatability.md)

## Evidence classes used

- `source-verified` — re-read from the current tree in this pass.
- `committed-artifact` — test/catalog fixture committed in the repo, not re-run.
- `runtime-probed` — none performed.
- `historical` — prior report content (used only for finding-id continuity; not
  treated as proof of current behaviour).

