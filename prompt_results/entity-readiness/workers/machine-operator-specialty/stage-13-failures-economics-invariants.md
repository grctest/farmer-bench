# Stage 13 - Failure modes, economics, invariants and repeatability

Stage verdict: **Not verifiable** economically; **Fully functional** technically.

No fixed-seed 365-day season was run. Technical support and economic viability are reported separately.

## Named failures (source-verified)

| Failure | Outcome |
|---|---|
| Unqualified operator | `SPECIALTY_REQUIRED`/`INSUFFICIENT_SKILL` at binding (registry-work-order-activation.ts:456-490); paused at execution (scheduler/index.ts:932-957). |
| Grounded machine | `MACHINE_OUT_OF_SERVICE`, `repair_machine` (machine-capability.ts:205-220). |
| Out-of-fuel machine | `FUEL_EMPTY`, `refuel`; a dry burn stalls the order without going below 5 L (machine-capability.ts:293-320; machinery.ts:1555-1580). |
| Overdue service | `DUE_SERVICE`, `schedule_maintenance` (machine-capability.ts:237-248). |
| Mismatched header | `IMPLEMENT_INCOMPATIBLE` or a priced 18% loss when acknowledged (harvest.ts:454-470, 840-860). |
| Out-of-window combine | Loss and dockage persisted on the lot once (machinery-system.ts:1560-1620). |
| Capacity shortfall | Queued with `hire_contractor` (scheduler/index.ts:1354-1378). |

None mints crop work or erases cost: a refused order is not dispatched, so no fuel or engine hours are posted.

## Invariants and durability

| Seam | Invariant |
|---|---|
| Machine state | [[src/farmbench/engine/state/invariants.ts#assertStateInvariants]] bounds condition, fuel, hours and unique machine ids. |
| Worker | [[src/farmbench/engine/state/invariants-foundation.ts]] bounds worker fields and seams. |
| Ledger / NAV | [[src/farmbench/engine/ledger.ts#postLedgerEntry]] balances; machinery and wages enter NAV (scoring.ts). |
| Durability | Engine hours, condition, combine settings, header stamps and worker skill persist across tick, phase and year boundary (clock.ts:100-130). |

## Economics (not a run)

Fuel, service (`machineMaintenanceCostCents`), wages and contractor cost all post to the ledger; no reference/scripted profit was used, so role profitability is neither confirmed nor refuted.

## Repeatability

A second season reuses the same machine and worker seams. Source-verified, not run.
