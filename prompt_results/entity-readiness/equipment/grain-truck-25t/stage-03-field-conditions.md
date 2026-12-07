# Stage 3 - Best and worst field conditions

## Stage question

Under mud, frozen ground or a forced untrafficable approach, does `applyMachineWear` apply the multipliers, does `machineGrounded` stop impossible travel, and is fuel debited from distance at 0.35 L/km against the 300 L tank?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|---|---|---|---|
| Exposed | Pass | source-verified | Weather from the field/route seam. |
| Reachable | Pass | source-verified | Trafficability disclosed. |
| Executed | Pass | source-verified | Night pass computes wear/fuel/breakdown. |
| Effective | Pass | source-verified | Condition and tank change. |
| Observable & recoverable | Pass | source-verified | `FROZEN_GROUND`, `MACHINE_GROUNDED`, `FUEL_RESERVE_LOW`. |
| Settled & durable | Pass | source-verified | Persisted. |
| Repeatable & economical | Pass (technical) | source-verified | Deterministic. |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|---|---|---|---|
| Wear formula | `src/farmbench/engine/machinery.ts:276-306` | source-verified | Confirmed |
| Mud/frozen/forced | `machinery.ts:173-216` | source-verified | Confirmed |
| Cold multiplier 4 | `machinery.ts:181`; `machinery-system.ts:449-451` | source-verified | Confirmed (prompt says 2) |
| Grounding | `machinery.ts:636,705` | source-verified | Wired |
| Distance fuel 0.35 L/km | `equipment.json:261`; `machinery-system.ts:800-835` (`roadHaulBurnL`) | source-verified | Wired |
| 300 L tank | `equipment.json:274` | committed-artifact | Confirmed |

## Full trace

- Public tool: `haul_load`/`transport`.
- Engine mutation: `roadHaulBurnL` = `distanceKm * 0.35 * loads * (1 + terrain)`; Night wear.
- Scheduler/Night: dry/grounded pause.
- Observation: notices.
- Ledger/NAV: fuel posting; wear moves resale.

## Source-verified specifics

- `roadHaulBurnL` uses the progressed distance (`chargedRoadKm`) times the load count, and terrain uplift.

## Gaps

- **T25-F01 (Medium)**: the progressed distance is one-way field-to-destination per load; the return leg is not charged (the prompt records dist-fuel as open).
- **T25-F04 (Low)**: cold multiplier 4, not 2.
