# Stage 7 — Per-zone quality and unique lot IDs (flower field zones)

Verdict: **Fully functional** [source-verified].

- Each cut mints a `-cutN` lot id with a `cutNumber` (field, zone and cut ordinal), florist grade from persisted stem quality, and one history row per cut; a cull from one zone cannot be relabelled as another zone's grade a because the grade travels with the lot id.
- `appendZoneHistory` keeps grade, cut number and zone id together; no caller can forge the id or grade (caller grade args are ignored).
- Trace: `crop-zones.ts#harvestZone`, `#appendZoneHistory`.
