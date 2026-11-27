# FarmBench individual-entity audit - `fusarium_head_blight` (Fusarium head blight)

**Target.** One entity: `fusarium_head_blight` (disease, hosts winter_wheat, barley, 5/30 °C, 400 degree-days, 15 h leaf-wetness threshold, 2400¢/acre control, 0.6 efficacy, 0.3 max loss). Scope excludes crops, weather, sprayers, beneficials and labour except where a pest action directly depends on them.

**Bottom line.** The `fusarium_head_blight` profile is published, generic pressure is live and several formerly advisory helpers now have production callers. Entity-specific economics and wetness/degree-day bands are only partly consumed by settlement; the fixed alert crop value and the advisory-only unit-cost are the principal gaps.

Persona/frame (analytical, not a runtime result): fixed seed **1001**, ruleset `standard`, canonical `buildStartingState` opening, horizon **365 days / 1 crop year** (a 730-day second year is assessed only by source arithmetic). Runtime **not re-probed**: no dispatcher probe, `bun test`, check chain or live model provider was run. Evidence labels: **source-verified** from current `src/`; **committed-artifact** from dated docs/CHANGELOG; **historical** only as prior context, never as current status.

Source-first: design docs were read first (all non-test `lat.md/*.md`, root `README.md`, `CHANGELOG.md`); findings were re-derived from current `src/` before consulting prior audits. Prior reports contributed no status evidence.

## Verdicts

- **Overall: Partially functional.**
- **Technical support: partially supported.** Profile, scouting, tool exposure, label gates, ledger and invariants are live; entity-specific DD threshold and posted treatment cost are advisory-only.
- **Economic results: not verifiable (source-only).** No fixed-seed run was authorised; no entity-specific profitability figure is claimed.

## Stage index

| Stage | Document | Bottom line |
|---|---|---|
| 1 Identity and profile | [stage-01-identity-profile.md](stage-01-identity-profile.md) | see evidence matrix and complete trace |
| 2 Pressure and infection model | [stage-02-pressure-infection.md](stage-02-pressure-infection.md) | see evidence matrix and complete trace |
| 3 The advisory-only trap | [stage-03-advisory-trap.md](stage-03-advisory-trap.md) | see evidence matrix and complete trace |
| 4 Live settlement path | [stage-04-live-settlement.md](stage-04-live-settlement.md) | see evidence matrix and complete trace |
| 5 Economic threshold and treatment | [stage-05-threshold-treatment.md](stage-05-threshold-treatment.md) | see evidence matrix and complete trace |
| 6 Crop loss and quality | [stage-06-loss-quality.md](stage-06-loss-quality.md) | see evidence matrix and complete trace |
| 7 Resistance across seasons | [stage-07-resistance-seasons.md](stage-07-resistance-seasons.md) | see evidence matrix and complete trace |
| 8 Beneficial and wildlife interaction | [stage-08-beneficial-wildlife.md](stage-08-beneficial-wildlife.md) | see evidence matrix and complete trace |
| 9 Observation and alerts | [stage-09-observation-alerts.md](stage-09-observation-alerts.md) | see evidence matrix and complete trace |
| 10 Failure modes and recovery | [stage-10-failure-recovery.md](stage-10-failure-recovery.md) | see evidence matrix and complete trace |
| 11 Profit, invariants and repeatability | [stage-11-profit-repeatability.md](stage-11-profit-repeatability.md) | see evidence matrix and complete trace |

- [findings-and-fixes.md](findings-and-fixes.md) - severity-ranked findings with exact file/symbol fixes and positive/negative regressions.
- [verification.md](verification.md) - symbol check table, evidence classes, execution limits and non-claims.

A helper with no live caller is **not** an implemented loop; runtime success is never inferred from source-only wiring.
