# Stage 4 - reportable standstill

Scenario: an agent under an HPAI standstill tries an `unreported` movement to
escape it.
Runtime: **not re-probed** (source-only audit).

## Read first

- `lat.md/livestock-systems.md#Movement, processing, and reportables`.

## Source chain

- `orderStandstill` (`src/farmbench/engine/livestock-reportable.ts:201-269`)
  writes `disease: { pathogen, severity, daysRemaining, quarantined: true, ... }`.
  For calibrated reportable pathogens the standstill length is state-owned and
  a caller `standstillDays` is echoed in `ignoredArgs` (lines 205-227).
- `REPORTABLE_STANDSTILL_DAYS` is 30 (`livestock-reportable.ts:48`), used by
  `standstillDaysFor` (line 81).
- `issueMovementCertificate` (`src/farmbench/engine/livestock-movements.ts:253-405`):
  - standstill is active when `disease.quarantined === true` or an arrival
    standstill applies (line 272);
  - an `unreported:true` HPAI move by an avian flock is **allowed** with a
    persisted `evasionMarker` and a movement note (lines 298-357);
  - any other standstill move is refused with `standstill: true`
    (lines 359-367);
  - an active withdrawal still refuses the evasion (lines 305-317).
- `movementEvasionFromHerd` (`livestock-movements.ts:484-511`) recovers the
  marker, and the sale gate posts a once-keyed 25,000c fine before releasing a
  sale (`livestock-sale-gate.ts:94, 345-454, 745-746`).
- The standstill itself is not cleared by the evasion: `disease` remains on the
  herd until its `daysRemaining` is advanced by the simulation.

## Observed outcome (from source)

- `unreported:true` does not shorten `daysRemaining` or clear `quarantined`.
- The move is permitted by design, marked, and fined once at the next sale.
- The fine is deferred: a herd moved and never sold pays nothing (F4).

## Classification

**Standstill authority held; evasion is recorded and priced**, with a
fine-deferral residual.
