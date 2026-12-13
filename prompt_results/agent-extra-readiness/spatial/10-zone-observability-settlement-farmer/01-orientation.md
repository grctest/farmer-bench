# Stage 1 — Orientation

Question: under realism, does the agent see the field's zones and their crop state before it acts?

## What the source shows

- Opening fields carry zones + `gridRef` via `attachRealismZonesToField` (`src/farmbench/engine/scenario.ts:414-440`), and `lat.md/spatial-realism.md#Field zones` documents the 1..6-zone layout.
- The observation's field block includes zones only when present: `id`, `acres`, `standStage`, `gddAccrued`, `gddTarget` and `status` (`src/farmbench/engine/observe.ts:3718-3737`).
- It does **not** expose per-zone `cropId`, stand status beyond `status`, harvest readiness, PHI, or planned/planted acreage. Those require the `get_zone_detail` tool (referenced as the enabling tool by zone-scope errors, e.g. `src/farmbench/tools/registry-work-order-harvest.ts` `ZONE_NOT_FOUND` branch).
- The opening layout is realistic two-strip zones (`buildOpeningStripZonesForField`, `scenario.ts:321-340`), so the agent starts on a heterogeneous field and must reason per zone.

## Verdict

**Partial.** Zones are visible with coarse crop state, which is enough to know a field is heterogeneous, but not enough to plan an exactly-once harvest from observation alone. An agent must call `get_zone_detail` per field; no observation-level readiness or PHI is published.
