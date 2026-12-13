# Stage 12: Failure modes and recovery

Verdict: **Functional**. Each guard is coded, non-destructive and leaves a disclosed next tool.

## Evidence matrix

| Guard | Code / source | Destructive? | Next enabling tool |
|---|---|---|---|
| Non-trafficable field | `FIELD_NOT_TRAFFICABLE` (`src/farmbench/tools/registry/field-work.ts:195-205`) | No order | Dry out / `trafficOverride` |
| Missing tractor | `NO_CAPABLE_EQUIPMENT`/`IMPLEMENT_INCOMPATIBLE` (`machine-capability.ts:1074-1096`) | No | `configure_machine` |
| Underpowered tractor | `IMPLEMENT_INCOMPATIBLE` (`machinery.ts:949-963`) | No | Bind a ≥75 hp tractor |
| Unqualified operator | operator gate; `OPERATOR_EXHAUSTED` on resume (`src/farmbench/engine/scheduler/carry-over.ts`) | No | Hire/train/assign |
| Out of fuel | `FUEL_EMPTY` (`machine-capability.ts:302-316`); dry-tank pause (`machinery-system.ts:596-608`) | No | `refuel` |
| Grounded condition | `MACHINE_OUT_OF_SERVICE` (`machine-capability.ts:186-197`); pause (`machinery-system.ts:346-355`) | Order paused | `repair_machine`/`schedule_maintenance` |
| Overdue service | `DUE_SERVICE` (`machine-capability.ts:207-219`) | No | `schedule_maintenance` |
| Mid-winter cold start | `COLD_START_REFUSED` (`machine-capability.ts:286-300`) | No | Winter diesel/thaw |
| Rejected sale | reserve not met (`machinery.ts:2091`); relist fee (`machinery-auction.ts:364`) | Machine retained | Relist/sell elsewhere |

## Recovery integrity

- No path mints cash or duplicates the asset: sale removes the machine once; buy refuses a duplicate; ledger entries are balanced and once-keyed.
- No partial rollback of a work order: progress and effects are committed per tick by the dispatcher.
- No stranded queued order: queued orders carry `enablingTool`/activation hints and `autoResumeDecision`.
- `assertStateInvariants` runs on every post-invoke state (`src/farmbench/runner/dispatcher.ts`).
