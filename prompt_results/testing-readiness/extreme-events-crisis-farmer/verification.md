# Verification

## What was verified

- Event lifecycle symbols `rollEvents`, `stageForTick`, `isEventActive`, `scoreEventResponse`, `createEventSystem` exist; magnitude/breadth symbols and the 1.5 ceiling exist (source-verified).
- `isEventActive` uses inclusive start / exclusive expiry (source-verified).
- `eventLossCents` bounds the loss by exposure and compound factor 2 (source-verified).
- Compound disaster campaigns and schedules exist and are consumed by the weather/event systems (source-verified).
- Work-window generation, Night caching, assessment and the field-work gate exist (source-verified).
- Incident playbooks, open/respond/Night-loss/alerts exist and post balanced ledger entries (source-verified).
- Disaster-aid notice/document/acre/cap checks exist and are state-backed (source-verified).
- `STRESS_SCENARIO_PACKS` and `SCENARIO_FAMILIES` exist (source-verified).

## What was not verified

- No runtime probe: no dispatcher probe authorized, no tests, no model provider, no lat CLI. Survival under extremes is a runtime question and was not answered.
- Compound-disaster schedules and event probabilities were not simulated.
- Damage factors were sampled, not exhaustively traced across every crop path.
- EVT-01 and EVT-02 are proven by source and grep, not by executing a claim.

## Search queries

- `grep -n "export (function|const) (rollEvents|stageForTick|isEventActive|scoreEventResponse|createEventSystem|eventMagnitude|EVENT_MAGNITUDE_CEILING|stockOutImpact|eventLossCents|extremeEnabled|CALIBRATED_EXTREMES)" src/farmbench/engine --include *.ts`
- `grep -n "COMPOUND_DISASTER_CAMPAIGNS|compoundDisasterSchedule|activeCompoundDisasters" src/farmbench --include *.ts`
- `grep -n "rollEvents\(|compoundLossFactor\(|compoundEventFactor\(|scoreEventResponse\(|eventLossCents\(|stockOutImpact\(|stageForTick\(|isEventActive\(|summarizeEventBreadth\(|eventStage\(" src/farmbench --include *.ts`
- `grep -n "assessWorkWindow\(" src/farmbench --include *.ts`
- `grep -n "responseScore|responseBasis|scoreEventResponse" src/farmbench --include *.ts`
- `grep -n "DISASTER_AID_LAG_DAYS" src/farmbench --include *.ts`

## Evidence summary

Counts: Medium 2 (EVT-01, EVT-02), Low 3 (EVT-03, EVT-04, EVT-05), Critical/High 0. All source-verified.

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime "not re-probed".
