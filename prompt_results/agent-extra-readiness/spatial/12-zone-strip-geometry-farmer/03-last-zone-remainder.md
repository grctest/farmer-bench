# Stage 3 — Last-zone remainder

**Question (prompt §3.3).** Does the final zone take the leftover rows so no cell is dropped or
duplicated?

## What works (source-verified)

- `src/farmbench/engine/spatial/grid-tick.ts#zoneStripsForField` distributes the integer remainder
  by largest fractional share with an index tie-break (`:661–675`), then lays strips contiguously
  in zone order (`:676–687`). Because `remainder = usableRows - sum(floor(exact))` and the loop
  consumes every remainder unit (`:671–675`), `sum(allocation) === usableRows`.
- Consequently the strips tile exactly rows `[0, usableRows)` with no gap and no overlap, and no
  cell inside the worked region is dropped or duplicated. Rows `[usableRows, grid.rows)` are the
  headland (stage 4).
- The documented intent is "largest-remainder rounding" (`lat.md/spatial-realism.md#Field zones`
  :13), which matches the code. The prior audit's "final zone takes the leftover" framing is a
  probe-prompt expectation, not the design contract; it is reclassified as **not a defect** below.

## What is broken / missing for the agent

- The remainder rule is deterministic but not "last zone": for shares 33/33/34 over 10 rows the
  last (0.4 fraction) zone gets the spare row, but for 40/35/25 the first zone would. An agent
  assuming the last zone absorbs rounding (as the prompt stage worded it) would mis-predict strip
  boundaries. `get_grid_status` does publish the resulting row ranges (`grid.ts` :81–92), so the
  agent can observe the truth after the first tick, but the rule itself is not explained in the
  tool description.

## How to fix

No code change required for correctness. Add one line to the `get_grid_status` description
(`src/farmbench/tools/registry/grid.ts` :143–144) stating that rows are apportioned by
largest-remainder across zones, and keep the stage-3 expectation aligned with the documented
contract. Optionally publish `allocation` per zone alongside the strip rows.

**Docs:** `lat.md/spatial-realism.md#Field zones` (:13), prior report `03-last-zone-remainder.md`.
**Runtime:** not re-probed.
