# Settlement

## Question

Drive `applyZoneCompletion`; is the per-zone commit idempotent with no double-counted settlement?

## Contract

`lat.md/engine-support.md#Zone commits and spatial health` names `applyZoneCompletion` as the zone commit authority. The scheduler fires zone-complete commits in zone order as work advances across each zone boundary, and commit bits make replay idempotent (`src/farmbench/engine/scheduler/README.md`).

## What works

`probes/probe-04-harvest-settlement.seed1.ts` and `probes/probe-05-empty-eligibility.seed1.ts`:

- A completed zoned harvest order carries `committedZones: ['Z-01','Z-02']`, one commit per zone, with no duplicate entries (8 phases, `zoneProgress` 100/100).
- Re-calling `applyZoneCompletion(state, completedOrder, 'Z-01', clock)` on the already-committed order returns `committed: false` and `event: null`.
- Re-calling `applyZoneDECommit` on the harvested (fallow) zone mints no lot and leaves the stands unchanged; it appends an explanatory `ZONE_NOT_MATURE` notice to `state.notices` (state hash changes by that notice only).
- For a committable operation (`till`) with two zones:
  - first commit returns `committed: true` and applies the proportional effect (`residueKgHa: 766.07`);
  - a second call carrying the returned commit bit returns `committed: false` and the same state;
  - completeness is enforced: `applyZoneCompletion` throws if the zone progress is below 100, and the idempotency gate is `order.committedZones?.includes(zoneId)` at `src/farmbench/engine/scheduler/zone-commit.ts` line 66.
- Live wiring: `src/farmbench/engine/scheduler/index.ts` calls `applyZoneCompletion` per newly completed zone (line 1162), sets the commit bit on the order, emits `ZONE_COMPLETE`, then calls `applyZoneDECommit` (line 1182) for the same zone. Zone D/E effects are skipped at the legacy whole-field completion gate (line 2662), so no double settlement path remains.
- Legacy zone-less base effects are gated: for zoned committable ops the legacy whole-field completion is skipped (`scheduler/index.ts` line 2662 guard).

## What is broken or missing

- No double-count or idempotency flaw found in `applyZoneCompletion`.
- Contract note (by design, not a bug): the caller must persist the returned order (with the commit bit). `applyZoneCompletion` returns the updated order; the scheduler stores it. Passing a stale order without the commit bit re-applies the effect. Existing callers follow the contract.

## Recommended fix

- None required for this stage.

## Evidence

- Evidence class: `runtime-probed` (seed 1) + `source-verified`.
- Probe: `probes/probe-04-harvest-settlement.seed1.ts` → `.out` (idempotency block).
- Source: `src/farmbench/engine/scheduler/zone-commit.ts#applyZoneCompletion` (line 57); scheduler callers above; `src/farmbench/engine/scheduler/work-orders.ts#isZoneComplete`/`#commitZone`.

