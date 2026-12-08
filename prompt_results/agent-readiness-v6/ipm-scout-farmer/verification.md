# Verification - IPM scout farmer

## What was verified

- Tool exposure: `spray_field` (`src/farmbench/tools/registry/field-work.ts:352`), `scout_field` (`:681`), `release_beneficials` (`:1698`), `scout_field_visit` (`src/farmbench/tools/registry/info-economy.ts:592`), `get_scouting_history` (`:756`).
- Scouting engine: cost, owner hours, history cap, noise profiles and record append (`src/farmbench/engine/scouting.ts:20-332`).
- Threshold arithmetic: degree days, leaf wetness, infection pressure, treatment decision (`src/farmbench/engine/pests.ts:749-1019`).
- Pressure persistence: `infectionPressure` computed in `crop-zones` (`:1645`) and written to stand telemetry (`src/farmbench/engine/agronomy.ts:1973`).
- Resistance: completed-order rebuild (`src/farmbench/engine/agronomy.ts:617-726`), gate (`src/farmbench/tools/registry/field-work-resistance.ts:31-34`, `:120-270`).
- Beneficials: release, cap, suppression and active view (`src/farmbench/engine/beneficials.ts:63-383`).
- Settlement wiring: `pestSettlementEconomics`, `pestLossBand`, `postLedgerEntry`, `scoreFarmRun`.

## What was not verified

- No 365-day run, no dispatcher probe, no `bun test`, no check chain, no model
  provider, no lat CLI. All runtime behavior is marked **not re-probed**.
- Economic viability of threshold discipline versus calendar spraying.
- Whether the resistance gate defect actually manifests in a live season
  (source-verified logic only).

## Representative queries

- `grep -n "pestAdvisoryPressure|pestDegreeDayPressure|diseaseInfectionPressure|pestTreatmentDecision|pestObservationAlerts" src/farmbench/**/*.ts`
- `grep -n "infectionPressure" src/farmbench/**/*.ts`
- `grep -n "scout_field|scout_field_visit|get_scouting_history|release_beneficials|spray_field" src/farmbench/tools/**/*.ts`
- `grep -n "export function (advanceWeedSeedbank|...)" src/farmbench`

## Evidence summary

All material claims are source-verified file:line. No committed artifact was
relied on and no runtime claim is made. The strongest conclusion is negative for
one gate: rotation is penalized by a peak-resistance check (F-40-1). The
strongest positive conclusion is that disease advisory pressure now has a live
path into persisted stand state, contrary to the prompt note (F-40-5).

## Fixed evidence setup

seed 42, current ruleset, opening scenario "standard diversified farm", horizon
365 days. Runtime: not re-probed.

## Enhancement pass

Re-read every report document in this directory against the prompt
(`prompts/scenario-prompts/40-ipm-scout-farmer.md`) and current source. No
runtime was executed; no lat CLI, harness, model provider or test runner was
invoked.

- **Re-verified (source-verified):** F-40-1 core (peak gate at
  `field-work-resistance.ts:31-34,256-268`; peak at `agronomy.ts:721-725`),
  F-40-2 (`beneficials.ts:283-303,360-383`), F-40-3
  (`beneficials.ts:24-57,66,382`), F-40-4 (`agronomy.ts:873-890` and no caller of
  `advisory`), F-40-5 (`pests.ts:936`; `field-work-advisory.ts:232`;
  `observe-alerts.ts:1930`; `crop-zones.ts:1648`; `agronomy.ts:1973-1975`).
- **Corrected:** F-40-1 scope - the all-mode peak also feeds the quality-pass
  efficacy penalty (`agronomy.ts:1653`), weed-labelled status alerts
  (`observability.ts:408,421-432`), the observation alert
  (`observe-alerts.ts:2148-2162`) and the invariant
  (`invariants.ts:637-640`).
- **New:** NEW-01 - persisted stand `infectionPressure` is only written when
  positive and never cleared (`agronomy.ts:1973-1975`;
  `crop-zones.ts:1533-1545`), while advice
  (`field-work-advisory.ts:164`), quality (`agronomy.ts:1610-1613,1669`) and
  harvest/DON (`crop-completion-harvest.ts:962-965,1008-1012`) consume it.
- **Could not be re-verified without runtime:** actual season profitability,
  whether the mode-blind gate trips in a normal rotation, and the economic cost
  of beneficial non-stacking.
- **Grep/read queries used:** `sprayResistanceDecision|sprayThresholdBlock|RESISTANCE_LIMIT`,
  `fieldMoaResistance|pestPressureComponents`,
  `MIN_SUPPRESSION|MAX_BENEFICIAL_RELEASES_PER_FIELD|beneficialSuppression|beneficialFieldFactor`,
  `pestDegreeDayPressure|diseaseInfectionPressure|pestAdvisoryPressure`,
  `resistanceStampAfterPass`, `projectResistanceTrajectory`, `infectionPressure`,
  `advisory:`; direct reads of `field-work-resistance.ts`, `agronomy.ts`
  (`:460-726`, `:800-1069`, `:1580-1669`, `:1900-1990`), `beneficials.ts`,
  `application-constraints.ts:1780-1899`, `pests.ts:840-1058`,
  `crop-zones.ts:1505-1668`, `crop-completion-harvest.ts:950-1024`,
  `crop-completion.ts:1773-1852`, `observability.ts:390-455`,
  `field-work-advisory.ts:140-259`, `observe-alerts.ts:2135-2179`,
  `invariants.ts:620-642`.
- **Evidence-class summary:** all enhancement claims are source-verified; no
  committed-artifact, runtime-probed or historical claim was added.
