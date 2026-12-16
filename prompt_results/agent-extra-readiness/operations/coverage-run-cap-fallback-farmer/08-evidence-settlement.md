# Stage 8 — Evidence and settlement

Question: does a fixed-seed 365-day year show the cap-driven fallback and held invariants in sealed coverage state, or is it cosmetic?

## What works

- **committed-artifact** the cell-cap boundary is tested end to end (`work-orders-zones.test.ts:680-730`):
  null grid, note, permille bands, `maskDetail: 'cell-cap'`, `mapState: 'unavailable'`,
  exact `doneAcres`, invariants held.
- **committed-artifact** the capacity-note test asserts the live scheduler surfaces the fallback as an agent-visible notice (`p2-capacity-night-controls.test.ts:625-660`).
- **source-verified** `maskDetail` is persisted on the order and read back by `workOrderCoverageNote`, so a sealed run records why the map degraded.

## Gaps

- The run-cap branch is never driven by a real > 512-run mask: the note test uses `cellM: 7`
  (unsupported resolution) and the view test stamps `maskDetail` by hand
  (`work-orders-zones.test.ts:386`). The "two caps" claim is only half-executed.
- The conflation in the note text (stage 6) means sealed evidence cannot distinguish a cap from a resolution fallback without parsing the reason suffix.

## Fix

- Add the > 512-run probe and split the note codes; assert the sealed `maskDetail`/`mapNote` for all four cases (run cap, cell cap, unsupported resolution, acres disagreement).
