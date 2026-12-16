# Stage 5 - Response

## What works (source-verified)

- Scouting: `scout_field` (paid, owner hours) reveals bounded findings and the
  field observation publishes pest/damage state; `get_replant_advice` reports
  `hailReplantRecommended` from stand damage.
- Replant: `plant_field` accepts a replant of a hail-failed stand
  (`replant: true`); a failed stand is identifiable by `deathCause: 'hail'`.
- Insurance: `report_crop_loss` (72-hour notice), `enroll_insurance`,
  `claim_prevented_planting` and `appeal_insurance_denial` are registered tools;
  hail is a covered cause in the RMA profile, and the insurance engine requires
  the notice and documents before settlement
  (`src/farmbench/engine/insurance-engine.ts#cropClaimReadiness`).
- The hail event opens a hail incident path in emergency response where
  applicable.

## Gaps for an agent

- The field observation reports the damage percentage but not the swath
  geometry or the expected remaining loss, so "which fields do I scout first"
  is not answered quantitatively (Medium).
- The 72-hour claim notice is a deadline on the 60-day deadline horizon; a hail
  event at day 363 could push the notice past the year end, and nothing tells
  the agent that (Low).

## Verdict

**Exposed and reachable**: scouting, replant and insurance are all real actions.
