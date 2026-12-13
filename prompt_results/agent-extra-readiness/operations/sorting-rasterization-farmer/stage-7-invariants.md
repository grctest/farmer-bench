# Stage 7 - Invariants

After each advance, does `assertCoverageInvariants` accept sorted, non-overlapping runs and reject overlaps or out-of-range coordinates?

## What works

`assertCoverageInvariants` (`src/farmbench/engine/scheduler/work-orders.ts:1405-1479`) is called at the end of every zoned `advanceWorkOrder` (`:1319`) and enforces:

- `doneAcres` finite, within `[0, order.acres]` (`:1409-1415`).
- `progressPct == doneAcres/orderAcres*100` within 1e-6 (`:1416-1419`).
- `doneRuns.length <= WORK_ORDER_MASK_RUN_CAP` (`:1425-1427`).
- Each run: integer coordinates, `r1 > r0`, `c1 > c0`, non-negative, coordinates and run area within `WORK_ORDER_MASK_CELL_CAP` (`:1431-1451`).
- Cumulative run cells within the cell cap (`:1452-1455`).
- Lexicographic ordering by `(r0, c0)` (`:1456-1459`) and a full pairwise overlap check so a narrow run nested in a wider earlier run is still rejected (`:1460-1470`).
- `zoneProgress` entries finite and within 0..100 (`:1474-1478`).

It accepts both permille bands (rows = zone index, `c1 <= 100`) and true cell-mask runs (`:1420-1424`), and the run cap makes the pairwise check bounded.

## What is broken or missing

- Ordering is checked as strictly increasing `(r0, c0)` rather than by the full rectangle order; combined with the pairwise overlap check this rejects overlaps, but two runs with equal `r0` and increasing `c0` where the later one starts left of an earlier one's `c0` would be caught by the pairwise check. No gap found in practice.
- The invariant validates the *order's* runs but not that the runs match the mask implied by `zoneProgress`/`doneAcres` - a wrong-but-well-formed encoding passes (the mask/acre disagreement is only a note, stage 4).
- `commitZone` throws `TypeError` for an incomplete zone (`:1372-1378`), which would classify as a harness fault if an agent-triggered path reached it; current callers only commit newly-completed zones (`src/farmbench/engine/scheduler/index.ts:1126-1145`), so it is latent.

## How to fix

- Add a cross-check: recompute the mask from `zoneProgress` when the grid is available and compare run count/work fraction within tolerance (escalate the existing note to a rejection or clamp).
- Convert `commitZone`'s incomplete-zone guard to a `FarmBenchError` domain code.

## Evidence

- `src/farmbench/engine/scheduler/work-orders.ts:1319,1367-1384,1405-1479`; `src/farmbench/engine/scheduler/index.ts:1126-1145`.
- `lat.md/scheduler.md#Coverage encoding and zone commits`.
- Test intent (read, not run): `tests/unit/engine/enh-slice-19.test.ts:134,167-171`.
- Runtime: not re-probed.
