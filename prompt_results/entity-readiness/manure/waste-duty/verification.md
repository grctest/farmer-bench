# Verification - waste duty (`waste duty`)

## Fixed evidence setup

- Seed: 42
- Ruleset: current ruleset in `src/farmbench`
- Opening scenario: "standard diversified farm" (`configId: 'standard'`)
- Horizon: 365 days

## What was verified (source-verified)

- 11 duty kinds, regulation linkage, and a per-duty price table
  (`waste-system.ts:92-122,758-810`).
- `WASTE_COLLECTION_INTERVAL_DAYS = 7`, `DEAD_STOCK_DEADLINE_MIN/MAX_HOURS =
  24/72`, `NOTICE_TO_COMPLY_DAYS = 14`, `WASTE_SPILL_BASE_PENALTY_CENTS = 500`,
  per-tick liability cap 50,000.
- `advanceWasteNightTick` is called from `finance/lending-night.ts:181`;
  `wasteInspectionOutcome` is called from `automation.ts:436` and the Night tick.
- Polluted-rider premium (10 % of cap) and activation are live; the rider is
  honoured in the Night tick but not the automation inspection path.
- Duty charges post through the balanced ledger with idempotency stamps.

## What could not be verified

- Runtime behaviour of any Night path - **not re-probed**.
- A fixed-seed 365-day duty/fine reconciliation.
- Whether the one-time overflow fine and one-time rider premium match design
  intent (recorded as characteristics, not defects).

## Commands / queries used

Searches for `WASTE_`, `advanceWasteNightTick`, `wasteInspectionOutcome`,
`pollutionLiabilityCents`, `pollutionRider`, `deadStockConditionSeverity`,
`chargeWasteDuty`, `nextCollectionDay`; direct reads of `waste-system.ts`,
`automation.ts`, `lending-night.ts`, `registry/operations.ts`,
`registry/manure.ts`, `observe-alerts.ts`.

## Evidence-class summary

- source-verified: all findings and stage claims.
- committed-artifact: none relied on.
- runtime-probed: none.
- historical: none relied on.
