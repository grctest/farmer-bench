# Prompt: gray leaf spot (FarmBench individual-entity audit)

Static audit of the `gray_leaf_spot` disease for `prompts/plan-prompt/pest-03-gray-leaf-spot.md`, re-derived from current source on 2026-12-29.

## Verdict

**Partially functional** — the entity is wired end to end on the whole-field corn path (profile, live leaf-wetness infection pressure, persisted stand/crop-quality state, harvest settlement, threshold gating, 3,000¢/acre charge and same-mode resistance), but three source-verified defects break the loop for realistic or zoned fields: the persisted settlement profile can be a non-disease guild (over-charging loss capping and double-counting), zoned corn harvest never receives the infection pressure, and the free `scout_field` profiles corn from a weeds-dominated scalar so it rarely unlocks the fungicide gate or names gray leaf spot.

- **Technical support:** Partially functional. Core symbols and live callers exist; three High, five Medium and four Low findings recorded in [findings-and-fixes.md](findings-and-fixes.md).
- **Economic result:** not runtime-probed. Source arithmetic only (stage-11): at catalog corn value 101,200¢/acre the threshold is ≈0.253 pressure, break-even 3,000¢/acre, and full-pressure preventable loss 11,840¢/acre. Neither generic reference profitability nor one seed establishes entity profitability.

## Evidence summary

| Area | Result |
|---|---|
| `PEST_PROFILES.gray_leaf_spot` definition | present, matches all prompt constants (`source-verified`) |
| Live infection pressure | `diseaseInfectionPressure` via `crop-zones.ts#cropWeatherStress`, persisted on `cropStand` (whole field only) |
| Advisory-only helpers | correctly classified: `pestDegreeDayPressure`, `pestDailyGrowth`, `projectResistanceTrajectory` advisory; `pestLossBand`, `pestTreatmentDecision` live |
| Harvest settlement | whole-field live; zoned path dead for this disease (GLS-02) |
| Threshold / treatment / charge | gates and 3,000¢/acre charge live; free-scout profile defect (GLS-03) |
| Observation / alerts | present; alert profile selection defect (GLS-04) |
| Runtime probe | not performed |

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
