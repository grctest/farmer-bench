# Stage 8 — Winter, cold and storm exposure

**Verdict: Partially functional.** Storms and floods reach structure condition/resale through live event paths, aeration equilibrium uses seeded (including cold) weather, and `protect_flood_assets` is a reachable mitigation. Silo heating remains notice-only and its event proposal and loss helper are dormant.

## Gate assessment

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | `protect_flood_assets` (`tools/registry/infrastructure.ts:537-567`), `manage_storage aerate`, `get_bin_safety_status`, `get_structure_status`. |
| Reachable | Pass | `protect_flood_assets` accepts any owned `assetId` list; no cost/precondition gate. |
| Executed | Pass | `applyStructureWeatherDamage` called from `engine/events.ts:610`; `applyFloodAssetExposure` from `:631`; `advanceInfrastructureNight` at night close. |
| Effective | Partial | Condition/resale damage real; heating does not change bushels (GB-04). |
| Observable + recoverable | Pass | `STRUCTURE_STORM_DAMAGE`, `FLOOD_ASSET_DAMAGE`, `SILO_HEATING` notices; recovery tools `repair_structure`, `protect_flood_assets`, `manage_storage aerate`. |
| Settled + durable | Pass | Damage writes `condition`/`resaleValueCents`/`stormDamagePct`; NAV single write-down (`engine/scoring.ts:259-281`). |
| Repeatable + economical | Partial | No runtime proof; flood protection is free (no cost posting). |

## Evidence matrix

| Claim | Class | Source symbol (file:line) | Result |
|---|---|---|---|
| `siloHeatingRisk` evaluated at Night from persisted moisture/temp/duration | source-verified | `engine/market-system.ts:333-350` uses `lot.moisturePct`, provisional 25 °C, `lot.wetHoldingHours` | Confirmed for the notice; no temperature probe on lots |
| `applyStructureWeatherDamage` reduces condition and raises `stormDamagePct` | source-verified | `engine/infrastructure-assets.ts#applyStructureWeatherDamage` :343-429; `engine/events.ts:610` | Confirmed |
| `protectAssetsFromFlood` reachable mitigation, not dormant | source-verified | `engine/infrastructure-assets.ts#protectAssetsFromFlood` :432-460; `tools/registry/infrastructure.ts#protect_flood_assets` :537-567 | Confirmed |
| Cold snap changes aeration equilibrium | source-verified | `engine/drying.ts#aerationEquilibriumMoisturePct` :515-530 (`+ (20 - airTemperatureC)*0.02`); `storageAirForDay` :110-140 | Confirmed |
| Heating/flood event observable with specific code | source-verified | `market-system.ts:347` `SILO_HEATING`; `infrastructure-assets.ts:530` `FLOOD_ASSET_DAMAGE`; `:421` `STRUCTURE_STORM_DAMAGE` | Confirmed |
| Recovery path before condemnation | source-verified | `market-system.ts:348` message names Night shrink; `infrastructure.ts:422`, `:531` name repair/protect | Partial: aerate recovery blocked by GB-03; heating loss absent (GB-04) |
| Heating event/loss has live caller | source-verified | `engine/storage-logistics.ts#SILO_HEATING_EVENT_PROPOSAL` :504-524, `#siloHeatingLossBu` :527-534 | **No callers** (GB-04) |

## Full trace

- **Public tool/action + exact schema.** `protect_flood_assets` (`assetId` comma-separated list; generated schema keys `action`, `assetId`, `fieldId`, `field_id`), `manage_storage action=aerate` (`lotId`, `airflowHours`), `get_bin_safety_status` (`lotId` optional), `get_structure_status` (no args). `runNightAutomations`/events are non-tool system paths.
- **Registration/availability predicate.** `infrastructureToolEntries` registered once (`tools/registry.ts:160`); `storageToolEntries` once (`:156`); `providerVisibleTools` (`:520`), `exportToolSchemas` (`:586`), `availableToolsForState` (`:498`).
- **Handler.** `protect_flood_assets` (`tools/registry/infrastructure.ts:546-566`) → `protectAssetsFromFlood`; `get_bin_safety_status` (`:258-303`) → `binSafetyStatus` (`engine/bin-entry.ts:124-170`).
- **Engine mutation.** `applyStructureWeatherDamage` (`engine/infrastructure-assets.ts:343-429`) maps over `state.structures`, sets `condition`, `resaleValueCents` from `fullResaleValueCents` basis, `stormDamagePct`, `cause`, `floodProtected: false`; `applyFloodAssetExposure` (`:466-537`) damages unprotected machines/structures; `protectAssetsFromFlood` (`:432-460`) stamps `floodProtected`/`floodSafe`; `aerateGrainLot` (`engine/drying.ts:892-1009`) rewrites moisture and posts fan cost.
- **Scheduler/Night caller.** `engine/events.ts:610` and `:631` apply damage during the `events` tick system (slot 2, `engine/tick.ts:28`); `advanceInfrastructureNight` runs at night close via scheduler (`engine/scheduler/index.ts:1329-1336`); Night heating notice in `engine/market-system.ts:333-350` (slot 10).
- **Persisted state + invariants.** `StructureState.stormDamagePct`, `floodProtected`, `cause`, `lastStormDamageDay` (`engine/storage-logistics.ts:21-27`); infrastructure `failed`/`conditionPct` (`infrastructure-assets.ts:59-72`). `assertInfrastructureState` (`:540-638`); `assertStateInvariants` (`engine/state/invariants.ts:89`).
- **Observation/alert.** Notices with codes `STRUCTURE_STORM_DAMAGE` (`infrastructure-assets.ts:421`), `FLOOD_ASSET_DAMAGE` (`:530`), `SILO_HEATING` (`market-system.ts:347`), `WET_HOLDING_LIMIT` (`market-system.ts:247`); `get_structure_status` surfaces damage and enabling tool.
- **Ledger/NAV settlement.** Damage is a condition/resale write-down priced once by `structureWriteDownCents` (`engine/scoring.ts:268-281`); no separate cash posting for storm/flood damage. Aeration posts `utilities`/`cash` (`engine/drying.ts:945-953`).

## Findings

- **GB-04 (High)** — heating has no bushel/grade consequence; `siloHeatingLossBu` and `SILO_HEATING_EVENT_PROPOSAL` are unwired.
- **GB-03 (High)** — the advertised "aerate now" recovery cannot stop the wet clock, so the risk keeps recurring after mitigation.
- **GB-11 (Low)** — storage observation does not surface flood/storm status or heating risk in the storage slice (structure status tool does).
