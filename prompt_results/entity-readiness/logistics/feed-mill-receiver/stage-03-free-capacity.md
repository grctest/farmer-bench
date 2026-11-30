# Stage 03 — Free capacity

**Stage verdict:** Fully functional (**source-verified**).

| Claim | Source | Evidence |
| --- | --- | --- |
| `remainingReceivingBu = max(0, capacity − booked(canonical, day, year))` | `logistics.ts:146-161` | source-verified |
| Readout per receiver | `receivingDestinationCapacities:169-184` | source-verified |
| Disclosed in `get_elevator_matrix` | `logistics.ts:859` | source-verified |
| Handler enforces the same numbers | booking gate `:642-659` | source-verified |

**Trace:** state.scheduled deliveries + catalog band → `remainingReceivingBu` → matrix readout → agent decision → booking gate. The reported free space and the enforced free space derive from the same helper and canonical day/year.

**Findings:** none.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `tools/registry/logistics.ts#remainingReceivingBu / #receivingDestinationCapacities`. No dispatcher probe, live provider, `bun test` or full suite was run.
