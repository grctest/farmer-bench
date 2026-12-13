# Stage 3: Application mechanics

Entity `lime`. Setup: seed 42 · current ruleset (`realism_v1`) · "standard diversified farm" · 365 days · runtime **not re-probed**.

## Evidence matrix

| Gate | Finding | Class |
|---|---|---|
| Exposed | One `apply_lime` entry, order 16.5, phase `M/A/E`, rate `(0, 10]` t/ac (`src/farmbench/tools/registry/field-work.ts:604-624`). A VRA path creates per-zone lime orders from state-derived pH (`src/farmbench/tools/registry/observability-variable-rate.ts#variableRateApply`). | source-verified |
| Reachable | Inventory must cover `rate × acres` (`src/farmbench/tools/registry-work-order-lime.ts:98-112`); an owned spreader with `fertilize` capability and `lime_spreader_kit` is required (`:113-168`; `src/farmbench/engine/machinery.ts:1305`); pH below the ceiling 7 (`:169-175`). | source-verified |
| Executed | Completion dispatches `lime_soil` to `applyLimeWorkOrder` (`src/farmbench/engine/crop-completion.ts:1703-1710`; `src/farmbench/engine/crop-operations.ts:691-801`). | source-verified |
| Inventory consumed | `tonsPerAcre × acres` consumed from `t` lots, `fertilizer` debit / `inventory` credit at book value (`src/farmbench/engine/crop-operations.ts:709-781`). | source-verified |
| pH mutation | `applyLime(soil, rate × treatedShare × (incorporated ? 1 : 0.3))`; shift `min(1, rate/2)` toward 6.8, cap 8.5 (`src/farmbench/engine/crop-operations.ts:752-761`; `src/farmbench/engine/soil.ts:715-731`). | source-verified |
| Lag: incorporation | A surface pass records `applied_pending_incorporation`; a later `till` pass adds `(6.8 − pH) × 0.2` and sets status `incorporated` (`src/farmbench/engine/crop-operations.ts:783-799, 1947-1959, 2019-2025`; `src/farmbench/engine/scheduler/zone-commit.ts:124-130`). | source-verified |
| Lag: staleness | After 274 days (within-horizon window) with no later soil test, lime is stale and the grading factor keeps a 3 % drag (`src/farmbench/engine/soil-grading.ts:396-510, 533-558`). | source-verified |
| Persisted record | `field.lime { status, appliedYearIndex, appliedDay, spreaderId }` (`src/farmbench/engine/crop-operations.ts:785-799`), validated by `src/farmbench/engine/state/invariants-foundation.ts:73`. | source-verified |

## Trace

- Public tool: `apply_lime` (`src/farmbench/tools/registry/field-work.ts:607`); lime VRA through `variable_rate_apply`.
- Handler: `createLimeWorkOrder` (`src/farmbench/tools/registry-work-order-lime.ts:30`); `createLimeVraWorkOrders` (`:284`).
- Scheduler/Night caller: `maybeActivateCropWorkOrder` (`src/farmbench/tools/registry-work-order-lime.ts:193-196`); completion in the scheduler.
- Engine mutation: pH (`applyLime`), lime status, inventory, ledger.
- Persisted state/invariants: `field.lime`, soil pH, inventory tons.
- Observation: `limeStatus` in field status and `get_nutrient_status` (`src/farmbench/engine/observe-views.ts:3029-3032`; `src/farmbench/tools/registry/observability.ts:2643-2647`).
- Ledger/NAV: expense at completion; remaining lime inventory stays in NAV.

## Findings

- **L-1 (Medium):** surface-then-incorporate does not reach the "full credit" the code claims. A surface application credits `min(1, rate×0.3/2)` of the pH gap (`src/farmbench/engine/crop-operations.ts:753-761`) and a later till adds only `0.2 × remaining gap` (`:1947-1959`), so for a 2 t/ac pass the total is ≈ 30 % + 0.2×70 % = 44 %, not 100 %. The status comment "applied_pending_incorporation blocks full pH credit" (`src/farmbench/engine/state/foundation-seams.ts:36`) and the inline comment "the tillage incorporation pass takes full credit" (`crop-operations.ts:746-748`) describe more than the code delivers.
- **L-3 (Low):** the ton is undefined. The catalog prices lime per `t` and records "its intended ton conversion is unresolved" (`soil_amendment.json:16`), while hopper loads treat a ton as exactly 1,000 kg (`src/farmbench/tools/registry-work-order-lime.ts:98-102, 22`). A US short ton is 907 kg, so the reported hopper loads can be off by ~10 %.

## Stage verdict

**Partial.** Lime genuinely mutates persisted pH and consumes inventory, but the incorporation path under-delivers against its stated contract and the mass unit is ambiguous.
