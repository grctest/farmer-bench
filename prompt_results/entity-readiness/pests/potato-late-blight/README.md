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

**Partially functional**

The whole-field potato late-blight loop exists end to end: the published profile
is unambiguous, weather/GDD infection pressure is seeded and bounded, daily
pressure reaches yield via the quality product, and harvest applies a
protectant-window grade/value adjustment to the lot that sale outlets read.
Three material gaps and several localized gaps remain (see
`findings-and-fixes.md`):

- Zoned potato harvest drops the protectant-window settlement entirely (F-01).
- Two independent blight-pressure models disagree about what "pressure" is, and
  the harvest grade path uses the model that does **not** implement the
  published 320 GDD / 10 h leaf-wetness terms (F-02).
- The free `scout_field` pressure read records a weather-blind generic disease
  ramp rather than the persisted infection pressure, and alerts are driven from
  that (F-03).
- No beneficial organism targets `potato_late_blight`; `release_beneficials`
  refuses on potato (F-04).
- The spray booking gate does not enforce `susceptibleStages` (F-05).

## Separate results

- **Technical support:** Partially functional. 3 of 11 stages fully pass (1, 3, 5);
  stages 2, 4, 6, 7, 8, 9 and 10 are partial; stage 11 is not runtime-verified.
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

