# Stage 2 — Plan fanout

Question: drive `planPlantFanout` and `planHarvestFanout`; do they enumerate every zone with no
skips or duplicates?

## What works (source-verified)

- `src/farmbench/engine/zone-fanout.ts#parseZoneScope` (`:82-137`) resolves absent keys and
  `scope:"all"` to **all** zone ids (`:86-88`, `:136`), so a whole-field verb enumerates the full
  field. Explicit `zones[]`/`zone_ids[]` are deduped with `[...new Set(ids)]` (`:124`), and a
  single `zoneId` yields one id (`:134`). Unknown ids return `ZONE_NOT_FOUND` (`:119`, `:131`).
- `src/farmbench/engine/zone-fanout.ts#planPlantFanout` (`:192-266`) maps **one outcome line per
  target id**, deduped (`[...new Set(targetIds)]`, `:216`), calling `crop-zones.ts#validateZonePlant`
  per zone and returning `{zoneId, ok, code?, detail?}`. Cropping-acre over-subscription is
  rejected up front (`:197-215`).
- `src/farmbench/engine/zone-fanout.ts#planHarvestFanout` (`:269-344`) likewise emits one line per
  deduped target id (`:295`) with per-zone gates: no stand → `ZONE_NOT_MATURE` (`:306-317`), failed →
  `ZONE_FAILED` (`:318-325`), not mature → `ZONE_NOT_MATURE` (`:326-333`), PHI → `ZONE_PHI_BLOCKED`
  (`:334-341`), else `ok:true` (`:342`).
- `src/farmbench/engine/zone-fanout.ts#headlineSkips` (`:165-171`) sorts skip lines first so a
  partial pass is never buried.
- Live callers confirmed: `planPlantFanout` ←
  `src/farmbench/tools/registry-work-order-planting.ts:1946`; `planHarvestFanout` ←
  `src/farmbench/tools/registry-work-order-harvest.ts:700`; `parseZoneScope` ← all three
  work-order tools (planting `:1938`, harvest `:692`, `registry-work-orders.ts`). No dangling
  published helper in this lens.

## What is broken / missing (Low, finding F3)

- The planners iterate only `targetIds`, not the field's full zone set. When `scope.mode ===
  'zoned'` an agent that omits a zone gets no line for it at all — the omission is invisible in
  `zoneResults`. For whole-field operations `parseZoneScope` supplies every id, so the common case
  is complete; the guard is by convention, not enforced by the planner. Live chain:
  `registry-work-order-planting.ts:1946` → `planPlantFanout` → `new Set(targetIds)` (`:216`) — no
  cross-check against `fieldZones`.
- `headlineSkips` is a stable sort on `Number(ok)`; duplicate target ids are removed, so no
  duplicate outcome lines, but the dedup is last-writer-deterministic only when ids match exactly
  (string/object entries normalized in `parseZoneScope:108-123`).

## How to fix

- In both planners, after building the outcome list, compare the set of emitted `zoneId`s against
  `zones.map(z => z.id)` for whole-field scope and append an `UNPLANNED_ZONES` outcome line
  (or a `mixedFieldNotice` skip line) for any omission; keep zoned scope caller-limited but echo
  the requested-vs-known set in `data.ignoredArgs`/`zoneResults` so a partial id list is explicit.
- Add a fixed-seed test that calls the whole-field plant/harvest tools with a two-zone field and
  asserts `zoneResults.length === fieldZones.length`.

## Evidence

- All citations above are source-verified in the current checkout. No runtime probe was executed
  (per operator instruction); dynamic behavior not re-probed.

## Resolved since prior audit

- Prior F3 is confirmed: still caller-limited by design (not a regression).
