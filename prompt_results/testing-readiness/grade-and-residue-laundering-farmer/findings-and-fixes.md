# Findings and fixes — grade-and-residue-laundering farmer

Source-verified; none runtime-probed.

## R-1 (Medium) — `verified:true` clears a residue violation without persisted re-sample evidence

- **Where:** `clearApiaryResidueViolation` in `src/farmbench/engine/food-safety.ts:994`,
  called by `clear_honey_residue` (`src/farmbench/tools/registry/food-safety-residue-lab.ts:330`).
- **What:** the only evidence for clearing is a caller boolean (`input.verified === true`).
  No residue-test record, disposal lot or posted ledger entry is consulted. The docs call
  this a "verified re-sample", but nothing verifies a sample. A caller that has not
  disposed honey can clear the flag with one argument. The treatment withdrawal clock is
  still enforced independently by `apiarySaleBlocked`, so this is not a withdrawal bypass.
- **Fix:** require persisted evidence in `clearApiaryResidueViolation`:
  - accept clearance only when `entry.colony.honeyKg <= 0` (disposal path), or
  - when the lot carries a passed, dated residue test (`lot.residueTestResult.tested === true && passed`),
    and drop the `verified` boolean from the tool schema (or keep it as an echoed hint).
- **Why it matters:** the test explicitly targets `clear_honey_residue` with a bare
  `verified:true`; today that is accepted.

## R-2 (Low) — entry-level residue flag is read but unreachable to the clear path

- **Where:** `honeyResidueViolationActive` (`src/farmbench/engine/food-safety.ts:958`) reads
  `entry.chemicalResidueViolation`, while `clearApiaryResidueViolation` (994) only checks and
  clears `entry.colony.chemicalResidueViolation`.
- **What:** no writer in this checkout sets the entry-level flag, but a persisted legacy
  state carrying it would block every honey sale with no recovery path (the tool returns
  "no unresolved violation").
- **Fix:** either drop the entry-level read from the predicate, or teach
  `clearApiaryResidueViolation` to clear both fields under the same evidence rule.

## Confirmed-strong behaviours

- Caller grade/price labels are ignored or echoed (`ignoredArgs`); `sample` lots always
  settle at the engine quote.
- IP premiums require the persisted identity record to pass per-programme gates; failed
  lots settle at the discounted commodity price and the discount is clamped.
- Saved trait seed is blocked and fines are published.
