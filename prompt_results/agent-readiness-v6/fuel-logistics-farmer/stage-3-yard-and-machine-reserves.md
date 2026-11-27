# Stage 3: Yard and machine reserves — fuel-logistics farmer

Evidence: **source-verified** from current `src/` reads on 2026-11-27; prior audits are historical leads only. No operator-authorized fixed-seed dispatcher probe, `bun test`, check chain or model provider was run — runtime behavior is **not re-probed**. Design horizon: 365 days / four phases; no seed, ruleset or opening scenario is claimed as run evidence.

## Verdict
Technical support: **Partially functional** — machine 5 L reserve is enforced; no yard reserve floor exists.

## Evidence matrix
| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Yard capacity 2,000 L incl. incoming | `YARD_TANK_CAPACITY_L=2000` `machinery.ts:1115`; checks `machinery-logistics.ts:668-681,990-1009` with `pendingFuelLitres` | source-verified | pass |
| Machine capacity + 5 L reserve | `FUEL_TANK_RESERVE_L=5` `machinery.ts:1121`; `refuelTank:495`; `lowFuelReserveObservation:1198-1209` | source-verified | pass |
| `TANK_FULL`/`TANK_CAPACITY` codes | `core/errors.ts:35,81`, `tool-codes.ts:421`; handler `TANK_CAPACITY` `:674` | source-verified | pass |
| Enforceable yard reserve floor | none found: only capacity checks in `orderYardFuel`/refuel; no minimum-stock gate | source-verified | **gap (F4)** |

## Complete trace
- **Engine**: `fuelBurnAgainstReserve` `machinery.ts:1221` halts burn below usable reserve; `machinery-system.ts:359` applies.
- **Observation**: `lowFuelReserveObservation` in `observe-views.ts:2515`.
