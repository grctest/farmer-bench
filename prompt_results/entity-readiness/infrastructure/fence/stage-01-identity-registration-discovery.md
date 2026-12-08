# Stage 1 — Identity, registration and discovery

**Result: Functional, with a weak capacity guard** (see F-01).

## Evidence matrix

| Gate | Detail | Source | Evidence |
| --- | --- | --- | --- |
| Kind registered | `'fence'` is a member of `INFRASTRUCTURE_ASSET_KINDS` | `src/farmbench/engine/infrastructure-assets.ts:161` (fence at `:166`) | source-verified |
| Due day | `infrastructureDueDay('fence') === 140` | `src/farmbench/engine/infrastructure-service.ts:47` (`:57`) | source-verified |
| Registration cost | `infrastructureRegistrationCostCents('fence') === 100_000` (default branch) | `src/farmbench/engine/infrastructure-service.ts:85` (`:93`) | source-verified |
| Public tool | `register_infrastructure_asset` (`operations`, action `register_infrastructure`, phase `M/A/E`) | `src/farmbench/tools/registry/infrastructure.ts:117` | source-verified |
| Handler | Validates kind, derives id, quotes cost, checks cash, posts ledger, calls `addInfrastructureAsset` with `dueDay: infrastructureDueDay(kind)` | `src/farmbench/tools/registry/infrastructure.ts:123-204` | source-verified |
| Caller cannot forge due day | Handler always overwrites `dueDay`; caller `dueDay`/`conditionPct`/`repairCostCents` are echoed in `ignoredArgs` | `src/farmbench/tools/registry/infrastructure.ts:175`, `:187-191` | source-verified |
| Id uniqueness | `addInfrastructureAsset` throws on duplicate id | `src/farmbench/engine/infrastructure-assets.ts:723-725` | source-verified |
| Bounds | `assertInfrastructureState`: condition 0–100, dueDay 1–365, repair cost >= 0, id non-blank/unique, field exists | `src/farmbench/engine/infrastructure-assets.ts:2949-3016` | source-verified |
| Capacity | `MAX_INFRASTRUCTURE_ASSETS = 100`, checked **only** in the invariant, not in `addInfrastructureAsset` | `src/farmbench/engine/infrastructure-assets.ts:280`, `:2952` | source-verified |
| Discovery | `get_infrastructure_status` returns each asset with condition, dueDay, overdueDays, failed state and enabling tool | `src/farmbench/tools/registry/infrastructure.ts:364-415` | source-verified |

## Trace

The public path is `register_infrastructure_asset` → `addInfrastructureAsset` (`infrastructure-assets.ts:708`). The asset record carries `registeredYearIndex` (`:738`), `conditionPct: 100` from the tool (`registry/infrastructure.ts:174`), `dueDay: 140`, and `repairCostCents = round(100000*0.15) = 15000` (`:176`). Cash is debited against the `structures` account with an `INSUFFICIENT_CASH` guard (`:137-143`). A unique id is required; the default id `${kind}-${day}` can collide and is then rejected as `VALIDATION_ERROR` (`:197-203`).

**Gap (F-01):** `addInfrastructureAsset` does not enforce `MAX_INFRASTRUCTURE_ASSETS`; the bound is only asserted later by `assertInfrastructureState`, which is called from `assertStateInvariants` (`src/farmbench/engine/state/invariants.ts:200`). A 101st registration is therefore accepted by the handler but rejected by the dispatcher's post-tool invariant check as `VALIDATION_ERROR` with `reason: 'INVARIANT_VIOLATION'`, without committing the cash (`src/farmbench/runner/dispatcher.ts:1518-1534`); a direct engine caller can still trip the tick invariant (`src/farmbench/engine/tick.ts:117`). The same applies to an unknown `fieldId`, which the handler does not validate.

The handler's exported schema admits `dueDay`, `conditionPct`, `repairCostCents` (F-08) even though they are ignored, which is discoverable through `ignoredArgs` but is schema/handler drift.
