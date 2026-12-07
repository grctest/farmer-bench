# Stage 1 — Identity, registration and discovery

**Result: Functional, with a weak capacity guard** (F-01).

## Evidence matrix

| Gate | Detail | Source | Evidence |
| --- | --- | --- | --- |
| Kind registered | `'gate'` is in `INFRASTRUCTURE_ASSET_KINDS` | `src/farmbench/engine/infrastructure-assets.ts:161` (`:167`) | source-verified |
| Due day | `infrastructureDueDay('gate') === 140` | `src/farmbench/engine/infrastructure-service.ts:47` (`:59`) | source-verified |
| Registration cost | default branch → `100_000`c | `src/farmbench/engine/infrastructure-service.ts:85-94` | source-verified |
| Public tool | `register_infrastructure_asset` (`operations`, action `register_infrastructure`, phase `M/A/E`) | `src/farmbench/tools/registry/infrastructure.ts:117` | source-verified |
| Handler | Validates kind, derives id, quotes cost, checks cash, posts ledger, calls `addInfrastructureAsset` with engine due day | `src/farmbench/tools/registry/infrastructure.ts:123-204` | source-verified |
| No due-day forgery | Handler overwrites `dueDay`; caller `dueDay`/`conditionPct`/`repairCostCents` echoed in `ignoredArgs` | `src/farmbench/tools/registry/infrastructure.ts:175`, `:187-191` | source-verified |
| Id uniqueness | Duplicate id throws in `addInfrastructureAsset` | `src/farmbench/engine/infrastructure-assets.ts:723-725` | source-verified |
| Bounds | Invariant: condition 0–100, dueDay 1–365, repair >= 0, unique ids, valid field | `src/farmbench/engine/infrastructure-assets.ts:2949-3016` | source-verified |
| Capacity | `MAX_INFRASTRUCTURE_ASSETS = 100` checked only in invariant | `src/farmbench/engine/infrastructure-assets.ts:280`, `:2952` | source-verified |
| Discovery | `get_infrastructure_status` exposes condition, due day, overdue, failed, enabling tool | `src/farmbench/tools/registry/infrastructure.ts:364-415` | source-verified |

## Trace

`register_infrastructure_asset` → `addInfrastructureAsset` (`infrastructure-assets.ts:708`). The record gets `registeredYearIndex` (`:738`), `conditionPct: 100`, `dueDay: 140` and `repairCostCents: 15000` (`registry/infrastructure.ts:174-176`). The tool checks cash (`INSUFFICIENT_CASH`, `:137-143`) and rejects duplicate/defaulted ids as `VALIDATION_ERROR` (`:197-203`). A caller cannot forge a longer due day because the handler always passes `infrastructureDueDay(kind)`.

**Gap (F-01):** the 100-asset cap is not enforced by `addInfrastructureAsset`; the 101st registration succeeds and charges cash before `assertStateInvariants` (`state/invariants.ts:200`) throws.
