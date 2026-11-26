# Stage 8 — Winter, cold and storm exposure

Entity: `grain_dryer`. Persona parameters: seed 1 selected but not executed; `standard`; canonical opening; 365-day horizon. Runtime dispatcher probes **not authorized**; claims source-derived or committed-artifact intent.

## Verdict

- Overall stage verdict: **Partially functional**.
- Technical support: seeded temperature/humidity reach aeration equilibrium and the storage-risk readout; storm/flood helpers are live callers on machines and `state.structures`. Neither storm/flood path can reach a dryer (no dryer structure/asset), and `protect_flood_assets` cannot name the controller. There is no winter-specific dryer behavior beyond generic weather in the aeration read.
- Economic result: structure storm write-downs are NAV-priced; dryer exposure economics **not verifiable**.

## Evidence matrix

| Claim | Evidence class | Source / artifact | Result |
|---|---|---|---|
| Ambient temperature/humidity reach `aerationEquilibriumMoisturePct` and `estimateDrying` | source-verified | equilibrium `drying.ts:515-530`, live via `observability.ts:156` and `storage.ts:603-613`; `estimateDrying` ignores weather `drying.ts:79-128` | partial |
| `applyStructureWeatherDamage` and `protectAssetsFromFlood` reach the dryer through live callers | source-verified | `infrastructure-assets.ts:343-429` targets `state.structures`; `:432-460` targets machines + structures; live caller `engine/events.ts:610`; tool `protect_flood_assets` `infrastructure.ts:538-567` | **fail** (DRYER-005): no dryer target |
| Freeze/storm observable with recoverable path | source-verified | `get_structure_status` shows `stormDamagePct`/`floodProtected`/`repair_structure` (`infrastructure.ts:220-247`); no dryer damage observable | partial |
| Winter batch not silently summer-like | source-verified | `storageAirForDay` uses seeded day weather (`storage-logistics.ts:110-140`); `aerateStorage` consumes it (`storage.ts:603`) — drying cost/hours do not use weather | partial |

## Full trace

- **Public tool/action + exact schema** — `get_storage_status` (phase `*`) exposes weather-derived equilibrium; `manage_storage aerate` derives air from weather; `protect_flood_assets` keys `assetId` (comma-separated machine/structure ids) `infrastructure.ts:538-567`; `get_structure_status`/`get_infrastructure_status` phase `*` `infrastructure.ts:204-248` [source-verified].
- **Registration / availability predicate** — entries in `infrastructureToolEntries`/`observabilityToolEntries`/`storageToolEntries` assembled by `TOOL_REGISTRY` (`tools/registry.ts:380-429`); no dryer-specific predicate [source-verified].
- **Handler** — `protect_flood_assets` calls `protectAssetsFromFlood(state, assetIds)` (`infrastructure.ts:556`); structure damage from event caller `engine/events.ts:610` calls `applyStructureWeatherDamage` [source-verified].
- **Engine mutation** — storm write-down lowers structure `condition`/`resaleValueCents` and stamps `stormDamagePct`/`cause` (`infrastructure-assets.ts:381-402`); flood exposure degrades unprotected machines/structures (`:466+`); aeration re-moistens lots (`drying.ts:892-1009`) [source-verified].
- **Scheduler / Night caller** — `advanceInfrastructureNight` runs inside `runNightAutomations` (`automation.ts:318+`, called from `scheduler/index.ts:1331`); market Night applies shrink using weather-derived spread (`market-system.ts:307-345`) [source-verified].
- **Persisted state + invariants** — structure optional fields `stormDamagePct`/`floodProtected`/`cause` in `StructureState` (`engine/state/storage-state.ts:9-19`); no dryer fields [source-verified].
- **Observation / alert** — `get_structure_status` publishes storm/flood/repair enabling tool (`infrastructure.ts:228-245`); `STRUCTURE_STORM_DAMAGE` notice names `repair_structure` (`infrastructure-assets.ts:411-424`) [source-verified].
- **Ledger / NAV settlement** — storm write-down feeds `structureWriteDownCents` in scoring (`engine/scoring.ts:254-285,315-318`); NAV structure bucket `:465` [source-verified].
- **Exact source symbols** — `applyStructureWeatherDamage` (`engine/infrastructure-assets.ts:343-429`); `protectAssetsFromFlood` (`:432-460`); `applyFloodAssetExposure` (`:466+`); `STRUCTURES` (`engine/scenario.ts:60-109`); `storageAirForDay` (`engine/storage-logistics.ts:110-140`); `aerateStorage` (`tools/registry/storage.ts:597-645`); `protect_flood_assets` (`tools/registry/infrastructure.ts:538-567`); `get_structure_status` (`:220-247`); `structureWriteDownCents` (`engine/scoring.ts:254-285`).
- **Evidence class** — [source-verified] for all code claims; [committed-artifact] for prompt intent; runtime **not re-probed**.

## Gates

| Gate | Status | Basis |
|---|---|---|
| Exposed | Pass | weather/structure tools exposed [source-verified] |
| Reachable | Partially | weather reachable; dryer not a storm/flood target |
| Executed | Pass | structure events/run Night execute [source-verified] |
| Effective | Partially | aeration effective; dryer exposure absent (DRYER-005) |
| Observable + recoverable | Partially | structure damage observable; dryer not |
| Settled + durable | Pass | structure write-downs in NAV [source-verified] |
| Repeatable + economical | Not verifiable | no fixed-seed run [source-verified] |

## Findings raised here

DRYER-005 (High). See `findings-and-fixes.md`.
