# Stage 1 — Identity, registration and discovery

**Result: Functional, with a weak capacity/field guard (M-01).**

## Evidence matrix

| Gate | Detail | Source | Evidence |
| --- | --- | --- | --- |
| Kind registered | `'gate'` is one member of `INFRASTRUCTURE_ASSET_KINDS` (13 kinds) | `src/farmbench/engine/infrastructure-assets.ts:161-175` (`gate` at `:167`) | source-verified |
| Due day | `infrastructureDueDay('gate') === 140` | `src/farmbench/engine/infrastructure-service.ts:47-76` (`:59-60`) | source-verified |
| Registration cost | non-bin/silo/flower branch → `100_000` cents | `src/farmbench/engine/infrastructure-service.ts:85-94` | source-verified |
| Public tool | `register_infrastructure_asset`, domain `operations`, action `register_infrastructure`, phase `M/A/E`, order 59.91, no `available` gate | `src/farmbench/tools/registry/infrastructure.ts:132-230` | source-verified |
| Handler | validates kind against the published list, derives id, quotes cost, checks cash, posts `structures`/`cash`, calls `addInfrastructureAsset` with the engine due day | `src/farmbench/tools/registry/infrastructure.ts:143-228` | source-verified |
| No due-day forgery | handler always passes `infrastructureDueDay(kind)`; caller `dueDay`/`conditionPct`/`repairCostCents` are echoed in `ignoredArgs` | `src/farmbench/tools/registry/infrastructure.ts:194-215` | source-verified |
| Id uniqueness | duplicate id throws `RangeError` before state is returned; the handler catches and returns the original state | `src/farmbench/engine/infrastructure-assets.ts:748-751`; tool catch `src/farmbench/tools/registry/infrastructure.ts:221-227` | source-verified |
| Registration stamps | `registeredYearIndex`, `conditionPct: 100`, `dueDay`, `repairCostCents` (15,000 for a gate) | `src/farmbench/engine/infrastructure-assets.ts:758-766`; `src/farmbench/tools/registry/infrastructure.ts:194-201` | source-verified |
| Invariant bounds | ≤100 assets, unique non-empty ids, known kind, existing field id, condition 0–100, due day 1–365, repair ≥0, complete inspection/dust/failure dates | `src/farmbench/engine/infrastructure-assets.ts:3073-3140`; hub call `src/farmbench/engine/state/invariants.ts:207` | source-verified |
| Capacity | `MAX_INFRASTRUCTURE_ASSETS = 100` is checked **only** by the invariant, not by `addInfrastructureAsset` or the tool | `src/farmbench/engine/infrastructure-assets.ts:282`, `:3076-3078` | source-verified |
| Discovery | `get_infrastructure_status` publishes condition, due day, overdue days, days-until-due, failed, repair cost, service factor, service availability and enabling tool | `src/farmbench/tools/registry/infrastructure.ts:388-443` | source-verified |

## Trace

`register_infrastructure_asset` → cash check (`INSUFFICIENT_CASH` naming `borrow_operating_line`, `registry/infrastructure.ts:157-167`) → `postLedgerEntry` `structures` debit / `cash` credit (`:169-185`) → `addInfrastructureAsset` (`infrastructure-assets.ts:733-774`) → `applyInfrastructureServiceDerates` (`infrastructure-service.ts:259-288`). A caller cannot forge a longer due day: the tool passes the engine value and the field is echoed as ignored. A second gate registered on the same day without an explicit id gets `${kind}-${day}` and is rejected as a duplicate, with the ledger change discarded because the handler returns the original state.

## Gap (M-01)

`addInfrastructureAsset` neither checks `MAX_INFRASTRUCTURE_ASSETS` nor validates `fieldId` against `state.fields`. The 101st registration, or a registration naming a nonexistent field, posts 100,000c and succeeds; the next `assertStateInvariants` sweep (`state/invariants.ts:207`) then throws `TypeError`, which the attempt records as a harness error. Fix: refuse both cases in the tool handler (or in `addInfrastructureAsset`) before any ledger posting.
