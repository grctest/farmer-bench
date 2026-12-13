# Stage 1 — Identity, registration and discovery

**Result: Functional, with a weak capacity/field guard (M-01).**

## Evidence matrix

| Gate | Detail | Source | Evidence |
| --- | --- | --- | --- |
| Kind registered | `'generator'` is one member of `INFRASTRUCTURE_ASSET_KINDS` | `src/farmbench/engine/infrastructure-assets.ts:161-175` (`generator` at `:173`) | source-verified |
| Due day | `infrastructureDueDay('generator') === 100` | `src/farmbench/engine/infrastructure-service.ts:47-76` (`:71-72`) | source-verified |
| Registration cost | non-bin/silo/flower branch → `100_000` cents | `src/farmbench/engine/infrastructure-service.ts:85-94` | source-verified |
| Public tool | `register_infrastructure_asset`, `operations`, `M/A/E`, order 59.91, no `available` gate | `src/farmbench/tools/registry/infrastructure.ts:132-230` | source-verified |
| Generator bridge at registration | the handler calls `installGenerator(registered, GENERATOR_REGISTRATION_KW, GENERATOR_REGISTRATION_FUEL_L)` | `src/farmbench/tools/registry/infrastructure.ts:202-209` | source-verified |
| Published basis | `GENERATOR_REGISTRATION_KW = 20`, `GENERATOR_REGISTRATION_FUEL_L = 100`, `autoTransfer: true` | `src/farmbench/engine/power-system.ts:101-103`, `:476-521` | source-verified |
| No due-day forgery | always passes `infrastructureDueDay(kind)`; caller `conditionPct`/`dueDay`/`repairCostCents` echoed in `ignoredArgs` | `src/farmbench/tools/registry/infrastructure.ts:194-215` | source-verified |
| Id uniqueness | duplicate id throws; the handler catches and returns the original state | `src/farmbench/engine/infrastructure-assets.ts:748-751`; `tools/registry/infrastructure.ts:221-227` | source-verified |
| Registration stamps | `registeredYearIndex`, `conditionPct: 100`, `dueDay: 100`, `repairCostCents: 15_000` | `src/farmbench/engine/infrastructure-assets.ts:758-766`; `tools/registry/infrastructure.ts:194-201` | source-verified |
| Invariant bounds | ≤100 assets, unique ids, known kind, existing field, condition 0–100, due day 1–365, repair ≥0, complete dates | `src/farmbench/engine/infrastructure-assets.ts:3073-3140`; `state/invariants.ts:207` | source-verified |
| Capacity | `MAX_INFRASTRUCTURE_ASSETS = 100` checked only by the invariant | `src/farmbench/engine/infrastructure-assets.ts:282`, `:3076-3078` | source-verified |
| Discovery | `get_infrastructure_status` exposes condition, due day, overdue, failed, service factor and enabling tool; **fuel is not on this tool** | `src/farmbench/tools/registry/infrastructure.ts:388-443` | source-verified |
| Fuel/power discovery | `get_power_status` exposes capacity, fuel, auto-transfer, reserve alert and `powerAvailable`; `refuel_generator` restores fuel | `src/farmbench/tools/registry/operations.ts:893-930`; `tools/registry/infrastructure.ts:727-814` | source-verified |
| Opening state | no generator asset or power seam is in the opening farm; both arrive by registration/purchase or a grid-outage event | `src/farmbench/engine/scenario.ts:195-201`, `:813-825` | source-verified |

## Trace

`register_infrastructure_asset { kind: 'generator' }` → cash check → ledger pair (100,000c) → `addInfrastructureAsset` → `installGenerator` (power seam: +20 kW, +100 L, autoTransfer true) → `applyInfrastructureServiceDerates`. The caller cannot forge a due day, condition or repair cost. The `generator_auto_transfer` automation purchase is a separate path that also calls `installGenerator` with its own profile (`automation-assets.ts:229-240`).

## Gap (M-01)

Neither the tool nor `addInfrastructureAsset` checks the 100-asset cap or field existence; the 101st registration or a bad field posts cash and only the next invariant sweep fails. Fix at the boundary before posting.
