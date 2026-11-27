# Stage 01 — Identity, registration and discovery — generator

**Verdict: Pass (source-verified).**

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| Kind `generator` is a registered asset kind | source-verified | infrastructure-assets.ts:134-147 `INFRASTRUCTURE_ASSET_KINDS` |
| Due day = 100 | source-verified | infrastructure-service.ts:36-63 `infrastructureDueDay` |
| Registration price is engine-derived | source-verified | infrastructure-service.ts:72-80 `infrastructureRegistrationCostCents` (100,000c for non-bin kinds) |
| Unique id, bounded inventory | source-verified | infrastructure-assets.ts:257-259,1293-1353 `assertInfrastructureState` |
| Caller cannot forge due day/condition/cost | source-verified | infrastructure.ts:158-175 passes `infrastructureDueDay(kind)`; echoes ignored args |
| Status tool exposes condition/due | source-verified | infrastructure.ts:335-387 `get_infrastructure_status` |

## Trace

- **Public tool / schema:** `register_infrastructure_asset`, domain `operations`, action `register_infrastructure`, phase `M/A/E` (infrastructure.ts:101-186). No hand-written `inputSchema`; generated from `input-schema-fallbacks.json#tools.register_infrastructure_asset`. `assetId`/`kind` are enforced by `REQUIRED_TOOL_ARGS` (registry.ts:361-362), but the fallback property list still advertises `conditionPct`, `dueDay`, `repairCostCents` (F-06).
- **Availability predicate:** no seed/prerequisite; cash gate at infrastructure.ts:125-131.
- **Handler:** validates `kind` against `INFRASTRUCTURE_ASSET_KINDS` (:114-120), derives `costCents` from `infrastructureRegistrationCostCents` (:124), posts one ledger entry (`structures` debit, `cash` credit) (:133-149), calls `addInfrastructureAsset` with engine-derived `dueDay` (:158-165).
- **Engine mutation:** `addInfrastructureAsset` (infrastructure-assets.ts:242-282) sets `registeredYearIndex`, `dueDay = input.dueDay ?? infrastructureDueDay(input.kind)`, condition via `condition()`, rejects duplicate ids and negative/non-integer repair cost.
- **Persisted state / invariants:** `InfrastructureAssetState` (:153-178) on `extendedSystems.infrastructure.assets`; `assertInfrastructureState` (:1293-1353) bounds array <= 100, unique non-empty ids, valid kind, valid fieldId, condition 0..100, integer dueDay 1..365, non-negative repair cost. `assertStateInvariants` calls it (state/invariants.ts:175).
- **Ledger:** single `structures`/`cash` posting; `finance.cashCents` recomputed from ledger (:150-157).
- **Observation:** `get_infrastructure_status` returns each asset with `overdueDays`, `daysUntilDue`, `enablingTool`, `serviceFactor`, `serviceAvailable` (:341-384). get_power_status (tools/registry/operations.ts:996-1046) reports available, generatorKw/FuelL, autoTransfer, switch condition and lowReserveAlert; get_infrastructure_status reports condition/due/failed.
- **Economic note:** the tool registers at `conditionPct: 80` (:162) while NAV prices basis x condition (scoring-nav-helpers.ts:35-48), so registration immediately carries 80% of a full 100,000c basis against a 100,000c cash debit (F-07). Fuel burn is 0.05 L/kW-night (GENERATOR_BURN_L_PER_KW_NIGHT, power-system.ts:81) with a 1 L floor in generatorNightFuelLitres (power-system.ts:218-225). This lives on extendedSystems.power, NOT on the infrastructure asset.

## Evidence-class conclusion

Source-verified identity and discovery. No runtime probe was performed; a duplicate-id registration would be rejected by the engine, but the dispatcher path was not executed.
