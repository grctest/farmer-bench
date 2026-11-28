# Stage 3 — Last-zone remainder

The implementation does **not** give the final zone all leftover rows; it distributes them by largest fractional remainder. `[SOURCE]`

## Source

`grid-tick.ts#byRemainder:342-354` sorts zone indices by descending `exact - floor` with an index tie-break and adds one row to each until `remainder` is exhausted. The comment at `:308-315` states that no zone absorbs another zone's rows or the headland. `[SOURCE][ARTIFACT]` `lat.md/spatial-realism.md#Field zones:13` already describes largest-remainder distribution with tail headland.

## `--seed 1` probe [RUNTIME]

70/30 required no leftover row. In general the zone with the larger fraction receives any remainder, not necessarily the last zone; no cell is dropped or duplicated by the allocation loop (`:355-365`).

## Verdict

PASS on implementation; F3 is a prompt-wording mismatch only (prompt is read-only here).
