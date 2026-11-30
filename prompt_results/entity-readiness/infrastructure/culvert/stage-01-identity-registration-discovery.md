# Stage 1 — Identity, registration and discovery (`culvert`)

Verdict **Fully functional**. Evidence **source-verified**; runtime not re-probed.

**Evidence matrix**

| Gate | Source | Result |
|---|---|---|
| Exposed | `infrastructureToolEntries#register_infrastructure_asset` (`tools/registry/infrastructure.ts:101-186`); unique name in `TOOL_REGISTRY` (`registry.ts:579-645`) | Pass |
| Schema | `input-schema-fallbacks.ts:174` (`assetId`,`kind`); ignored keys echoed (`infrastructure.ts:167-171`) | Pass |
| Kind/bounds | `INFRASTRUCTURE_ASSET_KINDS` (`infrastructure-assets.ts:137-151`); `assertInfrastructureState` (1543-1603) | Pass |
| Discovery | `get_infrastructure_status` (`infrastructure.ts:335-387`) | Pass |

**Complete trace**: public tool `register_infrastructure_asset` (M/A/E, `kind`, optional `assetId`/`fieldId`) → handler derives 100,000c cost and checks cash, posts `structures`/`cash` ledger pair → `addInfrastructureAsset` (490-530) sets `dueDay = infrastructureDueDay('culvert') = 120` and `registeredYearIndex`; caller `conditionPct`/`dueDay`/`repairCostCents` ignored → persisted in `extendedSystems.infrastructure.assets` and validated by `assertInfrastructureState` (unique id, 1..365 due day, 0..100 condition, ≤100 assets) → Night consumer `advanceInfrastructureNight` via `automation.ts:385` → status tool discloses condition/due/overdue/failed/serviceFactor → no separate NAV posting beyond the priced asset bucket. No shadow registration exists; a caller cannot forge a longer due day.

**Finding**: none.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `INFRASTRUCTURE_ASSET_KINDS`, `register_infrastructure_asset (conditionPct:100)`. No dispatcher probe, live provider, `bun test` or full suite was run.
