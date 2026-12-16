# Stage 7 — Mitigation payoff

**Question:** under `--seed 1`, compare a stony uncaught-rock year with a clean
year; cash must differ.

## What the source shows

- **Stone pick:** `applyFieldOperationCompletion`'s stone-pick branch reduces `field.stoneLoad` by one per pass (min 0), so later harvest stone dockage and damage probability fall. The operation is priced as a normal work order.
- **Rock trap:** `rockIngestionOutcome({ trapEngaged: true })` returns zero damage/downtime, so an engaged trap avoids both the repair roll and the out-of-service block.
- **Stony uncaught year:** up to 12% quantity dockage plus a seeded repair of 8,500-25,500 cents, up to 6 points of machine condition and 2 days of downtime (which can delay the harvest window).
- The stone-damage roll is seeded per field/day/year, so the comparison is reproducible.
- No committed `--seed 1` artifact compares the arms; no targeted probe was run here.

## Verdict

**Works in source; unverified by artifact.** The mitigation is economically meaningful, but F1 makes the repair bill's magnitude and certainty inconsistent with the published constant.

## Evidence

Source-verified: `engine/crop-operations.ts` (stone pick),
`engine/harvest.ts#rockIngestionOutcome`, `#applyHarvestDowntime`,
`engine/crop-completion-harvest.ts#postHarvestLedger`.
