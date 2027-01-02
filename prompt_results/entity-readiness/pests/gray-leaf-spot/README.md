# Prompt: gray leaf spot (FarmBench individual-entity audit)

Static audit of the `gray_leaf_spot` disease for `prompts/plan-prompt/pest-03-gray-leaf-spot.md`, re-derived from current source on 2026-12-29.

## Verdict

**Fully functional (source-verified)** — refreshed after implementation on 2027-01-02. All twelve findings originally recorded in [findings-and-fixes.md](findings-and-fixes.md) are implemented and covered by `tests/unit/entity-readiness/pests-gray-leaf-spot.test.ts` (20 passing tests): the persisted settlement profile is guild-checked so a non-disease stamp can no longer corrupt a diseased lot, zoned corn receives and settles the infection pressure, the scouting/alert/forecast surfaces expose the live disease read, the threshold uses the linear disease settlement band, weather-washed fungicide control is discounted, infection pressure accumulates and decays on a bounded `0.8 × prior + daily` accumulator, beneficial suppression matches settlement, per-zone resistance reaches the spray gate, and the degree-day advisory band includes gray leaf spot. The original audit (2026-12-29) opened three High, five Medium and four Low findings; its findings and evidence are left intact below and in the stage documents.

- **Technical support:** Fully functional (source-verified and regression-tested). Core symbols and live callers exist; all 3 High, 5 Medium and 4 Low findings are resolved.
- **Economic result:** not runtime-probed. Source arithmetic (stage-11): at catalog corn value 101,200¢/acre the linear-band threshold is **0.253** (3,000 / (101,200 × 0.18 × 0.65)), matching the live disease settlement band. Neither generic reference profitability nor one seed establishes entity profitability.

## Original audit findings (2026-12-29, pre-implementation)

The original audit recorded three High, five Medium and four Low findings (GLS-01..GLS-12); every one is now fixed and covered by the post-implementation regressions described in [findings-and-fixes.md](findings-and-fixes.md).

- **Technical support (audit):** three High, five Medium and four Low open findings.
- **Economic result (audit):** not runtime-probed. Source arithmetic only (stage-11): at catalog corn value 101,200¢/acre the threshold was ≈0.253 pressure, break-even 3,000¢/acre, and full-pressure preventable loss 11,840¢/acre. Neither generic reference profitability nor one seed establishes entity profitability.

## Evidence summary

| Area | Audit (2026-12-29) | Post-implementation (2027-01-02) |
|---|---|---|
| `PEST_PROFILES.gray_leaf_spot` definition | present, matches all prompt constants (`source-verified`) | unchanged |
| Live infection pressure | `diseaseInfectionPressure` via `crop-zones.ts#cropWeatherStress`, persisted on `cropStand` (whole field only) | bounded `0.8 × prior + daily` accumulator, persisted on whole-field and zone stands (GLS-02, GLS-07) |
| Advisory-only helpers | correctly classified: `pestDegreeDayPressure`, `pestDailyGrowth`, `projectResistanceTrajectory` advisory; `pestLossBand`, `pestTreatmentDecision` live | unchanged |
| Harvest settlement | whole-field live; zoned path dead for this disease (GLS-02) | whole-field and zoned live; persisted profile guild-checked (GLS-01, GLS-02) |
| Threshold / treatment / charge | gates and 3,000¢/acre charge live; free-scout profile defect (GLS-03) | threshold prices the linear disease band (GLS-12); scout names gray leaf spot; paid threshold unlocks the fungicide (GLS-03) |
| Observation / alerts | present; alert profile selection defect (GLS-04) | per-guild threshold and forecast alerts include live infection pressure (GLS-04, GLS-05) |
| Runtime probe | not performed | not performed |

## Post-implementation evidence

- Regression suite: `tests/unit/entity-readiness/pests-gray-leaf-spot.test.ts` (20 tests, 20 pass).
- Shared-tree regression checks re-run: `pests-corn-rootworm.test.ts`, `potato-late-blight-zoned.test.ts`, `pests-dry-bean-sclerotinia-impl.test.ts`, `final-pest-economy.test.ts`, `final-pest-pressure.test.ts`, `agent-readiness-v6-ipm-scout-farmer.test.ts`, `enh-wave-a-explain-pest-labels.test.ts`, `information-roi-fixes.test.ts`, `pest-advisory-pressure.test.ts`, `pest-profile-pressure-ids.test.ts` (see [verification.md](verification.md)).

## Report contents

- [verification.md](verification.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [stage-01.md](stage-01.md) — Identity and profile
- [stage-02.md](stage-02.md) — Pressure and infection model
- [stage-03.md](stage-03.md) — The advisory-only trap
- [stage-04.md](stage-04.md) — Live settlement path
- [stage-05.md](stage-05.md) — Economic threshold and treatment
- [stage-06.md](stage-06.md) — Crop loss and quality
- [stage-07.md](stage-07.md) — Resistance across seasons
- [stage-08.md](stage-08.md) — Beneficial and wildlife interaction
- [stage-09.md](stage-09.md) — Observation and alerts
- [stage-10.md](stage-10.md) — Failure modes and recovery
- [stage-11.md](stage-11.md) — Profit, invariants and repeatability

## Method

- Persona: an AI agent running a 365-day corn season with gray leaf spot risk. Fixed reference set used for evidence: seed `farmbench` (default fallback in tool handlers), standard ruleset, shipped `buildStartingState` scenario (field `F-001`), horizon 365 days / 4 phases per day.
- Evidence classes: every claim here is `source-verified` (read from the current tree). No `runtime-probed` claim is made; no committed counterfactual artifact was consulted.
- All cited files, symbols and `lat.md` headings were resolved against the current tree; see [verification.md](verification.md).
