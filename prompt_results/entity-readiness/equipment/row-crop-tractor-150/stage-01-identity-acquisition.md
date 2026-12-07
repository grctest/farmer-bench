# Stage 01 — Identity, catalog and acquisition

## Stage question

Is `row_crop_tractor_150` loaded once as a valid T2 / 150 hp tractor with `transport_machine`, are 7,000,000¢ new / 3,675,000¢ used / 157,500¢ lease and the 7-day lead enforced, does the lead delay availability, and is a used unit minted at condition 58 / 2000 hours?

## Gate verdicts

| Gate | Verdict | Evidence class | Note |
|------|---------|----------------|------|
| Exposed | Pass | source-verified | Catalog row, status, buy and lease tools |
| Reachable | Conditional | source-verified | T2 acquisition requires `equipment_training` or `operatorQualifiedTiers`; the starting unit is already owned |
| Executed | Pass | source-verified | Handler stamps availability and used state |
| Effective | Pass | source-verified | 7-day lead gates binding through `machineDelivered` |
| Observable & recoverable | Pass | source-verified | Status reports `delivered`, `availableDay`, lead; `cancel_machine_order` |
| Settled & durable | Pass | source-verified | One cash/equipment post; persisted machine |
| Repeatable & economical | Partial | source-verified | Duplicate allowed because it is in the starting fleet; viability not established |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|-------|--------------------------|----------------|---------|
| Catalog identity | `src/farmbench/catalog/data/equipment.json:32-56` | source-verified | T2, 150 hp, `["transport_machine"]` |
| Prices / lead / tank / burn | `equipment.json:47-55` | source-verified | 7,000,000 / 3,675,000 / 157,500; lead 7; 250 L; 14 L/h |
| Starting fleet unit | `equipment.json:1009-1014` | source-verified | condition 55, 5,800 h, resale 3,800,000 |
| T2 certification gate | `src/farmbench/engine/equipment-acquisition.ts#machineTierAllowedFor` (`:38-50`) | source-verified | Needs `equipment_training` on an employed worker or `operatorQualifiedTiers` |
| Buy refusal | `src/farmbench/tools/registry/machinery.ts:842-854` | source-verified | `TIER_NOT_QUALIFIED`, `enablingTool: manage_workforce` |
| Lead time | `src/farmbench/engine/machinery.ts#equipmentLeadTimeDays` (`:652-669`) | source-verified | Catalog 7 |
| Lead cannot be bypassed | `src/farmbench/engine/scheduler/machine-capability.ts:234-245` | source-verified | `MACHINE_NOT_DELIVERED` before delivery |
| Horizon guard | `machinery.ts:959-974` | source-verified | Order day + 7 > 365 → `LEAD_TIME_EXCEEDS_HORIZON` |
| Used mint | `machinery.ts#USED_MACHINE_CONDITION` (`:639`); `machinery.ts:1154-1156` | source-verified | condition 58, 2000 h |
| One cash post | `machinery.ts:1235-1255`; `equipment-acquisition.ts#buyMachine` (`:53-80`) | source-verified | `cashAlreadyPosted` |
| Lease recurrence | `machinery.ts:1653-1918`; `src/farmbench/engine/finance/obligations-night.ts:425-493` | source-verified | Month 1 + 11 scheduled payments |

## Full trace

- Public tools: `buy_machine` (`machinery.ts:820`), `lease_machine` (`:1653`), `get_machinery_status` (`:632`).
- Registration: machinery domain, `phase: 'M/A/E'`.
- Handler: tier gate → option parse → price → lead/late-window/lifting → idempotency → horizon → owner hours → financing/cash → stamp `availableYearIndex/Day`.
- Engine: `applyEffects` post; `buyMachine` appends.
- Scheduler / Night: `machineDelivered` gates activation; delivery notices at Night (`machinery-system.ts:687-691`).
- Observation: status shows `delivered`, `availableDay`, `leadTimeDays` implied by catalog.
- Ledger / NAV: equipment/cash once; scoring adds resale.
- Invariants: machinery value fields.

## Source-verified specifics and gaps

- **RC150-04:** no starting worker carries `equipment_training` in the shipped labour catalog, so buying or leasing a second 150 hp tractor is refused until the agent certifies a worker. The starting unit is usable regardless.
- The used unit is minted at the catalog used price with condition 58 and 2000 hours, not a caller value.
- The 7-day lead is real and cannot be bypassed; late orders are refused rather than silently arriving next year.
