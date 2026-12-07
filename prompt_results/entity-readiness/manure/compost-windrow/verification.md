# Verification - compost windrow (`compost windrow`)

## Fixed evidence setup

- Seed: 42
- Ruleset: current ruleset in `src/farmbench`
- Opening scenario: "standard diversified farm" (`configId: 'standard'`)
- Horizon: 365 days

## What was verified (source-verified)

- `COMPOST_TURNS_REQUIRED = 3`, `COMPOST_CURE_DAYS = 60`,
  `COMPOST_FINISHED_SHARE = 0.55`, `MAX_COMPOST_WINDROWS = 12`
  (`manure-storage.ts:102-111`).
- `buildCompostPile`, `turnCompost` and `applyFinishedCompost` are live tool
  handlers; the cure transition runs in the Night composer
  (`finance-system.ts:198`).
- `applyFinishedCompost` delegates to `applySoilAmendment` and to the shared
  setback/winter gates, and changes field nutrient state.
- Windrow feedstock is reconciled against the mass ledger by the invariant.
- `manureStorageSafe` and `manureReconciliation` have live callers (prompt
  premise stale).

## What could not be verified

- Runtime behaviour of any dispatcher path - **not re-probed**.
- A fixed-seed 365-day profit reconciliation and a second-season replay.
- Spreader-capacity failure behaviour: not modelled.

## Commands / queries used

Searches for `buildCompostPile`, `turnCompost`, `applyFinishedCompost`,
`COMPOST_TURNS_REQUIRED`, `COMPOST_CURE_DAYS`, `COMPOST_FINISHED_SHARE`,
`MAX_COMPOST_WINDROWS`, `applySoilAmendment`, `conditionPct`; direct reads of
`manure-storage.ts`, `soil-amendments.ts`, `manure-application.ts`,
`registry/manure-storage.ts`, `registry/manure.ts`, `manure-invariants.ts`,
`finance-system.ts`.

## Evidence-class summary

- source-verified: all findings and stage claims.
- committed-artifact: none relied on.
- runtime-probed: none.
- historical: none relied on.
