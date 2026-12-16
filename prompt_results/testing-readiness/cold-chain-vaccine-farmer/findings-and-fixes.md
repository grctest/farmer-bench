# Findings and fixes — cold-chain vaccine farmer

Source-verified; none runtime-probed.

## C-1 (Low) — vaccination records are not tied to the fridge state that authorised them

- **Where:** `vaccinateHerd` (`src/farmbench/engine/livestock-disease.ts`) and
  `runHealthDiagnostic` (`src/farmbench/engine/herd-health-programme.ts`).
- **What:** a successful roll writes a normal vaccination record with an efficacy-scaled
  coverage, but the record does not store the efficacy or excursion count that produced it.
  A later audit cannot tell an effective dose from a lucky roll during a degraded chain, and
  an invariant cannot check `efficacy` against `fridgeExcursions`.
- **Fix:** stamp `coldChainEfficacy` and `fridgeExcursions` on the vaccination record, and
  add a livestock invariant that a record's stamped efficacy equals
  `max(0, 1 - excursions × 0.1)` for its stamp day (or is marked legacy-absent).

## C-2 (Low) — `advanceHerdWorkNight` swallows a non-ok fridge result

- **Where:** `advanceHerdWorkNight` (`src/farmbench/engine/herd-work.ts:617`).
- **What:** `return result.ok ? result.state : state` drops any error branch silently. If
  `checkVaccineFridge` ever gains a rejecting path, the excursion would be lost with no
  evidence.
- **Fix:** record a bounded warning (or throw a `HarnessError`) on the non-ok branch instead
  of returning the unchanged state.

## Confirmed-strong behaviours

- Efficacy is derived from persisted excursions and reaches zero at ten.
- The Night caller owns the excursion count, enforces the 9 °C threshold and reads power state.
- A failed roll leaves no vaccination record and no coverage.
- Coverage is computed from records; there is no persistable coverage claim.
