# 96 Stage 1 — Orientation

| Gate | Evidence |
|---|---|
| Exposed | `get_management_zones` (`advanced-systems.ts:2228-2236`, phase `*`, domain `management_zones`), `get_zone_detail` (`observability.ts:1155`), `get_zone_alerts` (`observability.ts:1417`), `get_field_status` (`observability.ts:458`). No `available`/`prerequisite` gate on the zone tools in `advanced-systems.ts` (grep-verified) — contrary to prompt ZO-04 gating claim; see ZO-D. |
| Reachable | Zone ids discoverable before planting via `get_zone_detail` (cited as discovery tool in `field-work.ts:223-260` zone-scope args). Unknown field → `UNKNOWN_FIELD` (`advanced-systems.ts:2255-2260`); pagination cursor/limit validated (`:2261-2293`). |
| Effective | Per-zone acres/share/yieldPotential/prescriptions from `describeManagementZoneSeam` (`:2294-2309`). |
| Observable (defect ZO-A) | `buildZoneAlerts` flower line exists (`zone-observability.ts:622-642`) but its lot→zone attribution cannot fire for committed zone cut lots (see stage 6/8). |

**Stage verdict: Partial** — enumeration works in source; flower-cut alerting does not survive commit.
