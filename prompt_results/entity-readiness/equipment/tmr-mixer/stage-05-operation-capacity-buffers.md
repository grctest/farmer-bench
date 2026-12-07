# Stage 5 - Operation, capacity, buffers and refuel

## Stage question

Does the wagon's 5 L/h draw consume diesel at 120 c/L plus 15 c/L delivery with bulk discounts and a 5 L reserve; are batch capacity and per-component feed buffers enforced; and are attach/switch and travel charged only where the asset moves?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Partial | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | Not verified | no runtime probe |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|-------|--------------------------|----------------|---------|
| 5 L/h catalog rate | `equipment.json` (`fuel_l_per_hour: 5`); `inputs.ts:1010-1015` | source-verified | Confirmed |
| Diesel quote and delivery | `src/farmbench/engine/fuel-pricing.ts:21-23` | source-verified | Confirmed |
| Bulk discounts | `fuel-pricing.ts:14-18` | source-verified | Confirmed |
| 5 L reserve blocks an empty tank | `src/farmbench/engine/machinery.ts:1298`, `#fuelBurnAgainstReserve`; `inputs.ts:1025-1040` (`FUEL_RESERVE_LOW`) | source-verified | Confirmed |
| No catalog tank; 100 L default | `inputs.ts:127` (`TMR_DEFAULT_TANK_CAPACITY_L = 100`); catalog `fuel_capacity_l: null` | source-verified | **TMR-M1** |
| No batch capacity limit | no max-kg check in `mix_tmr` | source-verified | **TMR-M2** |
| Feed buffers read from lots, not `storageCapacityAvailable` | `inputs.ts:700-730` | source-verified | **TMR-M3** |
| No travel/attach time | synchronous yard mix | source-verified | Confirmed |

## Full trace

1. **Public tools** - `mix_tmr`, `refuel`.
2. **Schema** - components, `machineId`.
3. **Handler** - `mix_tmr`.
4. **Engine mutation** - `machineFuelBurnL`, `fuelBurnAgainstReserve`, `applyMachineWear`.
5. **Scheduler/Night** - none (synchronous).
6. **Observation** - fuel reserve notice.
7. **Ledger/NAV** - `fuelConsumptionPosting` plus wear cash.
8. **Invariants** - tank between reserve and capacity.

## Source-verified specifics and gaps

- **TMR-M1**: the wagon has no catalog tank; a hardcoded 100 L default is used. This is the prompt's remaining "tmr-tank" caveat.
- **TMR-M2**: there is no batch size cap, so one mix can be arbitrarily large (limited only by feed lots).
- **TMR-M3**: component availability is checked against the lot quantity directly; the storage-capacity helper is not used. The prompt's stage-5 wording overstates the implementation.
- The wagon is a fixed yard asset, so travel and attach time correctly do not apply.
