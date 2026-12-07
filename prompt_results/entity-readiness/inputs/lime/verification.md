# Verification: `lime`

## Fixed evidence setup

- Seed: **42**; ruleset: **current**; opening scenario: **"standard diversified farm"**; horizon: **365 days**.
- No dispatcher probe was authorized; nothing was executed. There are no runtime-probed claims.

## What was verified (source-verified)

- Catalog identity, five-product category and ton note: soil_amendment.json:5-60.
- Tool schema and required args: field-work.ts:587-623; registry.ts:295-298.
- Booking, spreader gate, pH ceiling, hopper math: registry-work-order-lime.ts:21-225.
- Completion, consumption, pH response, incorporation: crop-operations.ts:639-749, 1838-1876; soil.ts:719-744.
- pH quality consumers: agronomy.ts:2012; nutrient-demand.ts:760.
- Purchase/delivery: input-market.ts:595-932, 1048-1133.
- Observation: observe-views.ts:2231; observe-alerts.ts:2921.
- Invariants/NAV: state/invariants-foundation.ts:73; scoring.ts:70-116.

## What could not be verified

- Whether the completion `TypeError` on overdraw is caught by the scheduler in practice (no probe); L-1 is therefore ranked High rather than Critical.
- Dispatcher success for any lime path.
- Economic payback for seed 42.
- Terminal-state reachability over 365 days.

## Queries used

Content searches for `applyLime`, `createLimeWorkOrder`, `LIME_HOPPER_CAPACITY_KG`, `LIME_PH_CEILING`, `applied_pending_incorporation`, `lime.status`, `incorporationPlanned`, `phQualityFactor`.

## Evidence-class summary

| Class | Used |
|---|---|
| source-verified | all findings and stage claims |
| committed-artifact | none |
| runtime-probed | none |
| historical | prior F-L0 and F-I notes, re-checked against source |

`lat check` was not run; the lat CLI is unavailable and the brief forbids editing `lat.md/`.
