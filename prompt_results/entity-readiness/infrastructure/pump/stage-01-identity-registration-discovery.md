# Stage 1 — Identity, registration and discovery

**Result: Functional, with a weak capacity/field guard (M-01).**

## Evidence matrix

| Gate | Detail | Source | Evidence |
| --- | --- | --- | --- |
| Kind registered | `'pump'` is one member of `INFRASTRUCTURE_ASSET_KINDS` | `src/farmbench/engine/infrastructure-assets.ts:161-175` (`pump` at `:172`) | source-verified |
| Due day | `infrastructureDueDay('pump') === 110` | `src/farmbench/engine/infrastructure-service.ts:47-76` (`:69-70`) | source-verified |
| Registration cost | non-bin/silo/flower branch → `100_000` cents | `src/farmbench/engine/infrastructure-service.ts:85-94` | source-verified |
| Public tool | `register_infrastructure_asset`, `operations`, `M/A/E`, order 59.91, no `available` gate | `src/farmbench/tools/registry/infrastructure.ts:132-230` | source-verified |
| Handler | validates kind, derives id (`assetId` or `${kind}-${day}`), quotes cost, checks cash, posts `structures`/`cash`, calls `addInfrastructureAsset` | `src/farmbench/tools/registry/infrastructure.ts:143-228` | source-verified |
| No due-day forgery | always passes `infrastructureDueDay(kind)`; caller `conditionPct`/`dueDay`/`repairCostCents` echoed in `ignoredArgs` | `src/farmbench/tools/registry/infrastructure.ts:194-215` | source-verified |
| Id uniqueness | duplicate id throws; the handler catches and returns the original state | `src/farmbench/engine/infrastructure-assets.ts:748-751`; `tools/registry/infrastructure.ts:221-227` | source-verified |
| Registration stamps | `registeredYearIndex`, `conditionPct: 100`, `dueDay: 110`, `repairCostCents: 15_000` | `src/farmbench/engine/infrastructure-assets.ts:758-766`; `tools/registry/infrastructure.ts:194-201` | source-verified |
| Invariant bounds | ≤100 assets, unique ids, known kind, existing field, condition 0–100, due day 1–365, repair ≥0, complete dates | `src/farmbench/engine/infrastructure-assets.ts:3073-3140`; `state/invariants.ts:207` | source-verified |
| Capacity | `MAX_INFRASTRUCTURE_ASSETS = 100` checked only by the invariant | `src/farmbench/engine/infrastructure-assets.ts:282`, `:3076-3078` | source-verified |
| Discovery | status exposes condition, due day, overdue, failed, service factor and (pump/well only) `waterServiceAvailable` | `src/farmbench/tools/registry/infrastructure.ts:388-443` (`:419-425`) | source-verified |
| Opening state | the opening farm carries only `grain_bin` and `silo` infrastructure assets; a pump must be registered | `src/farmbench/engine/scenario.ts:195-201`, `:813-825` | source-verified |

## Trace

`register_infrastructure_asset { kind: 'pump', assetId?, fieldId? }` → cash check → ledger pair → `addInfrastructureAsset` (`infrastructure-assets.ts:733-774`) → `applyInfrastructureServiceDerates`. Until a pump exists, `infrastructureKindFactor(state,'pump')` returns 1 (no matching asset), so the farm's stock water is unchanged; registering one introduces an asset that can fail and zero that service. No caller can set a longer due day or a different repair cost.

## Gap (M-01)

Neither the tool nor `addInfrastructureAsset` checks the 100-asset cap or that `fieldId` exists. The 101st registration, or a bad field id, posts 100,000c and succeeds; the next invariant sweep throws a `TypeError` that becomes a harness error. Fix at the boundary before posting.
