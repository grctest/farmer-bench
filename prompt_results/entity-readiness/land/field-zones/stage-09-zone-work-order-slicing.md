# Stage 9 - Zone work-order slicing

**Stage question:** Does a `zoneId`/`zones[]` request bind a plant/spray/harvest/irrigate order to specific zones, does the label gate refuse a blocked zone while advisory cuts stay priced, and can a zonal order silently become a whole-field order?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Not verifiable | - |

## Evidence matrix

| Claim | Exact file/symbol | Evidence class | Verdict |
|-------|-------------------|----------------|---------|
| `zoneId`, `zones[]` or legacy `acres` are accepted; unknown zones and over-capacity are refused | `src/farmbench/tools/registry-work-order-zones.ts#resolveZoneRequest` (79-190), `#ZoneRequest` | source-verified | confirmed |
| Zone ids resolve from `field.zones` first, then legacy `managementZones` | `#resolveZoneRequest` (85-100) | source-verified | confirmed |
| Multi-zone plans are planned and bound to the order | `#planMultiZoneOperation` (`src/farmbench/engine/physics.ts`); `registry-work-orders.ts` (1120-1121) | source-verified | confirmed |
| Order completion commits zone-by-zone at coverage boundaries, idempotently | `src/farmbench/engine/scheduler/index.ts` (1128-1170); `scheduler/work-orders.ts#newlyCompletedZones` (1355), `#commitZone` (1372); `scheduler/zone-commit.ts#applyZoneCompletion` (66) | source-verified | confirmed |
| D/E zone commits apply exactly one zone's agronomy, idempotent via commit bits | `crop-zone-commit.ts#applyZoneDECommit` (747-758) | source-verified | confirmed |
| Zone spray label gate blocks only legal-mirror reasons (PHI, REI, PLANT_BACK, BUFFER, CROP_UNLABELED) per zone | `src/farmbench/tools/work-order-label-checks.ts#BLOCKING_LABEL_REASONS` (276-283), `#checkZoneSprayBlocks` (363-470) | source-verified | confirmed |
| Strict policy adds stage, pollinator, rate, certification, wind, drift, rainfast, inversion blocks | `#STRICT_BLOCKING_LABEL_REASONS` (291-303) | source-verified | confirmed |
| Non-legal cuts stay on the priced BOOK path | `registry-work-orders.ts` (2030-2090) | source-verified | confirmed |
| `field.zoneSpray` is read but never written | `src/farmbench/engine/state/field-state.ts` (174); `work-order-label-checks.ts` (433) | source-verified | **FZ-04** |
| A whole-field verb on a heterogeneous field fans out per zone with a notice, never a silent whole-field order | `src/farmbench/engine/zone-fanout.ts` (159-166); `registry-work-orders.ts` (2143-2165, 1723-1790) | source-verified | confirmed |

## Trace

`create` order with `zones:[{id:'Z-01',acres},...]` → `resolveZoneRequest` → capacity plan → order `zones[]` + `cellM` → activation → scheduler advances coverage → `newlyCompletedZones` → `commitZone` bit → `applyZoneCompletion` → `applyZoneDECommit` for that zone only. Spray creation additionally runs `checkZoneSprayBlocks` on the target ids before booking.

## Gaps

- **FZ-04:** per-zone spray state read by the gate is never persisted, so annual-rate and block reads default to empty.
