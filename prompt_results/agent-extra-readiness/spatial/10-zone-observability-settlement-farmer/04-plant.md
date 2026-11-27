# 4 — Plant

`plantZone` is live and fanned out per zone; the seeded field had no crop to plant, so the mutation was source-verified rather than runtime-probed here.

- `[SOURCE]` `src/farmbench/engine/crop-zones.ts#plantZone:444-…` validates the zone plant (`validateZonePlant`), clears/replaces that zone's stand, and returns a new zones array (immutable map). It is reached from `src/farmbench/engine/crop-zone-commit.ts:266` (D-owned plant work-order commit) and from `crop-zones.ts:844` (replant clearing path); the tool path is `tools/registry-work-order-planting.ts:1400` planning + `registry-work-order-harvest.ts`-style commit machinery.
- `[SOURCE]` `crop-zone-commit.ts:250-290` plans each zone via the fanout outcome and calls `plantZone(zones, {...})` once per successfully planned zone; the commit bit (`committedZones`) prevents a second application on replay (`crop-zone-commit.ts` uses `isZoneComplete`/`commitZone` patterns alongside `applyZoneCompletion`).
- `[PROBE]` `planPlantFanout` on the seed-1 realism field reported `Z-01 ok:true` for `corn` at day 100 with adequate soil temperature — the plan covers the real zone; no actual plant work-order execution was performed in this audit.
- `[SOURCE]` `bun test tests/unit/engine/crop-zones.test.ts` passed 12/12 (53 expects), covering zone plant/advance/harvest helpers.

**Works:** single-zone targeting and fanout wiring are live. **Broken for an agent:** no tool returns "zone Z planted exactly once" evidence beyond `zoneResults` in the planning response. **Fix:** include committed zone ids and per-zone stand state in `get_field_status` so an agent can verify once-only planting after settlement.
