# Stage 01 — Identity, catalog and acquisition

## Stage question

Is `row_crop_tractor_300` a valid T3 / 300 hp tractor with `transport_machine`, absent from the starting fleet, and are 16,000,000¢ new / 8,400,000¢ used / 360,000¢ lease plus the 21-day lead enforced, unavoidable, and minted at condition 58 / 2000 h for used?

## Gate verdicts

| Gate | Verdict | Evidence class | Note |
|------|---------|----------------|------|
| Exposed | Pass | source-verified | Catalog, status, buy, lease |
| Reachable | Conditional | source-verified | T3 needs `equipment_training`; 21-day lead must clear the horizon |
| Executed | Pass | source-verified | Availability stamped; used state stamped |
| Effective | Pass | source-verified | `machineDelivered` blocks binding for 21 days |
| Observable & recoverable | Pass | source-verified | `delivered`, `availableDay`, lead; `cancel_machine_order` |
| Settled & durable | Pass | source-verified | One cash/equipment post |
| Repeatable & economical | Partial | source-verified | Viability not established |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|-------|--------------------------|----------------|---------|
| Catalog identity | `src/farmbench/catalog/data/equipment.json:59-83` | source-verified | T3, 300 hp, `["transport_machine"]` |
| Prices / lead / tank / burn | `equipment.json:74-82` | source-verified | 16,000,000 / 8,400,000 / 360,000; lead 21; 500 L; 26 L/h |
| Absent from starting fleet | `equipment.json:1003-1020` | source-verified | Only utility 75 and row-crop 150 tractors are listed |
| T3 certification gate | `src/farmbench/engine/equipment-acquisition.ts#machineTierAllowedFor` (`:38-50`) | source-verified | Requires `equipment_training`/`operatorQualifiedTiers` |
| Buy refusal | `src/farmbench/tools/registry/machinery.ts:842-854` | source-verified | `TIER_NOT_QUALIFIED` |
| Lead time | `src/farmbench/engine/machinery.ts#equipmentLeadTimeDays` (`:652-669`) | source-verified | Catalog 21 |
| Lead cannot be bypassed | `src/farmbench/engine/scheduler/machine-capability.ts:234-245` | source-verified | `MACHINE_NOT_DELIVERED` |
| Horizon guard | `src/farmbench/tools/registry/machinery.ts:959-974` | source-verified | Day + 21 > 365 → `LEAD_TIME_EXCEEDS_HORIZON` |
| Used mint | `src/farmbench/engine/machinery.ts:639, 1154-1156` | source-verified | 58 / 2000 h |
| Status only after acquisition | `src/farmbench/tools/registry/machinery.ts:685-811` | source-verified | Reads `state.machinery.machines` |
| Single cash post | `machinery.ts:1235-1255`; `equipment-acquisition.ts#buyMachine` (`:53-80`) | source-verified | `cashAlreadyPosted` |
| Lease recurrence | `machinery.ts:1653-1918`; `src/farmbench/engine/finance/obligations-night.ts:425-493` | source-verified | 12 payments |

## Full trace

- Tools: `buy_machine`, `lease_machine`, `get_machinery_status`.
- Handler: tier gate → price → lead → horizon/lifting/late-window → owner hours → financing/cash → stamp `availableYearIndex/Day`.
- Engine: ledger post and machine append.
- Scheduler: delivery gate; Night delivery notices (`machinery-system.ts:687-691`).
- Observation: status.
- Ledger / NAV: equipment/cash once; scoring resale.
- Invariants: value fields.

## Source-verified specifics and gaps

- **RC300-04:** T3 certification is required and no shipped worker holds it; the 21-day lead also means an order after day 344 is refused. Both are disclosed, not hidden.
- The used unit is minted at the catalog used price, condition 58, 2000 h.
- No runtime probe.
