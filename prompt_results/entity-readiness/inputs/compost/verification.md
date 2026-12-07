# Verification: `compost`

## Fixed evidence setup

- Seed: **42**; ruleset: **current**; opening scenario: **"standard diversified farm"**; horizon: **365 days**.
- No dispatcher probe was authorized; nothing was executed. There are no runtime-probed claims.

## What was verified (source-verified)

- Profile and catalog identity: soil-amendments.ts:28-100; soil_amendment.json:21-30.
- Application, window, caps, ledger, idempotency: soil-amendments.ts:102-376.
- Inventory consumption: soil-amendments.ts:113-155, 279-289.
- Effect delivery: crop-nutrients.ts:42-59; agronomy.ts:1363-1374, 1762, 2008.
- Observation: tools/registry/soil-amendments.ts:46-76; soil-amendments.ts:387-430; observe-views.ts:3430.
- Invariants/NAV: state/invariants-extra.ts:469-483; scoring.ts:70-116.
- Purchase/delivery: input-market.ts:616-622, 661, 920-932, 1076-1112.

## What could not be verified

- The exact provider schema key set for `apply_soil_amendment` (the fallback table lives in a minified JSON that the available tools could not enumerate); C-7 is stated structurally.
- Dispatcher success for any path (no probe).
- Economic return for seed 42.
- Terminal-state reachability over 365 days.

## Queries used

Content searches for `amendmentUptakeFactor`, `amendmentWaterFactor`, `amendmentNitrogenCreditPerTick`, `amendmentAlerts`, `soilAmendmentAlerts`, `applySoilAmendment`, `AMENDMENT_PROFILES`, `consumeAmendmentInventory`, `AMENDMENT_OUT_OF_WINDOW_STAGES`, `phQualityFactor`.

## Evidence-class summary

| Class | Used |
|---|---|
| source-verified | all findings and stage claims |
| committed-artifact | none |
| runtime-probed | none |
| historical | prior F-01…F-06 notes, each re-checked against source |

`lat check` was not run; the lat CLI is unavailable and the brief forbids editing `lat.md/`.
