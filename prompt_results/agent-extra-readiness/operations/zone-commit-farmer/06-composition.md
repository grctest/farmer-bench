# Stage 6 — Composition

Question: does the whole-field multiplier equal the documented composition of all zone factors?

## What works

- **source-verified** each zone applies `legacy ** (zoneAcres/orderAcres / coveredFraction)`, so
  committing every zone multiplies to
  `legacy ** (sum(zoneAcres)/orderAcres / coveredFraction) = legacy ** 1 = legacy` when
  `coveredFraction = sum(zoneAcres)/orderAcres`. The headland case is normalized explicitly
  (zone-commit.ts:100-110).
- **committed-artifact** `tests/unit/engine/work-orders-zones.test.ts:266-299` asserts
  `zoneFactor` composition and that per-zone till commits compose to the legacy 0.5 residue
  factor.
- **source-asserted** integral operations (stone classes, bale) apply only on the final zone
  (`isFinal` checks `committedZones.length + 1 >= zones.length`), so they cannot over-apply.
- **source-verified** lime incorporation flips the pending lime status only on the final zone
  (zone-commit.ts:127-160), so a partial till cannot consume a pending application.

## Gaps

- Composition is tested for till and the generic factor, not for every C-owned op (mulch, roll,
  weed, stone_pick, bale_straw).

## Fix

- Extend the zone-commit test table to every `ZONE_COMMITTABLE_OPS` entry asserting the final
  multiplier equals the legacy whole-field value within float tolerance.
