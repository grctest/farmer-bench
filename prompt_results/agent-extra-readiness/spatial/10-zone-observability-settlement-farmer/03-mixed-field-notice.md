# 3 — Mixed-field notice

Skipped zones are head-lined in a notice, but that notice travels only in the tool result, not in canonical state.

- `[SOURCE]` `src/farmbench/engine/zone-fanout.ts#mixedFieldNotice:101-115` builds `{code:'MIXED_FIELD_USE_ZONE_TOOL', message:'skipped Z(code); … verb fanned out per zone on heterogeneous field …'}`; `headlineSkips:118-124` sorts failed lines first.
- `[PROBE]` `mixedFieldNotice('F-001','plant',plantLines)` → `"skipped NOPE(ZONE_NOT_FOUND); plant fanned out per zone on heterogeneous field F-001"`; harvest notice → `"skipped Z-01(ZONE_NOT_MATURE), NOPE(ZONE_NOT_FOUND); harvest fanned out per zone on heterogeneous field F-001"`; `headlineSkips` moved `NOPE` (failed) ahead of `Z-01` (ok).
- `[SOURCE]` Live callers attach it to the **tool data payload**: `src/farmbench/tools/registry-work-order-planting.ts:1577-1585` and `registry-work-order-harvest.ts:661-669` return `data: {zoneResults: ordered, notices: [...]}`. Repo-wide grep finds no `state.notices` write for `MIXED_FIELD_USE_ZONE_TOOL`; `buildObservation` reads only `state.notices` (`observe.ts:2449-2451`).
- `[SOURCE]` `lat.md/engine-support.md#Zones and spatial readers:73` promises "skipped zones are head-lined in the `MIXED_FIELD_USE_ZONE_TOOL` notice so a partial pass is never silent" — true for the immediate tool result, not for later reads.

**Works:** the immediate response is explicit and sorted. **Broken for an agent:** a later `get_zone_alerts`/briefing has no record of the skip; an agent that misses the tool result cannot recover which zones were skipped. **Fix:** post the notice into `state.notices` (with day/year/phase) alongside the tool data, or record per-zone skip codes on the work order so a durable read can show them.
