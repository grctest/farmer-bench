# Stage 01 — Identity, catalog and acquisition

## Stage question

Is `sprayer_self_propelled` a valid T3 sprayer with both `spray` and `transport_machine`, and are 14,000,000¢ new / 7,350,000¢ used / 315,000¢ lease plus the 35-day lead enforced, unavoidable, and minted at condition 58 / 2000 h for used?

## Gate verdicts

| Gate | Verdict | Evidence class | Note |
|------|---------|----------------|------|
| Exposed | Pass | source-verified | Catalog, status, buy, lease |
| Reachable | Conditional | source-verified | T3 certification; 35-day lead must clear the horizon |
| Executed | Pass | source-verified | Availability and used state stamped |
| Effective | Pass | source-verified | `machineDelivered` blocks binding |
| Observable & recoverable | Pass | source-verified | `delivered`, `availableDay`; cancel |
| Settled & durable | Pass | source-verified | One cash/equipment post |
| Repeatable & economical | Partial | source-verified | Viability not established |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|-------|--------------------------|----------------|---------|
| Catalog identity | `src/farmbench/catalog/data/equipment.json:169-189` | source-verified | T3 sprayer, `["spray","transport_machine"]` |
| Prices / lead / tank / burn | `equipment.json:183-189, 176` | source-verified | 14,000,000 / 7,350,000 / 315,000; lead 35; 400 L; 12 L/h |
| Not in starting fleet | `equipment.json:1003-1020` | source-verified | No sprayer listed |
| T3 certification | `src/farmbench/engine/equipment-acquisition.ts#machineTierAllowedFor` (`:38-50`) | source-verified | Requires `equipment_training` |
| Buy refusal | `src/farmbench/tools/registry/machinery.ts:842-854` | source-verified | `TIER_NOT_QUALIFIED` |
| Lead time | `src/farmbench/engine/machinery.ts#equipmentLeadTimeDays` (`:652-669`) | source-verified | Catalog 35 |
| Lead cannot be bypassed | `src/farmbench/engine/scheduler/machine-capability.ts:234-245` | source-verified | `MACHINE_NOT_DELIVERED` |
| Horizon guard | `src/farmbench/tools/registry/machinery.ts:959-974` | source-verified | Day + 35 > 365 refused |
| Used mint | `src/farmbench/engine/machinery.ts:639, 1154-1156` | source-verified | 58 / 2000 h |
| Single cash post | `machinery.ts:1235-1255`; `equipment-acquisition.ts#buyMachine` (`:53-80`) | source-verified | `cashAlreadyPosted` |
| Lease recurrence | `machinery.ts:1653-1918`; `src/farmbench/engine/finance/obligations-night.ts:425-493` | source-verified | 12 payments |

## Full trace

- Tools: `buy_machine`, `lease_machine`, `get_machinery_status`.
- Handler: tier → price → lead → horizon/lifting/late-window → hours → financing/cash → stamp availability.
- Engine: ledger post; machine append.
- Scheduler: delivery gate; Night delivery notices.
- Observation: status.
- Ledger / NAV: once; scoring resale.
- Invariants: value fields.

## Source-verified specifics and gaps

- **SPS-04:** the usable order window is days 1-330 for a 35-day lead, and T3 certification is required; both are disclosed.
- A used sprayer is minted at the catalog used price, condition 58, 2000 h.
- No runtime probe.
