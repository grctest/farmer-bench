# Stage 01 — Identity, registration and discovery

**Verdict: Functional.**

## Evidence matrix

| Claim | Source symbol | Current source behavior | Class |
|---|---|---|---|
| `INFRASTRUCTURE_ASSET_KINDS` includes `ditch` | `engine/infrastructure-assets.ts#INFRASTRUCTURE_ASSET_KINDS:134-147` | `ditch` is first entry of a 12-kind closed tuple | S |
| `addInfrastructureAsset` assigns `dueDay = input.dueDay ?? infrastructureDueDay(kind)` = 90 | `infrastructure-assets.ts:266-282`, `engine/infrastructure-service.ts#infrastructureDueDay:36-45` | `ditch → 90`; registration year stamped at `272` | S |
| Registration cost at published basis | `infrastructure-service.ts#infrastructureRegistrationCostCents:72-80` (100,000¢ for non-bin kinds), handler `tools/registry/infrastructure.ts:124-165` | Cash check, single balanced `structures`/`cash` posting, repair cost = 15% of basis | S |
| `assertInfrastructureState` bounds 1–365 day, 0–100 condition, ≤100 assets | `infrastructure-assets.ts#assertInfrastructureState:1293-1352`, `MAX_INFRASTRUCTURE_ASSETS:186` | Unique ids, valid kind, known field, paired inspection dates, failure dates | S |
| `get_infrastructure_status` exposes condition/due day | `tools/registry/infrastructure.ts#getInfrastructureStatus:332-387` | Publishes condition, dueDay, overdueDays, daysUntilDue, failed, serviceFactor, enablingTool | S |
| Caller cannot forge longer due day | `infrastructure.ts:167-171` | `conditionPct`, `dueDay`, `repairCostCents` echoed in `ignoredArgs`; engine sets due day and basis | S |

## Complete trace

- **Tool / schema**: `register_infrastructure_asset` (order 59.91, `operations`, `M/A/E`), `get_infrastructure_status` (59.94, `phase:'*'`); fallback keys `assetId`/`asset_id`/`kind` at `tools/input-schema-fallbacks.ts:168`.
- **Registration / availability**: single entry each in `infrastructureToolEntries` (`infrastructure.ts:101`), provider-visible, no shadow.
- **Handler**: `infrastructure.ts:111-184`; `addInfrastructureAsset` (`infrastructure-assets.ts:242-282`).
- **Engine mutation**: ledger posting + asset append; `applyInfrastructureServiceDerates` (`infrastructure-service.ts:219-235`).
- **Scheduler / Night caller**: none at registration; `advanceInfrastructureNight` from `automation.ts:383` (stage 03).
- **Persisted state / invariants**: `state.extendedSystems.infrastructure.assets`; `assertInfrastructureState` called by `state/invariants.ts#assertStateInvariants:175`.
- **Observation / alert**: `get_infrastructure_status`; `COLLATERAL`-unrelated.
- **Ledger / NAV**: one capital posting; NAV via `scoring.ts#computeDetailedNav:557-565` (stage 09).
- **Evidence class**: S; no runtime probe.
