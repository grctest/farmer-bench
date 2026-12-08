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

## Enhancement pass

Re-read the current tree under `src/farmbench` at every cited symbol using
read/grep/glob only, with no project code executed: no `bun test`, no harness,
no model provider, no dispatcher probe, no lat CLI.

### Re-verified (source-verified)

- WD-01: `automation.ts:436-443` (no rider) versus `waste-system.ts:502-508`
  (finance path passes it); `lat.md/environmental-systems.md:29` documents it.
- WD-02: `waste-system.ts:262-267,500-505,532`; the year-keyed stamp also
  re-posts the same spill in the next crop year.
- WD-03: `automation.ts:444-447`.
- WD-04: `waste-system.ts:86,100,118,634-659,794-797`;
  `operations.ts:199-204,329-336`.
- WD-05: `operations.ts:73-100,114-142`.
- WD-06: `waste-system.ts:640-659`; `deadStockConditionSeverity` live elsewhere
  (`livestock-husbandry.ts:1503,1582`, `predation.ts:619`,
  `observe-views.ts:1087`).
- WD-07: `waste-system.ts:135-147`; public barrels only (`public/engine.ts:627`,
  `public/engine-operations.ts:245`).
- WD-08: `waste-system.ts:758-810`; `manure-storage.ts:89-93`;
  `manure-application.ts:37-66`.
- WD-09: `operations.ts:278`; `waste-system.ts:245-255`;
  `invariants-waste.ts:45` requires the stored marker.
- NEW-01: `automation.ts:400-488` with `scheduler/index.ts:2100-2103` versus
  `waste-system.ts:496-532`.
- NEW-02: `waste-system.ts:857-887,890-904`; `registry/manure.ts:773-831`.
- NEW-03: `waste-system.ts:457-464`; `automation.ts:410-413`;
  `operations.ts:103-119`; only `collect_waste` writes
  `lastCollectionYearIndex` (`operations.ts:195`).

### What could not be verified

- Runtime behaviour of any Night path: **runtime not re-probed** (fixed setup
  would be seed 42, current ruleset, "standard diversified farm", 365 days).
- A fixed-seed 365-day duty/fine reconciliation.

### Queries used

grep: `WASTE_`, `advanceWasteNightTick|advanceWasteInspectionNight|runNightAutomations`,
`wasteInspectionOutcome`, `pollutionLiabilityCents|pollutionRider`,
`deadStockConditionSeverity|nextCollectionDay`, `chargeWasteDuty`,
`lastCollectionYearIndex`, `'manure_storage'`, `conditionPct`. Direct reads:
`waste-system.ts`, `automation.ts`, `lending-night.ts`,
`scheduler/index.ts`, `registry/operations.ts`, `registry/manure.ts`,
`registry/manure-storage.ts`, `invariants-waste.ts`,
`lat.md/environmental-systems.md`.

### Evidence-class summary

- source-verified: every re-verified finding and the three new findings.
- committed-artifact: none.
- runtime-probed: none.
- historical: none relied on.
