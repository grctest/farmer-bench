# FarmBench individual-entity audit - `fusarium_head_blight` (Fusarium head blight)

**Target.** One entity: `fusarium_head_blight` (disease, hosts winter_wheat/barley, 5/30 °C, 400 degree-days, 15 h leaf wetness, 2,400¢/acre control, 0.6 efficacy, 30% max loss). Scope excludes crops, weather, sprayers, beneficials and labour except where a `fusarium_head_blight` action directly depends on them.

**Bottom line.** The flowering-window grade path is live and the wetness/DD band is consumed, but DON consequence is barley-only, treatment cost is advisory, and settlement does not persist the selected profile id.

Persona/frame (analytical, not a runtime result): fixed seed **1001**, ruleset `standard`, canonical `buildStartingState` opening, horizon **365 days / 1 crop year** (a second year is assessed by source arithmetic only). Runtime **not re-probed**: no dispatcher probe, `bun test`, check chain or live model provider was run. Evidence labels: **source-verified** = direct read of current `src/`; **committed-artifact** = dated `lat.md/`/`CHANGELOG.md` claim, not proof of today's behaviour; **not re-probed** = runtime status. A helper with no live caller is **not** an implemented loop, and runtime success is never inferred from source-only wiring.

Source-first: the design map (`lat.md/*.md` non-test files, root `README.md`, `CHANGELOG.md`) was read before findings were re-derived from current `src/`. Prior packs preserved finding IDs only.

## Verdicts

- **Overall: Partially functional.**
- **Technical support: partially supported.** profile, wetness/timing grade, label gates and alerts are live; the mycotoxin consequence is host-partial.
- **Economic results: not verifiable (source-only).** No fixed-seed run was authorized and no entity-specific profitability figure is claimed.

Findings: 2 High, 3 Medium, 1 Low. No runtime success is inferred from source-only wiring.

## Stage index

| Stage | Document | Bottom line |
|---|---|---|
| 1 Identity and profile | [stage-01-identity-profile.md](stage-01-identity-profile.md) | Fully functional (source-verified) |
| 2 Pressure and infection model | [stage-02-pressure-infection.md](stage-02-pressure-infection.md) | Fully functional (source-verified) |
| 3 The advisory-only trap | [stage-03-advisory-trap.md](stage-03-advisory-trap.md) | Partially functional (prompt premise stale) |
| 4 Live settlement path | [stage-04-live-settlement.md](stage-04-live-settlement.md) | Fully functional (source-verified) |
| 5 Economic threshold and treatment | [stage-05-threshold-treatment.md](stage-05-threshold-treatment.md) | Partially functional (cost advisory-only) |
| 6 Crop loss and quality | [stage-06-loss-quality.md](stage-06-loss-quality.md) | Partially functional (profile loss partly settled) |
| 7 Resistance across seasons | [stage-07-resistance-seasons.md](stage-07-resistance-seasons.md) | Fully functional (resistance live, projection advisory) |
| 8 Beneficial and wildlife interaction | [stage-08-beneficial-wildlife.md](stage-08-beneficial-wildlife.md) | Fully functional (generic wiring) |
| 9 Observation and alerts | [stage-09-observation-alerts.md](stage-09-observation-alerts.md) | Partially functional (fixed crop value) |
| 10 Failure modes and recovery | [stage-10-failure-recovery.md](stage-10-failure-recovery.md) | Fully functional (source-verified guards) |
| 11 Profit, invariants and repeatability | [stage-11-profit-repeatability.md](stage-11-profit-repeatability.md) | Not verifiable (source-only) |

- `findings-and-fixes.md` - severity-ranked findings with exact file/symbol fixes and positive/negative regressions, plus resolved items.
- `verification.md` - symbol check table, evidence classes, execution limits and non-claims.

A helper with no live caller is **not** an implemented loop; runtime success is never inferred from source-only wiring.

## Resolved / now-fixed items

- Profile-authoritative settlement and alerts are live: `pestLossBand` -> `pestSettlementEconomics` (`pests.ts:423-442`, `crop-completion.ts:2198`), `pestTreatmentDecision` -> `pestObservationAlerts` (`pests.ts:389`, `observe-views.ts:2952`), `projectResistanceTrajectory` -> `agronomy.ts:333-338`, and `economicThresholdPressure` -> `wildlife.ts:332,450` - **source-verified** and **committed-artifact** (`CHANGELOG.md:5`).
- `profileForCropState` (`pests.ts:264-311`) is the single first-match authority: it excludes provisional profiles from settlement, honours `susceptibleStages`, and keeps insertion order as the deterministic tie-break - **source-verified**.
- Beneficial suppression is live through `cropRelevantBeneficialSuppression` (`beneficials.ts:320-342`, `agronomy.ts:452`, `field-work.ts:1332`) and wildlife damage through `wildlifeFieldFactor` (`wildlife.ts:430`, `agronomy.ts:1171`) - **source-verified**.
- The 400-degree-day band is consumed by the live `diseaseInfectionPressure` (`pests.ts:527`, `crop-zones.ts:1500`) - **source-verified**; the stale V-03 Medium advisory claim is downgraded to Low dead-helper drift.
- `donAdjustedMycotoxinRisk` (`crop-quality.ts:1546`) is invoked inside `mycotoxinRiskIndex` (`drying.ts:791`), so a lot carrying `donRiskPct` cannot hide its DON risk in a cool bin - **source-verified**; only the wheat `donRiskPct` population remains open (FH-01).
