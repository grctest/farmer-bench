# Stage 2 — Work enabled and compatibility — Utility tractor (75 hp)

Gate classification: **Fully functional** (F-EQ-03 documented here).

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: `transport_machine` capability in catalog | `catalog/data/equipment.json` |
| source-verified: power/mount/capability check | `engine/machinery.ts#checkMachineConfigure:701` |
| source-verified: switch travel resolves catalog speed | `engine/machinery.ts#travelSpeedKphFor:663`; `tools/registry/machinery-configure.ts:241`; `tools/registry-work-order-activation.ts:1455` |
| source-verified: field plan resolves implement/header catalog speed, 6 kph fallback | `tools/registry-work-orders.ts:734-747,277` |
| source-verified: bound implement drives persisted work orders | `engine/scheduler/`, `engine/crop-completion.ts` |

## Full implementation trace

**Public tool/action.** `configure_machine`, operation work-order tools, `get_machinery_status`.

**Registration/availability.** Configure is phase-gated; an over-tier attachment returns `IMPLEMENT_INCOMPATIBLE` with reason. T1 power ceiling is read from the catalog row, not a caller label.

**Handler → engine mutation.** `checkMachineConfigure` compares power unit `power_hp` (75) against implement `required_power_hp` and capabilities, costing 0.5 h per attach switch and 1 h per header switch, with switch km computed from `travelSpeedKphFor` (30 kph for this tractor). `configure_machine` records the chosen implement in machine state. A compatible implement binds to a work order that drives persisted crop/haul outcomes.

**Scheduler/Night.** Scheduler binds only qualified machines; grounded or incompatible machines do not progress.

**Persisted state/invariants.** Attachment/header IDs and switch hours persist.

**Observation/alert.** Status publishes configuration; rejection codes name the failed check. F-EQ-03: field-work speed is implement-derived (with a 6 kph fallback), while the tractor's 30 kph reaches switch travel only.

**Ledger/NAV/settlement.** Switch hours are consumed by the work order, not a free notice.

## Conclusion

Compatibility and binding are enforced and consequential. Fully functional. Evidence class: **source-verified**; no dispatcher probe.
