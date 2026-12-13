# Stage 6 - Grain-only smoke damage: is there a honey equivalent?

Verdict: **NOT A GAP** - grain uses a lot label, honey uses a colony taint that reaches grade.

## Evidence

- `recordBinEntry` in `bin-entry.ts` stamps `smoke_damaged` on grain lots above
  the dust/fire loss threshold, with a value/bushels loss, and at most 40
  retained records (`lat.md/environmental-systems.md#Worker safety`).
- `GRADE_DISCOUNTS` prices `smoke_damaged` at 0.35 (`grade-discounts.ts` 43).
- Honey has no `smoke_damaged` lot label, but it has an equivalent consequence:
  `smokeTaintPct` on the apiary entry feeds `honeyGrade` (A/B/C/processing,
  `apiary-quality.ts` 146-169), the harvest writes that grade onto the lot
  (`registry-apiary-harvest.ts` 252-288), and the lot sells at the grade
  multiplier (`market-sale-paths.ts` 725-744).
- `manage_bees clean_storage` is the honey remediation action
  (`registry-livestock-bees-actions.ts` 1475-1543); bin entry has no equivalent
  honey path because honey is not stored in bins.

## What is broken for an agent

- The taint is per colony and applies to all its honey, and the lot loses the
  taint provenance once sold (only the grade persists). A distinct
  `smoke_tainted` lot marker would make the chain auditable, but the economic
  consequence already exists.

## Fix

None required; optionally stamp `smoke_tainted` on the harvested lot for
provenance.
