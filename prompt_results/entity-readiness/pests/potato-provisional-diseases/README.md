# FarmBench agentic-readiness audit — Potato PVY and blackleg (provisional) (`potato_pvy / potato_blackleg`)

**Overall verdict: Partially functional**

**Technical support:** partial — see the stage verdicts below; the generic machinery (registry, scouting, work orders, night tick, resistance, sale outlets) is wired, but entity-specific economics and the persisted-profile seam are not. **Economic result:** not demonstrated — no runtime probe was run, and the advertised per-acre band is advisory rather than a posted charge.

Persona/frame (analytical only, no runtime result): fixed seed **1001**, ruleset `standard`, canonical `buildStartingState` opening scenario, horizon **365 days / one crop year**; a second season is assessed by source arithmetic only. No dispatcher probe, `bun test`, full check chain, or live model provider was run (the prompt permits a probe only with explicit operator authorization, which was not given). Evidence labels: **source-verified** = direct read of current `src/`, `lat.md/`, `README.md`, `CHANGELOG.md`; **committed-artifact** = dated checked-in claim, not proof of today's behaviour; **runtime-probed** = none in this pack; **historical** = predecessor pack retained for finding ids only. Source-derived arithmetic may establish an impossibility; it cannot establish runtime success.

## Scope

One entity: `potato_pvy / potato_blackleg` (disease, hosts potato, 420/360 degree-days; 12/14 h wetness band, 3800¢/acre control, 0.55 efficacy, 0.3 max loss). Crops/weather/sprayers/beneficials/labour are examined only where this entity's action depends on them. `plans/` and `deferred/` were not used to establish status.

## Stage index

| Stage | File | Verdict |
|---|---|---|
| 1. Identity and profile | `stage-01-identity-and-profile.md` | partially functional |
| 2. Pressure and infection model | `stage-02-pressure-and-infection-model.md` | partially functional |
| 3. The advisory-only trap | `stage-03-the-advisory-only-trap.md` | partially functional |
| 4. Live settlement path | `stage-04-live-settlement-path.md` | not functional |
| 5. Economic threshold and treatment | `stage-05-economic-threshold-and-treatment.md` | partially functional |
| 6. Crop loss and quality | `stage-06-crop-loss-and-quality.md` | not functional |
| 7. Resistance across seasons | `stage-07-resistance-across-seasons.md` | partially functional |
| 8. Beneficial and wildlife interaction | `stage-08-beneficial-and-wildlife-interaction.md` | not functional |
| 9. Observation and alerts | `stage-09-observation-and-alerts.md` | partially functional |
| 10. Failure modes and recovery | `stage-10-failure-modes-and-recovery.md` | partially functional |
| 11. Profit, invariants and repeatability | `stage-11-profit-invariants-and-repeatability.md` | not demonstrated |

## Findings

| ID | Severity | Finding |
|---|---|---|
| F06 | High | Provisional potato diseases have no live pressure or grade channel |
| F01 | High | `settledPestProfileId` is read but never written in production |
| F02 | High | Published per-acre treatment cost is advisory, not the posted charge |
| F07 | Medium | First-match late-blight path shadows both provisional profiles |
| F04 | Medium | Fixed 100,000¢/acre proxy prices alerts and booked economics |
| F08 | Medium | No beneficial targets the provisional potato guilds |
| F05 | Low | Audit prompt/design "advisory-only" premise is stale for four helpers |

Full evidence, exact fixes and positive/negative regression scenarios are in `findings-and-fixes.md`. The top three by severity are the first three rows of that table.

## Now-fixed / resolved (do not re-report as open)

- **Advisory-helper status corrected (source-verified + committed-artifact).** Prior reports called `pestLossBand`, `pestTreatmentDecision`, `projectResistanceTrajectory` and `economicThresholdPressure` dead advisory helpers. Current source gives them live callers: `pests.ts#pestSettlementEconomics:428` -> `crop-completion-harvest.ts:1075`; `pests.ts#pestObservationAlerts:389` -> `observe-views.ts:2693`; `agronomy.ts#fieldMoaResistance:332`; `wildlife.ts#economicThresholdForSpecies:318`. Only `pestDegreeDayPressure:543` and `pestDailyGrowth:682` remain caller-free. `lat.md/precision-agronomy.md:45-47` and `CHANGELOG.md:5` already state this; treat the prompt's "all five advisory" premise as stale reference, not a source defect.
- **Single profile authority (source-verified).** `pests.ts#profileForCropState:264-311` is used by scouting (`field-work-advisory.ts#pestProfileForCrop:88`), crop zones (`crop-zones.ts:1494`), harvest (`crop-completion-harvest.ts:931,1062`) and agronomy (`agronomy.ts:611`); it excludes `provisional` profiles, honours `susceptibleStages` and uses insertion order as the deterministic tie-break. The former separate insertion-order `.find` scan is gone.
- **Live pressure and alerts (source-verified).** `agronomy.ts#pestPressureComponents:493-554` is profile-aware and stage-gated; `crop-zones.ts#cropWeatherStress:1491-1515` writes persisted `infectionPressure`/`leafWetnessHours` (`agronomy.ts:1453-1455`); `pests.ts#pestObservationAlerts:352-404` raises an `spray_field` alert with a specific enabling tool.
- **Resistance is live (source-verified).** `application-constraints.ts#resistanceFactorAfterSpray:1527-1548` (trip=2, underdose +0.15, tank mix +0.05) is called from `agronomy.ts#fieldMoaResistance:392` and `spatial-nutrients-spray-health.ts:861`; `lat.md/precision-agronomy.md:47` confirms under-dosing and tank-mix conflict now come from stamped spray inputs, not hard-coded false literals.
- **Distinct provisional profiles are source-verified.** `potato_pvy:192-206` (10/30 C, 420 DD, 3,800¢, 0.55, 0.30, `provisional: true`) and `potato_blackleg:207-222` (7.2/27 C, 360 DD, 14 h wetness, 3,200¢, 0.50, 0.28, `provisional: true`) resolve as two keys; no single collapsed profile was found.
- **Honest gap label (source-verified + committed-artifact).** `pests.ts:187-191` says grade effects need a dedicated persisted pressure channel and are not claimed; `lat.md/precision-agronomy.md:45` documents exclusion of provisional profiles from settlement. Counting these profiles as settled loss is wrong; reporting the gap is correct.

## Verification

`verification.md` lists every source symbol read, the caller classification for all named helpers, and the checks deliberately not run. All deliverables in this folder were rewritten against current source (agronomy/crop-completion/crop-completion-harvest/crop-zones/wildlife/observe/soil/field-work were all modified after the predecessor pack was written).

## Evidence legend

- **source-verified** — direct read of current `src/`, `lat.md/`, root docs.
- **committed-artifact** — dated checked-in claim; evidence of intent only.
- **runtime-probed** — none in this pack (no authorized dispatcher probe).
- **historical** — predecessor pack material; finding ids only.

_entity note:_ Two distinct provisional profiles: advisory visibility is honest; no live settlement is claimed.

## Renewal — current status (2026-11-30, current-source trace)

- **Verdict: Partially functional.**
- **Core gap:** Degree-day band remains advisory-only (V-03); economic viability is not verifiable from source alone.
- **Resolved since prior audit:** 4 finding groups; current symbols listed in `findings-and-fixes.md`.
- **Open:** 1 finding group(s): V-03/F03.
- Evidence: **source-verified** = direct read of current `src/farmbench`; **committed-artifact** = dated design/prior-pack claim; **runtime-probed = none**. No live model provider, `bun test`, full check chain or fixed-seed dispatcher run was performed.
