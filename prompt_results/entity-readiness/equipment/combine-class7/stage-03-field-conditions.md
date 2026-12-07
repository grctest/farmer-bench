# Stage 3 - Best and worst field conditions (trafficability, mud, frost, wear, fuel)

## Stage question

Under mud (water fraction >= 0.85), frozen ground (< 2 C) or a forced untrafficable field, does `applyMachineWear` apply the published multipliers, does `machineGrounded` stop impossible work, and does `machineFuelBurnL` debit 32 L/h against the 500 L tank; and does rock ingestion cost 25,000 c plus two downtime days?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|---|---|---|---|
| Exposed | Pass | source-verified | Weather context is derived from the field seam, not a caller argument. |
| Reachable | Pass | source-verified | `get_field_status` discloses trafficability. |
| Executed | Pass | source-verified | Night pass computes `weatherWearMultiplier`, `terrainFuelUplift`, `fuelDraw` and the breakdown roll. |
| Effective | Pass | source-verified | Wear reduces condition/resale; fuel reduces the tank; dry tank pauses the order. |
| Observable & recoverable | Pass | source-verified | `FROZEN_GROUND`, `MACHINE_GROUNDED`, `FUEL_RESERVE_LOW` notices name the recovery. |
| Settled & durable | Pass | source-verified | Condition, `mudWorkHours`, `weatherWearDeltaPct` and tank persist. |
| Repeatable & economical | Pass (technical) | source-verified | Deterministic RNG stream by machine/phase/day. |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|---|---|---|---|
| `wearPoints = min(5, hours * wearFactor * 0.1 * weatherMultiplier)` | `src/farmbench/engine/machinery.ts:276-306` (`applyMachineWear`) | source-verified | Confirmed (also `(1 + overloadUplift)`) |
| Mud 2.5x, frozen 1.6x, forced 1.5x | `machinery.ts:173-189`, `:193-216` | source-verified | Confirmed |
| Cold-season wearFactor | `machinery-system.ts:449-451` uses `COLD_WEAR_MULTIPLIER = 4` (`machinery.ts:181`) vs 0.5 warm | source-verified | Confirmed (prompt says 2) |
| Grounding below 40 | `machinery.ts:636` (`GROUNDED_CONDITION`), `:705` (`machineGrounded`) | source-verified | Wired |
| 32 L/h burn | `equipment.json:206`; `machinery.ts:1458` (`machineFuelBurnL`) | committed-artifact | Wired |
| Tank reserve 5 L | `machinery.ts:1298` (`FUEL_TANK_RESERVE_L`), `:1399` (`fuelBurnAgainstReserve`) | source-verified | Wired |
| Rock 25,000 c + two days | `src/farmbench/engine/harvest.ts:501` (`ROCK_INGESTION_DAMAGE_CENTS`), `:517` (`rockIngestionOutcome`) | source-verified | Wired |

## Full trace

- Public tool: `harvest_field` / `till_field` etc.; weather comes from `weatherForRunDay` + field soil.
- Handler: work-order creation checks trafficability.
- Engine mutation: Night machinery pass (`machinery-system.ts:370-531`) computes `weather`, `freezing`, `fuelDraw`, `wearFactor`, breakdown probability (capped at 0.6, `:447`), then `applyMachineWear` and the tank write.
- Scheduler/Night: same pass pauses a dry or grounded order (`:534-605`).
- Observation: notices `FROZEN_GROUND`, `MACHINE_GROUNDED`, `FUEL_RESERVE_LOW`.
- Ledger/NAV: fuel is priced at the work-order posting; wear moves resale/NAV.
- Invariants: tank <= capacity, condition 0..100.

## Source-verified specifics

- Mud and frozen are mutually exclusive in the multiplier (`muddy ? 2.5 : frozen ? 1.6 : 1`), then forced-work multiplies by 1.5.
- A dry tank consumes everything above the 5 L reserve and then pauses the order without accruing wear that tick (`machinery-system.ts:423-430,514-519`).

## Gaps

- **C7-F03 (Low)**: the cold-season multiplier is 4 (exported `COLD_WEAR_MULTIPLIER`), not the prompt's 2; the warm factor is 0.5 as stated.
