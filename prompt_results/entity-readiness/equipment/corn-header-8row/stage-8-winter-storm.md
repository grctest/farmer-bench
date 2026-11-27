# Stage 8 — Winter, cold and storm exposure

This stage asks whether a stored header takes real damage from storm/flood/freeze, whether cover/protection is a reachable recovery path, and whether the damage is observable and durable. Evidence is `source-verified`; runtime **not re-probed**.

## Seven gates

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `lay_up_machine`, `protect_flood_assets`, `repair_machine`, `get_machinery_status` are registered. |
| Reachable | Pass | `lay_up_machine` sets `layUpRequested`; standard Night lays up opted-in machines only. |
| Executed | Partial | Flood exposure damages all unprotected machines; storm damage targets structures only; cold exposure requires a fuel tank. |
| Effective | Partial | Header can lose condition from flood only; uncovered winter/storm loss is absent. |
| Observable + recoverable | Pass | `MACHINE_LAID_UP`, `FLOOD_ASSET_DAMAGE`, `MACHINE_COLD_EXPOSURE` notices; protect/repair paths live. |
| Settled + durable | Pass | Condition/resale write-downs persist; flood write-down priced in NAV. |
| Repeatable + economical | Not verifiable | No fixed-seed probe; no measured winter-damage cost for this header. |

## Evidence matrix

| Claim | Public tool / exact schema | Registration / availability | Handler | Engine mutation | Scheduler / Night caller | Persisted state + invariants | Observation / alert | Ledger / NAV | Source symbols (file:line) | Class |
|---|---|---|---|---|---|---|---|---|---|---|
| Lay-up | `lay_up_machine` | `machinery-logistics.ts`, `M/A/E` | sets `layUpRequested` | `laidUp`, `layUpYearIndex`, 8500¢ prep post | Night `applyMachineLayUp` | `laidUp`, cost | `MACHINE_LAID_UP` | `repairs`/`cash` | `machinery-system.ts#applyMachineLayUp:990-1057`, `MACHINE_LAY_UP_NOTICE:971` | source-verified |
| Storm damage | n/a (event-driven) | — | `applyStructureWeatherDamage` iterates `state.structures` | **no machine/header damage** | `engine/events.ts:608-615` | structure condition only | `STRUCTURE_STORM_DAMAGE` | structure write-down | `infrastructure-assets.ts:343-429` | source-verified |
| Flood + protection | `protect_flood_assets` | `registry/infrastructure.ts:556` | `protectAssetsFromFlood` marks machines `floodSafe` | `applyFloodAssetExposure` debits all unprotected machines | `events.ts:617-634` | `floodSafe`, condition/resale | `FLOOD_ASSET_DAMAGE` naming `protect_flood_assets` | NAV write-down | `infrastructure-assets.ts:432-460,466-537` | source-verified |
| Cold exposure | none | — | `applyMachineColdExposure` returns early when `fuelTankL===undefined` | **header has no tank → no loss** | Night `machinery-system.ts:308` | `coldExposureCount` | `MACHINE_COLD_EXPOSURE` for tanked machines only | resale haircut for tanked machines | `machinery-system.ts:1064-1136`; `equipment.json:716` | source-verified |

## Full trace

1. **Public tool / schema.** `lay_up_machine`, `protect_flood_assets`, `get_machinery_status`; no tool exposes storm damage directly.
2. **Registration / availability.** Single registry entries; machinery/operations domains; standard ruleset requires explicit lay-up opt-in.
3. **Dispatcher.** Standard validation; Night mutations rejected for interactive tools (`dispatcher.ts:1014-1035`).
4. **Handler.** `applyMachineLayUp` posts prep once per machine/year and stamps `laidUp`; `protectAssetsFromFlood` stamps `floodSafe` on named machines/structures.
5. **Engine mutation.** `applyFloodAssetExposure` reduces condition/resale of all unprotected machines (including headers) when an active flood has an overdue open incident; `applyStructureWeatherDamage` does not touch machines; `applyMachineColdExposure` skips machines without `fuelTankL`.
6. **Scheduler / Night.** Machinery Night pass calls lay-up, odometer (`realism_v1` only) and cold exposure (`machinery-system.ts:305-309`); event system calls storm/flood helpers (`events.ts:608-634`).
7. **Persisted state + invariants.** `laidUp`, `floodSafe`, condition/resale persist; invariants bound non-negative money.
8. **Observation / alert.** Notices above are published in `buildObservation`; no header-specific storm/cold readout.
9. **Ledger / NAV.** Lay-up posts `repairs`/`cash`; flood write-down changes NAV machinery bucket.
10. **Evidence class.** Source-verified; no runtime probe.

## Finding links

F-08a (storm damage skips headers), F-08b (cold exposure skips headers). See `findings-and-fixes.md`.

**Stage verdict: Partially functional.**
