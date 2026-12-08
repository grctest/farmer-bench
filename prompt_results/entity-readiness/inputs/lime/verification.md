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

## Enhancement pass

Re-verified the report against the current tree; runtime not re-probed (seed 42 · current ruleset · standard diversified farm · 365 days).

- Re-verified in source: `catalog/data/products/soil_amendment.json:1-62`; `tools/registry-work-order-lime.ts:21-226,245-413`; `engine/crop-operations.ts:639-749,1838-1876`; `engine/soil.ts:715-744`; `engine/soil-amendments.ts:28-79`; `tools/registry-work-orders.ts:1603-1629`; `engine/input-market.ts:616-622`; `engine/spatial-nutrients-spray-health.ts:1142`.
- All seven original findings re-derived as still true; no finding invalidated.
- New: NEW-01 (Medium) - `applyLime` moves pH toward 6.8, so liming a field at 6.8 < pH < 7 lowers pH while the ceiling gate (pH ≥ 7) allows the order.
- Could not be verified: whether the completion `TypeError` is caught at runtime; dispatcher success; economic payback; terminal-state reachability. No tray/ton conversion probe exists.
- Grep/read queries used: `applyLime`, `applyLimeWorkOrder`, `createLimeWorkOrder`, `LIME_PH_CEILING`, `LIME_VRA_TARGET_PH`, `applied_pending_incorporation`, `incorporationPlanned`, `reservedQuantityLb`, `AMENDMENT_PROFILES`, `isAmendmentId`, `phQualityFactor`.
- Evidence-class summary: source-verified for every re-checked claim; no committed-artifact, runtime-probed or historical evidence used.
