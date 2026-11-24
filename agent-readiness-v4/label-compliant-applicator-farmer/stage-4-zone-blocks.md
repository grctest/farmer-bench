# Stage 4 — Zone blocks (v4)

**Works now.** `BLOCKING_LABEL_REASONS = {PHI, REI, PLANT_BACK, BUFFER}` (`src/farmbench/tools/work-order-label-checks.ts:226-227`), and `checkZoneSprayBlocks` derives legal context from field state (distance-to-water fallback, annual applied rate, plant-back-known guard) at `:315-379`. A `realism_v1` zoned spray still refuses on those cuts with `LABEL_VIOLATION` (`src/farmbench/tools/registry-work-orders.ts:1074-1099`).

**Fixed since v3 (F-01/F-05 partial).** The same four cuts now also refuse a `standard` whole-field spray through `checkStandardSprayBlocks` (`registry-work-orders.ts:1100-1121`, `work-order-label-checks.ts:382-397`).

**Still-open.** F-05 residual: the blocking set is still four reasons and zone blocks remain `realism_v1`-only. F-09: `lookupAcres` still prefers `field.zones` over `field.managementZones` (`src/farmbench/tools/registry-work-order-zones.ts:71-74`), so a 13.333-acre management-zone spray can book the whole 40-acre field. Source-verified, runtime not re-probed.

**Fix.** Expand the blocking set if intended; namespace zone ids; see `findings-and-fixes.md#F-05/#F-09`.
