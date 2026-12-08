# Findings and fixes — year boundary and multi-season memory

Ranked Critical / High / Medium / Low. No Critical, High or Medium finding was established from
source.

## Resolved since prior audit

No prior `prompt_results/consequences/cross-system/06-year-boundary-and-multi-season-memory/`
report exists in this workspace, so there is nothing to mark resolved or still-open.
Per-entity audits in `prompt_results/consequences/{animals,crops}/` are historical only.

## F-01 — Deep-compaction carryover alert discloses a decay that persisted state never applies

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/soil-grading.ts#deepCompactionCarryover`
  (lines 158-215: `carried = current * DEEP_COMPACTION_ANNUAL_PERSISTENCE ** yearsElapsed`),
  emitted by `src/farmbench/engine/observe-alerts.ts#deepCompactionCarryoverAlerts`
  (lines 2418-2447). The persisted `FieldState.deepCompaction` is only rewritten by tillage
  (`src/farmbench/engine/crop-operations.ts:1821-1829,1861,1906`); a grep shows no other
  writer, and `soilGradingQualityFactor` (`soil-grading.ts:548-551`) and `scoring.ts:404,415`
  read the field directly.
- **Why it matters:** across a year boundary the alert advertises `carried` (for example 90%
  after one year), but the value priced by yield, settlement and NAV is the undecayed field.
  The operator-visible degradation and the settled degradation disagree, and the advisory
  projection is not clearly separated from the persisted number it claims to describe.
- **Exact fix:** choose one authority. Either (a) apply the carry in a Night pass at the year
  boundary by writing `deepCompaction = deepCompactionCarryover(...).carried` (then the alert
  and settlement agree), or (b) if the design intent is that the year change never heals deep
  compaction, make `deepCompactionCarryoverAlerts` disclose the actual persisted value
  (`carried === current`) and rename the projection so it cannot be read as applied decay. Do
  not leave a disclosed 10%/year decay with no writer.
- **Positive regression:** set `deepCompaction = 0.8` at day 364, roll to day 1 of the next
  year → the value used by `soilGradingQualityFactor` equals the value disclosed by the alert
  (both 0.72 under option (a), or both 0.8 under option (b)).
- **Negative regression:** tillage on a 0.8 field → `deepCompaction` drops by the bounded
  tillage relief and the alert reports the new value; no double application of the annual
  persistence and the tillage relief in the same year.

Re-verified: `soil-grading.ts:158-215`, `observe-alerts.ts:2418-2452` (source-verified). The
alert's data block additionally asserts `basis: 'persisted-state'` and `settlementInput: true`
(`observe-alerts.ts:2445-2446`) for the unpersisted carried factor; the only writer of
`FieldState.deepCompaction` remains tillage (`crop-operations.ts:1821-1829,1861,1906`).

## Enhancement pass summary

| Finding | Disposition |
|---|---|
| F-01 | Confirmed (Low) |

Counts: 1 confirmed, 0 corrected, 0 invalidated, 0 new.
