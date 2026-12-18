# dry_bean_sclerotinia — FarmBench individual-entity readiness audit

Entity under audit: the `dry_bean_sclerotinia` disease (disease, hosts `dry_bean` and
`sunflower`, 10/28 °C band, 380 degree-days, 12 h leaf wetness, 3,200¢/acre control,
0.6 efficacy, 0.25 max loss).

Task specification: `prompts/plan-prompt/pest-09-dry-bean-sclerotinia.md` (read in full).

Report folder: `prompt_results/entity-readiness/pests/dry-bean-sclerotinia/`.
This is a deliberate re-run; the previous files in this folder were treated as a
**historical lead only** and all findings below were re-derived from current source.

## Persona / evidence configuration

| Field | Record |
|---|---|
| Seed | `1` (fixed; declared, not dispatched) |
| Ruleset | `realism_v1` (the only ruleset — `src/farmbench/engine/run-config.ts#resolveRunConfig`) |
| Opening scenario | canonical `standard` opening state; persona grows `dry_bean` with `sunflower` in the rotation (shared Sclerotinia host group) |
| Horizon | 365 days, 4 phases/day (`src/farmbench/season/manager.ts#SEASON_HORIZON_DAYS`) |
| Runtime probe | **not re-probed** (no explicit operator authorization for a fixed-seed dispatcher probe) |
| Tests / check chain / live provider | not run (explicitly forbidden) |

Every material claim is labelled **source-verified**, **committed-artifact**,
**runtime-probed**, or **historical** in the stage documents. No claim in this
report is `runtime-probed`; no runtime success is asserted.

## Overall verdict

**Partially functional.**

- **Technical support:** largely present. The profile is registered once with the
  exact entity magnitudes; `advancePestPressure` / `diseaseInfectionPressure` /
  `cropWeatherStress` produce seeded, bounded pressure; `sclerotiniaHarvestSettlement`
  resolves the same profile for dry bean **and** sunflower and books grade/value loss;
  treatment charges 3,200¢/acre from state; resistance carries across years; label,
  PHI/REI/buffer, duplicate and weather gates are specific and non-destructive.
  Four gaps remain: sunflower sclerotinia pressure is not published by the two
  field-level status tools (Stage 9), sunflower has no crop-bound fungicide-window
  alert although settlement uses the dry-bean window for it (Stage 9), the
  singleton `sclerotiniaTimingGrade.valueFactor` is computed but discarded at
  harvest (Stage 6), and spray booking has no specific insufficient-cash rejection
  (Stage 10). The degree-day band stays advisory-only (documented gap).
- **Economic viability:** **not established** — no dedicated fixed-seed sclerotinia
  economics lane exists and runtime behavior was not re-probed. Source-derived
  threshold arithmetic is provided in Stage 5 and is labelled `source-verified`,
  not a profitability result.

## Stage index (section 3)

| # | Stage | Result | Document |
|---|---|---|---|
| 1 | Identity and profile | fully functional | [stage-01](stage-01-identity-and-profile.md) |
| 2 | Pressure and infection model | fully functional | [stage-02](stage-02-pressure-and-infection-model.md) |
| 3 | Advisory-only separation | fully functional | [stage-03-advisory-only-separation.md](stage-03-advisory-only-separation.md) |
| 4 | Live settlement path | fully functional | [stage-04-live-settlement-path.md](stage-04-live-settlement-path.md) |
| 5 | Economic threshold and treatment | fully functional | [stage-05-economic-threshold-and-treatment.md](stage-05-economic-threshold-and-treatment.md) |
| 6 | Crop loss and quality | partially functional | [stage-06-crop-loss-and-quality.md](stage-06-crop-loss-and-quality.md) |
| 7 | Resistance across seasons | fully functional | [stage-07-resistance-across-seasons.md](stage-07-resistance-across-seasons.md) |
| 8 | Beneficial and wildlife interaction | fully functional (beneficial path vacuous for this disease) | [stage-08-beneficial-and-wildlife-interaction.md](stage-08-beneficial-and-wildlife-interaction.md) |
| 9 | Observation and alerts | partially functional | [stage-09-observation-and-alerts.md](stage-09-observation-and-alerts.md) |
| 10 | Failure modes and recovery | partially functional | [stage-10-failure-modes-and-recovery.md](stage-10-failure-modes-and-recovery.md) |
| 11 | Profit, invariants and repeatability | not verifiable | [stage-11-profit-invariants-and-repeatability.md](stage-11-profit-invariants-and-repeatability.md) |

[findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Entity anchors (source-verified)

- `src/farmbench/engine/pests.ts#PEST_PROFILES.dry_bean_sclerotinia` — hosts
  `['dry_bean','sunflower']`, 10/28 °C, 380 DD, 12 h wetness, 3,200¢/ac, 0.6, 0.25,
  stages `['flowering','grain_fill']`, non-provisional (single registry entry).
- `src/farmbench/engine/crop-completion-harvest.ts#sclerotiniaHarvestSettlement` —
  resolves the profile for both hosts (lines 290–352; call site 1214–1224).
- `src/farmbench/engine/crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS` — shared
  `sclerotinia` host group for dry bean / sunflower (lines 1652–1666).
