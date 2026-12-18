# Stage 4 — Idempotency

Question: is a repeated completion of the same zone a no-op?

## Verdict

**Works.** A repeated commit returns the identical state reference with a `null` event and does not
re-apply the zone factor. The suspected double-stamp seam is not present.

## What works (source-verified)

- `zone-commit.ts#applyZoneCompletion` guard (`:66–68`):
  `if (order.committedZones?.includes(zoneId) === true) return { state, order, committed: false, event: null };`
  — no field write, no effect, identical state object.
- `work-orders.ts#commitZone` (`:1380–1392`): returns `order` unchanged when the zone is already
  committed (`:1387`); otherwise appends the zone once (`:1388–1391`). Its doc comment explicitly
  states re-commits never double-apply.
- Live retry path is guarded twice:
  1. `scheduler/index.ts:1140` iterates only `newlyCompletedZones(order, advanced)`; that helper
     (`work-orders.ts:1363–1373`) requires the zone to transition from `<100` to `>=100`, so a
     zone already at 100 on replay is never offered to `applyZoneCompletion`.
  2. Even if it were offered, the committed-zone guard above returns a no-op.
- Pause/resume preserves the truth: `committedZones`, `zoneProgress` and `coverage` are retained on
  the order (`work-orders.ts#coverageGridForOrder`/`rasterizeOrderCoverage` and the commit bit),
  and `scheduler/index.ts` reuses them rather than resetting progress. Committed test (read, not
  executed): `tests/unit/engine/work-orders-zones.test.ts:191–208` asserts `commitZone` is
  idempotent by reference and that pause/resume preserves `committedZones`, `zoneProgress`, and
  `coverage`; `:320–332` asserts a replay commit reports `committed: false`.
- The field-effect half is also single-shot: on zoned C-owned orders the legacy whole-field
  completion is skipped (`scheduler/index.ts:2588–2594`), so a re-dispatch cannot add a second
  `0.5×` residue factor.

## Gaps

- None that affect correctness. The only related observation gap is that `get_observation`'s work
  order slice does not publish `committedZones` (`realism/zone-observation.ts:31–41`), though the
  verify tool does (`tools/registry/scheduler.ts:1156` → `workOrderCoverageView`, which includes
  `committedZones` at `work-orders.ts:1410`). See stage 1 fix.
- The double invocation of `commitZone` described in stage 3 is idempotent, so it does not
  threaten idempotency — tracked separately as F2.

## Fix

- None required for idempotency. Optional: publish `committedZones` in
  `zoneWorkOrderSlice` for observation parity (stage 1).

## Design-doc anchors

- `lat.md/scheduler.md#Coverage and zones` line 33: "`commitZone` is idempotent, so replaying a
  zone completion cannot inflate progress or double-apply an effect."
- `lat.md/scheduler.md#Coverage encoding and zone commits` line 41: "checks the idempotent commit
  bit first and stamps it on the returned order itself — re-committing a zone is a strict no-op
  returning the identical state reference".
