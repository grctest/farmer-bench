# Stage 3 — Best and worst conditions

**Verdict: Partially functional.** Condition is a real, persisted, NAV-priced variable for both structures and storms/floods do write it through live callers. The advertised "worst" states are not connected to the services the structures provide: a storm-torn barn still houses the same herd and a flooded shed still "protects" machines, and `stormDamagePct` is display-only.

## Gate assessment

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | Damage is engine-driven; recovery tools `repair_structure`, `protect_flood_assets` registered once. |
| Reachable | Pass | Both structures are present at opening and both tools are phase-available. |
| Executed | Pass | `engine/events.ts:608-637` calls damage helpers on real events. |
| Effective | Partial | Condition/resale fall and are priced in NAV; no dependent service changes. |
| Observable + recoverable | Partial | `get_structure_status` shows condition and damage; flood/storm notices omit structured `enablingTool` (BMS-10). |
| Settled + durable | Pass | Damage writes persist and survive ticks. |
| Repeatable + economical | Partial | Damage repeats, but the worst-condition service consequence does not. |

## Evidence matrix

| Claim | Class | Source symbol (file:line) | Result |
|---|---|---|---|
| `applyStructureWeatherDamage` reaches both structures through a live caller | source-verified | `engine/infrastructure-assets.ts#applyStructureWeatherDamage` :343-429; `engine/events.ts` :608-616 | Confirmed — called for every `STORM_DAMAGE_EVENT_IDS` event with no target filter, so all six structures including barn/shed are hit |
| Storm damage capped at 40%, caller cannot exceed | source-verified | `engine/infrastructure-assets.ts` :35, :358-367; `engine/events.ts#eventSeverityMagnitude` :88-96 | Confirmed — severity clamped to [0,1] then `min(40, severity*40)`; no caller-supplied severity from tools |
| Flood exposure capped at 15% and reaches both structures | source-verified | `engine/infrastructure-assets.ts#applyFloodAssetExposure` :466-537, const :38; `engine/events.ts` :617-637 | Partial — 15% is *per night*, applied every night an open flood incident persists (BMS-07); only when an incident is open |
| `protectAssetsFromFlood` is a reachable mitigation | source-verified | `engine/infrastructure-assets.ts#protectAssetsFromFlood` :432-460; `tools/registry/infrastructure.ts` :540-566 | Confirmed but grants permanent immunity (BMS-04) |
| Failed capacity removes 20 head | source-verified | `engine/infrastructure-assets.ts` :300; `tools/registry/housing.ts` :265-271 | **Fail for opening barn** (BMS-01) |
| `buildObservation` publishes condition/exposure and next enabling tool before loss | source-verified | `engine/observe-views.ts#projectInfrastructureView` :1217-1221, notices :2212-2236; `engine/observe-alerts.ts#NOTICE_TOOL_BY_CODE` :1495-1547 | Partial — condition yes; `STRUCTURE_STORM_DAMAGE`/`FLOOD_ASSET_DAMAGE` have no enabling-tool mapping (BMS-10) |
| A storm-broken building weathers differently from a sound one | source-verified | `engine/infrastructure-assets.ts:381-402`; `engine/finance/household-night.ts#structuresWearNight` :22-28 | Partial — condition falls, but wear is a flat 0.5/30 days regardless of storm damage; no differential service physics |

## Full trace

- **Public tool/action + exact schema.** `get_structure_status` (`tools/registry/infrastructure.ts:222`, phase `*`, schema `action/fieldId/structureId`); `repair_structure` (`tools/registry/machinery-repair.ts:300`, schema `structureId`/`structure_id`/`conditionGain`); `protect_flood_assets` (`tools/registry/infrastructure.ts:540`, schema `assetId` comma-separated); `get_events`/`get_observation` for event onset.
- **Registration/availability predicate.** Registered once each; no state predicate. Phase gating via `tools/registry.ts#toolsForPhase` :481-483 and `tools/registry-types.ts#isToolAvailableInPhase` :118.
- **Handler.** Reads only; mutation happens in engine night/event systems. `get_structure_status` handler `tools/registry/infrastructure.ts:228-246`.
- **Engine mutation.** `applyStructureWeatherDamage` (`engine/infrastructure-assets.ts:343-429`) reduces condition by up to 40, recomputes `resaleValueCents` from basis, stamps `fullResaleValueCents`, `stormDamagePct`, `lastStormDamageDay`, `cause` and resets `floodProtected:false`, emits `STRUCTURE_STORM_DAMAGE`. `applyFloodAssetExposure` (`:466-537`) reduces up to 15 per night, stamps `stormDamagePct`/`cause:'flood'`, emits `FLOOD_ASSET_DAMAGE`; it does **not** clear `floodProtected`.
- **Scheduler/Night caller.** `createEventsSystem` (`engine/events.ts:608-637`) runs in `runTick` (`engine/tick.ts#runTick` :80-149) via the canonical system order (`engine/tick.ts#CANONICAL_SYSTEM_ORDER`); `structuresWearNight` runs in the Night finance composer (`engine/finance-system.ts:114`).
- **Persisted state + invariants.** Augmented `StructureState` fields (`engine/storage-logistics.ts:12-28`); `assertStateInvariants` (`engine/state/invariants.ts:89`) validates structure ids/storage but does not bound `stormDamagePct` or require condition/resale consistency.
- **Observation/alert.** `projectInfrastructureView` (`engine/observe-views.ts:1191-1221`) exposes condition/resale but not `stormDamagePct`; `get_structure_status` exposes damage and `enablingTool:'repair_structure'`; notices with codes `STRUCTURE_STORM_DAMAGE`/`FLOOD_ASSET_DAMAGE` are classified passive (BMS-10).
- **Ledger/NAV settlement.** Damage write-down is priced once by `structureNavBasisCents` + `structureWriteDownCents` (`engine/scoring.ts:259-281`, `:318`, `:465-468`); no ledger entry is posted by damage (market-value write-down only).
- **Exact source symbols.** `engine/infrastructure-assets.ts#applyStructureWeatherDamage:343`, `#applyFloodAssetExposure:466`, `#protectAssetsFromFlood:432`, `#MAX_STORM_STRUCTURE_DAMAGE_PCT:35`, `#MAX_FLOOD_EXPOSURE_DAMAGE_PCT:38`, `engine/events.ts#STORM_DAMAGE_EVENT_IDS:73`, `engine/observe-alerts.ts#NOTICE_TOOL_BY_CODE:1495`.
- **Evidence class.** source-verified; no runtime probe. Item "caller cannot exceed 40%" is a source-derived arithmetic impossibility, not a runtime claim.

## Findings

- **BMS-07 (Medium)** — the 15% flood exposure is a per-night step that stacks across a 3-day flood.
- **BMS-10 (Medium)** — storm/flood notices carry no structured enabling tool.
- **BMS-12 (Low)** — `stormDamagePct` is display-only and never reduced by partial repair.
- **BMS-13 (Low)** — wear decrements condition without recomputing resale/basis.
