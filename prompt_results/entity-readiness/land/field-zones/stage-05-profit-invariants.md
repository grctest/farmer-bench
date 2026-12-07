# Stage 12: profit, invariants and repeatability

Entity: one field's zones. seed 42, `realism_v1`, cell 5 m, 365 days.
Runtime **not re-probed**.

## Evidence matrix

| Gate | Claim | Evidence | Class |
|---|---|---|---|
| Durable | Zone bounds/ids/acres validated on load | `src/farmbench/engine/field-zones.ts:72-171` | source-verified |
| Durable | Zone soils/histories persisted on `FieldState` | `src/farmbench/engine/state/field-state.ts:148-168` | source-verified |
| Durable | Zone NAV survives as part of holding NAV | `src/farmbench/engine/realism/zone-nav.ts:26-75` | source-verified |
| Guard | Invalid count/potential/acre rejected without mutation | `advanced-systems.ts:2218-2228` | source-verified |
| Guard | Blocked-zone spray refused | `registry-work-orders.ts:2041` | source-verified |
| Gap | Per-zone history collapsed at field roll-up | ZONE-F03 | source-verified |
| Dark | Unwired parity/history helpers | ZONE-F01/F02 | source-verified |

## Reconciliation

- The zoned harvest lot (`harvestZone` → `lot`) feeds the field's sale; per-zone
  growing value feeds NAV. A second season re-reads `zoneHistories` seeded from
  the prior season, so persistence is structurally supported.
- No fixed-seed run was executed, so the rolled-up sale versus per-zone input
  economics are **not** proven.

## Guard paths

- Invalid zone count → refusal (no state change).
- Out-of-range yield potential → refusal.
- Blocked zone spray (PHI/REI/plant-back/buffer) → refusal with reason.
- Duplicate zone id → `assertFieldZones` throws before commit.

## Verdict

- **Technical:** partially functional (core loop works; history roll-up and two
  unwired helpers are the gaps).
- **Economic:** not established.
