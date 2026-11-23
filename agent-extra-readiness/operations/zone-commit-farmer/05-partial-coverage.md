# Stage 5 — Partial coverage

## Question

Is a zone commit refused until its coverage is fully applied?

## Intended contract (docs)

`lat.md/scheduler.md#Coverage and zones` (lines 13–17): coverage masks track which cells or zones are done; `commitZone` locks completed zones and `isOrderCoverageComplete` decides closure. `lat.md/scheduler.md#Coverage encoding and zone commits` (line 23): progress is acres-exact (`doneAcres / acres * 100`) and `assertCoverageInvariants` checks run ordering. `lat.md/spatial-internals.md#Coverage masks` (lines 37–41): `rasterizePasses`/`fullCoverPasses`/`workedFraction` prove which cells a pass worked.

## What works

- `applyZoneCompletion` guards on `isZoneComplete(order, zoneId)` at `zone-commit.ts:71`, which reads `zoneProgress[zoneId] >= 100` (`work-orders.ts:929-937`). Probe `composition.ts#partialCoverage`: an order with `zoneProgress {Z-01:40, Z-02:100}` calling commit on Z-01 threw `cannot commit incomplete zone Z-01`. So a partially covered zone is refused at the helper boundary.
- `advanceWorkOrder` fills zones in order and snaps the boundary exactly: `if (order.acres - doneAcres < 1e-9) { doneAcres = order.acres; for (zone) zoneProgress[zone.id] = 100; }` (`work-orders.ts:854-859`). Probe `dispatcher.ts`: after two phase advances, `zoneProgress {Z-01:100}`, `coverage.doneAcres: 40` (exactly the field acres), no partial residue applied.
- `commitZone` re-checks `isZoneComplete` at `work-orders.ts:967`, so even a direct stamp call cannot lock an incomplete zone.
- Coverage invariants (`assertCoverageInvariants`, `work-orders.ts:997`) run on each advance (`:826`, `:910`), and the RLE/permille fallback is documented in `lat.md/scheduler.md#Coverage encoding and zone commits`.

## What is broken or missing for an AI agent

- **The refusal is a thrown `TypeError`, not a typed tool rejection.** `applyZoneCompletion` throws (`zone-commit.ts:72`), so any caller that reached it outside the scheduler's `newlyCompletedZones` filter would produce a harness fault rather than an agent-visible `rejected` result. The live scheduler avoids this by only passing newly completed zones, but the helper's own boundary is not agent-safe.
- **The agent cannot see partial coverage to know a commit is pending.** The observation has no `coverage`/`zoneProgress` field (stage 1), and `get_zone_detail.progress` is `{}`. After a partial advance, the only way to infer coverage is internal state.
- **`isOrderCoverageComplete` is not used for closure.** The docs name it as the closure decision, but grep finds no caller; closure is `progressPct >= 100` at `work-orders.ts:911`. For a zoned order these agree only because `progressPct` is derived from `doneAcres`, but the documented guard is dead code.
- **No public tool exists to attempt a premature commit** and receive a clean refusal, so the guard cannot be observed from the tool surface.

## Fix

1. Replace the `throw new TypeError` at `zone-commit.ts:72` with a typed result (`committed:false`, an agent-visible `ZONE_INCOMPLETE` code) so a premature commit is a domain rejection, not a harness fault.
2. Surface `zoneProgress`, `doneAcres`, and `coverage` in `buildObservation` and `get_zone_detail` so an agent can see when coverage is complete before acting.
3. Wire `isOrderCoverageComplete` into the closure decision at `work-orders.ts:911` or remove it and update `lat.md/scheduler.md#Coverage and zones`.

## Evidence citations

`src/farmbench/engine/scheduler/zone-commit.ts#applyZoneCompletion:71-73`; `src/farmbench/engine/scheduler/work-orders.ts#isZoneComplete:935`, `#advanceWorkOrder:793-911` (snap `:854-859`, closure `:911`), `#assertCoverageInvariants:997`, `#isOrderCoverageComplete:940`; `src/farmbench/engine/spatial/coverage.ts#rasterizePasses/#fullCoverPasses/#workedFraction`; `--seed 1` probe fields `partialCoverage`, `finalZoneProgress`, `finalCoverageDoneAcres`.
