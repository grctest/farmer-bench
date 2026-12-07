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
