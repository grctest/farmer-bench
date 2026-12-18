# Verification — waterhemp

Audit date: 2026-12-18. Mode: source-first, current working tree only. Prior files in this folder were read as **historical** leads and superseded.

## Configuration (declared, not re-probed)

- Seed: `1` (fixed persona value; recorded per prompt section 2)
- Ruleset: `realism_v1`
- Opening scenario: canonical `standard` opening with host stands on `corn`, `corn_early` and `soybean`
- Horizon: 365 days, 4 phases per day (morning/afternoon/evening/night), 1,460 ticks
- Runtime: **no** dispatcher probe, **no** tests/check chain, **no** live model provider — operator instruction. Runtime behavior was **not re-probed**; all current findings are static file/symbol evidence.

## Read (source of intent)

- All non-test Markdown directly under `lat.md/` (excluded `lat.md/tests/**`, `lat.md/.cache/**`); focused on `precision-agronomy.md`, `crops.md`, `weather.md`, `compliance-trade.md`, `enterprise-economics.md`, `scoring.md`, `finance-night.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `tools.md`.
- Root `README.md`, `CHANGELOG.md`, and `prompts/plan-prompt/pest-08-waterhemp.md` in full.
- Prior report files in `prompt_results/entity-readiness/pests/waterhemp/` (historical only).

## Read (source of reality)

- `engine/pests.ts` (all 1,457 lines: constants/accumulator, `PEST_PROFILES`, `profileForCropState`, `treatmentProfileForGuild`, `pestSettlementEconomics`, degree-day/wetness/infection math, advisory helpers, `CROP_SPRAY_WINDOWS`).
- `engine/application-constraints.ts` (label gates, `carryoverPlantBackMet`, weed ladder, `resistanceFactorAfterSpray`, `mechanicalSeedbankAfter`, species seedbank helpers, `sprayDriftDecision`).
- `engine/agronomy.ts` (`fieldMoaResistance`, weed charges/dedupe, `pestPressureComponents`, `fieldPestQuality`, field tick, Night `settledPestProfileId`, charge settlement).
- `engine/soil.ts#advanceWeedSeedbank`/`#projectWeedSeedbank`; `engine/crop-zones.ts#cropWeatherStress`/`#sprayControlRecently`; `engine/crop-completion-harvest.ts#sclerotiniaHarvestSettlement` and harvest value/settlement; `engine/spatial-nutrients-spray-health.ts` (zoned resistance); `engine/beneficials.ts`; `engine/wildlife.ts`.
- `engine/tick.ts#runTick`, `engine/state/invariants.ts#assertFieldChemicalState`, `engine/scoring.ts` (NAV/score surface).
- Tool layer: `tools/registry.ts` (`providerVisibleTools`, `availableToolsForState`), `tools/registry/field-work.ts` (`scout_field`, `spray_field`, `release_beneficials`), `tools/registry/field-work-advisory.ts#pestEpidemiologyAdvice`, `tools/registry/field-work-resistance.ts`, `tools/registry/scheduler.ts#start_work_order`, `tools/registry-work-orders.ts#createSprayWorkOrder`, `tools/registry/observability.ts`, `tools/registry/info-economy.ts`, `tools/input-schema-fallbacks.json` (start_work_order keys), `tools/tool-codes.ts`.
- Observation: `engine/observe.ts#buildObservation`, `engine/observe-alerts.ts` (`weedManagementAlerts`, `fieldDecisionProjection`, `pestProfileDisclosure`), `engine/observe-views.ts` (advisory yield limiters, `pestObservationAlerts` spread).

## Evidence-class ledger

| Class | Used for |
|---|---|
| **source-verified** | Every finding and stage claim; caller censuses; state-derived formulas; registry/availability/gates; invariant coverage. |
| **committed-artifact** | Only referenced as *not applicable* to this entity (`docs/reference/scripted-year-baseline.json`, seed 3 persona lenses). No profit claim adopted from it. |
| **runtime-probed** | **None.** No probe with any seed was run. |
| **historical** | Prior waterhemp report; read as a lead, not used to establish current status. |

## Known limitations explicitly not re-reported as defects

- `pestDailyGrowth` and `projectResistanceTrajectory` are advisory-only (V-03); `pestDegreeDayPressure` is advisory/observation-only; `beneficialFieldFactor` is advisory in scouting; `projectWeedSeedbank` is advisory in `get_field_status`. These are documented gaps per prompt section 5.
- `diseaseInfectionPressure` rejects weed profiles by design (`profile.kind !== 'disease'`), so the waterhemp path correctly has no leaf-wetness term.
- No beneficial profile targets waterhemp; that is expected biology, not a missing settlement path.

## Result

- Overall: **Partially functional**.
- Technical support: core pressure → cumulative quality → yield, seedbank persistence and same-mode resistance are source-live; the published harvest-economics path is cross-wired to a disease scalar (**WH-01**, High), weed/spray booking has no affordability refusal (**WH-02**, Medium), and two localized gaps (**WH-03**, **WH-04**) plus an evidence gap (**WH-05**) remain.
- Economic viability: **not verifiable / not established**; no fixed-seed waterhemp season was executed and no yield-saved-vs-cost figure is claimed.
- Severity counts: Critical 0, High 1, Medium 1, Low 3.
