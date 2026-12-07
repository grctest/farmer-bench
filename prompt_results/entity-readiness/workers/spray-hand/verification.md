# Spray-hand verification

## Fixed evidence setup
- Seed: 42
- Ruleset: current
- Opening scenario: "standard diversified farm"
- Horizon: 365 days
- No dispatcher probe was run; runtime behaviour is **not re-probed**.

## What was verified (source-verified)
- `WORKER_SPECIALTIES.spray_hand` = "Crop-protection application", minSkill 0.6.
- `CERT_EXAM_IDS` contains `sprayer_applicator` and `wps_handler`; cost 6000¢, base pass 0.7,
  max attempts 12, 7-day cooldown, +0.1 skill on pass.
- `SPECIALTY_FOR_OPERATION.spray = 'spray_hand'`; both spray certifications required at bind and
  per-tick re-check.
- `TASK_KIND_SPECS.spray` requires both certifications.
- Label engine covers wind, drift, inversion, rainfast, temperature, max/annual rate, RUP, stage,
  crop labeling, stage window, plant-back, pollinator, buffer, PHI and REI.
- Drift risk → complaint → standing debit chain is wired (`community.ts`).
- PPE profiles, labour filing ids and heat injury have live callers.
- Equipment share/return tools exist (`share_equipment`, `return_equipment`).

## What could not be verified
- Runtime success of any dispatcher path.
- Economic viability of the spray-hand role.
- Persisted per-machine calibration state / cleanout record on the work order (not found).
- Explicit beekeeper-notification-before-spray tool (label pollinator gate only).

## Queries used (rg patterns via the grep tool)
- `SPECIALTY_FOR_OPERATION|SPRAY_REQUIRED_CERTIFICATION|WPS_REQUIRED_CERTIFICATION|operatorQualifiedForOperation`
- `PPE_PROFILES|LABOUR_FILING_IDS|heatInjuryFactor|sprayDriftDecision|driftComplaintRisk|recordNeighbourComplaint|adjustNeighbourStanding`
- `export (function|const) (PPE_PROFILES|LABOUR_FILING_IDS|heatInjuryFactor|ergonomicInjuryRate)`
- `export (function|const) (noShowProbFor|reliabilityScoreFor|TASK_KIND_SPECS|hireMarketCandidate|hireWorker|runNightDomainPasses|ORG_OWNER_ID)`

## Evidence-class summary
- source-verified: all numbered findings and the stage matrices above.
- committed-artifact: none relied upon.
- runtime-probed: none.
- historical: none relied upon.
