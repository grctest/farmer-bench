# Stage 1 — Identity, registration and discovery (`fence`)

**Verdict: Fully functional.** Evidence **source-verified**; runtime not re-probed.

**Evidence matrix**: Exposed — `infrastructureToolEntries#register_infrastructure_asset` (`tools/registry/infrastructure.ts:101-186`), unique in `TOOL_REGISTRY` (`registry.ts:579-645`): Pass. Schema — `input-schema-fallbacks.ts:174`, ignored keys echoed (`infrastructure.ts:167-171`): Pass. Kind/bounds — `INFRASTRUCTURE_ASSET_KINDS` (`infrastructure-assets.ts:137-151`), `assertInfrastructureState` (1543-1603): Pass. Discovery — `get_infrastructure_status` (`infrastructure.ts:335-387`): Pass.

**Complete trace**: tool `register_infrastructure_asset` (M/A/E, `kind`, optional `assetId`/`fieldId`) → handler derives 100,000c from `infrastructureRegistrationCostCents`, checks cash, posts `structures`/`cash` → `addInfrastructureAsset` (490-530) sets `dueDay = infrastructureDueDay('fence') = 140`, `registeredYearIndex`; caller economics keys ignored → persisted in `extendedSystems.infrastructure.assets`, validated for unique id, due day 1..365, condition 0..100, ≤100 assets → Night consumer `advanceInfrastructureNight` via `automation.ts:385` → status tool discloses condition/due/overdue/failed/serviceFactor → no extra NAV posting beyond the priced asset. No shadow registration; due day cannot be forged.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `INFRASTRUCTURE_ASSET_KINDS`, `register_infrastructure_asset (conditionPct:100)`. Theft consequence is live via `THEFT_UPLIFT_BY_ASSET.fence` and `theftExposureFactor`. No dispatcher probe, live provider, `bun test` or full suite was run.
