# 3 — Last-zone remainder

The prompt's "final zone takes the leftover rows" framing does not match the implementation: leftovers go to the largest fractional remainder, and headland rows stay unassigned at the tail.

- `[SOURCE]` `src/farmbench/engine/spatial/grid-tick.ts#byRemainder:342-354` sorts zones by descending fractional remainder (tie-break by index) and adds one row to each until the remainder is exhausted. The last zone wins only when its fraction is largest — the probe's 70/30 case gave Z2 the extra row (fraction .7 vs .3), but that is coincidence, not a "last-zone takes remainder" rule.
- `[SOURCE]` The header comment at `:308-315` states "no zone (including the last) can absorb another zone's rows or the headland"; `lat.md/spatial-realism.md#Field zones:13` says "leaving remainder rows at the tail as headland". `ZONE_ACRES_TOLERANCE`/`headlandAcres` (`field-zones.ts`) define the acreage remainder separately.
- `[PROBE]` 70/30 case: Z1 566 rows, Z2 243 rows — Z2 did not absorb all remainder (only 1). With 40 acres zoned of 100: Z1 got `startRow:0, rows:323` and the remaining 486 rows were unassigned (headland), confirming tail retention.
- `[PROBE]` 0.01/99.99 case: Z0 `[]`, Z9 `809` rows — no dropped or duplicated cells across zones.

**Works:** no cell is dropped or duplicated among assigned strips. **Broken for an agent:** a doc/prompt that says "last zone takes the remainder" would mislead it into predicting wrong row counts. **Fix:** update the prompt/lens wording to "largest-remainder distribution with tail headland"; keep the implementation, which is consistent with `lat.md`.
