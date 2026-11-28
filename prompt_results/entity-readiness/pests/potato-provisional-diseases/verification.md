# Verification — potato_pvy / potato_blackleg (provisional)

## Method

Source-first re-audit of the current checkout on 2026-11-28. Design intent read from every non-test Markdown directly under `lat.md/` (notably `precision-agronomy.md`, `crops.md`, `weather.md`, `compliance-trade.md`, `enterprise-economics.md`, `scoring.md`, `finance-night.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `tools.md`, `navigation.md`, `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`) plus root `README.md` and `CHANGELOG.md`. No `plans/`, `deferred/`, `bun test`, full check chain or live model provider. Findings were formed from direct current-source reads before consulting the dated predecessor pack. Semantic `lat search` returned no results (no API key), so `lat locate`/direct reads were used.

## Persona / evidence basis

Seed `3` (documentation only), `standard` ruleset, canonical opening scenario, 365-day horizon. **No dispatcher probe was authorized**; every claim is `source-verified` or `historical`, never `runtime-probed`. `committed-artifact` applies to dated `lat.md`/test/pack text, which does not prove today's runtime.

## Files and symbols read (current source)

- `src/farmbench/engine/pests.ts` — `PEST_PROFILES` (98-254), `profileForCropState` (264-311), `sclerotiniaDiseasePressure` (319-340), `pestObservationAlerts` (352-404), `pestSettlementEconomics` (423-442), `pestDegreeDaysForDay` (445-467), `leafWetnessHours` (473-498), `diseaseInfectionPressure` (504-540), `pestDegreeDayPressure` (543-564), `pestTreatmentDecision` (583-639), `economicThresholdPressure` (642-679), `pestDailyGrowth` (682-731), `pestLossBand` (755-807), `projectResistanceTrajectory` (815-850).
- `src/farmbench/engine/agronomy.ts` — `fieldMoaResistance` (301-405), `weedCompletionCharges` (412-439), `fieldPestSuppression` (441-453), `pestPressureComponents` (494-555), `fieldPestQuality` (558-634), telemetry write (1471-1472).
- `src/farmbench/engine/crop-zones.ts` — `leafWetnessHours` (1476), `profileForCropState` (1489), `diseaseInfectionPressure` (1500).
- `src/farmbench/engine/crop-completion.ts` — `diseasePressure` init (1920), crop branches (1978-2083), `settlementProfile`/`pestEconomics` (2185-2202), `settledPestProfileId` read (2190).
- `src/farmbench/engine/application-constraints.ts` — `weedToolDecision` (733), `WEED_TOOL_ECONOMICS` (1428), `weedPassChargeCents` (1446), `BLOCKING_WEED_SPECIES` (1463), `weedSeedBankEntryAfterControl` (1496), `resistanceFactorAfterSpray` (1516+).
- `src/farmbench/engine/beneficials.ts` — `BENEFICIAL_PROFILES` (24-57), `beneficialFieldFactor` (268), `beneficialTargetsCrop` (304), `cropRelevantBeneficialSuppression` (320), `beneficialSuppression` (345).
- `src/farmbench/engine/wildlife.ts` — `economicThresholdPressure` uses (332,450), `wildlifeFieldFactor` (430).
- `src/farmbench/engine/soil.ts#advanceWeedSeedbank` (1134); `tools/registry/field-work-advisory.ts#pestProfileForCrop:100`, `#pestEpidemiologyAdvice:107`; `tools/registry/field-work.ts#scout_field:397-510`; `engine/observe-views.ts:2952`; `engine/observe-alerts.ts:1515`; `engine/state/invariants.ts:500`; `engine/tick.ts#runTick`; `engine/scoring.ts#scoreFarmRun`; `tools/registry.ts#availableToolsForState:714-730`.

## Caller searches (source-verified)

| Symbol | Result |
|---|---|
| `pestDegreeDayPressure` | zero callers in `src/` or `tests/` |
| `pestDailyGrowth` | zero callers in `src/` or `tests/` |
| `pestLossBand` | `pests.ts#pestSettlementEconomics:428`, `pests.ts#pestTreatmentDecision:623` (live) |
| `projectResistanceTrajectory` | `agronomy.ts:333` (live) |
| `pestTreatmentDecision` | `pests.ts:389`, `field-work-advisory.ts:163` (live) |
| `economicThresholdPressure` | `wildlife.ts:332,450` (live) |
| `pestSettlementEconomics` | `crop-completion.ts:2198` (live) |
| `diseaseInfectionPressure` | `crop-zones.ts:1500` (live) |
| `sclerotiniaDiseasePressure` | `crop-completion.ts:2070`, `observability.ts:625,2580` (live) |
| `weedSeedBankEntryAfterControl` | tests only; no production caller |
| `settledPestProfileId` | read at `crop-completion.ts:2190`; **no engine writer** |

## Profile arithmetic (source-verified)

`potato_pvy` 10/30 °C, 420 DD, no wetness threshold, 3,800¢/acre, 0.55 efficacy, 0.30 max loss; `potato_blackleg` 7.2/27 °C, 360 DD, 14 h wetness, 3,200¢/acre, 0.50 efficacy, 0.28 max loss The degree-day, leaf-wetness and infection formulas are bounded and seeded by weather/field history in `crop-zones.ts`. In `agronomy.ts#pestPressureComponents` the live guild growth is hash-seeded with efficacy 0 and the profile only selects which guild counts and whether the stage is susceptible.

## Impossibilities / source-derived gaps

1. `settledPestProfileId` has no writer anywhere in `src/`, so a harvested lot can never book a provisional or advisory-named profile through that override.
2. Insertion order in `profileForCropState` plus overlapping `susceptibleStages` determines which of several same-crop disease profiles can ever be selected; see stage 01 and the ranked findings.
3. Settlement prices a flat `PEST_ALERT_CROP_VALUE_CENTS_PER_ACRE = 100_000`, so two lots of different realised value price the same pressure identically.

## What could not be verified

No runtime dispatcher probe, no fixed-seed 365-day replay, no `bun test` and no live provider were run. Dispatcher validation/normalization success, invariant survival across a real tick/year boundary, realised loss and second-season persistence are **not** `runtime-probed`. Technical support and economics are reported separately; economic viability is **not demonstrated**.

## Evidence-class inventory

- `source-verified`: all profile, caller, settlement and observation claims above (direct current-source reads).
- `committed-artifact`: dated `lat.md` design text and tests that hand-build state — context only.
- `runtime-probed`: none.
- `historical`: predecessor finding IDs; only the now-resolved advisory-only claim is excluded from current findings.

No file outside this folder was modified by this re-audit.
