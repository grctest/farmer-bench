# Stage 8 — Observation and the enabling tool

**Gate result:** Exposed ✓ (generic observation) · Reachable ✗ · Executed ✗ · Effective ✗ · Observable ✗ · Settled ✗ · Repeatable ✗ → **Not functional** (SEED-05, SEED-09).

## Persona

Seed `1`, `standard`, default opening, 365-day horizon. **source-verified** current code; **committed-artifact** intent from `lat.md/navigation.md`, `lat.md/tool-catalog.md`. Runtime not re-probed.

## Evidence matrix

| Claim | Source symbol (file:line) | Evidence class | Gate |
|---|---|---|---|
| `buildObservation` reports opportunities/deadlines for known state | `engine/observe.ts#buildObservation:2280` | source-verified | Exposed ✓ (generic) |
| `availableToolsForState` filters by phase/prerequisite/domain | `tools/registry.ts#availableToolsForState:714-733` | source-verified | Exposed ✓ (generic) |
| `noticeEnablingTool` maps alert codes to next tools | `observe-alerts.ts#noticeEnablingTool:2309` | source-verified | Effective ✓ (generic) |
| `inputOrdersInTransitCents` discloses on-order cash | `input-market.ts#inputOrdersInTransitCents:1068` | source-verified | Observable ✓ (generic) |
| Seed lot identity/germination is persisted by `mintOrderedSeedLot` | `input-market.ts:475-529` | source-verified | Observable (no flower lot) |
| No flower seed row, lot, lead time or enabling tool is published | `catalog/data/products/`; `buildObservation:2280`; `observe-alerts.ts:2309` | source-verified | **Observable ✗** (SEED-09) |
| `REFUGE_ENABLING_TOOL`/`requireSeedInventoryForPlantOrder` gating exists but flower plant order is unreachable | `input-market.ts:1084,1297` | source-verified | Reachable ✗ (SEED-05) |

## Full trace

- **Public tool / action + schema.** `get_observation({mode:'delta'})`, `get_field_status`, `get_crop_guide`; registry views at `tools/registry.ts:802`, `toolViewFor:755`.
- **Registration / availability predicate.** `registry.ts:714,736`; observation tools phase `*`; `LIVESTOCK_ONLY_TOOLS:701` excludes crop tools only for livestock gating.
- **Handler.** `buildObservation:2280` composes farm/field/lot/opportunity blocks from state; `observe-views.ts#projectFieldBlocks:1589` for fields; `observe-alerts.ts:2309` for enabling tools.
- **Engine mutation.** None — read-only.
- **Scheduler / Night caller.** Observation system runs in `tick.ts#CANONICAL_SYSTEM_ORDER:41-42` after scoring.
- **Persisted state and invariants.** Reads `state.scheduled`, `state.inventory`, `state.extendedSystems.inputMarket`; `assertStateInvariants:102`.
- **Observation / alert.** No flower-specific notice or `plant_field` enabling tool.
- **Ledger / NAV settlement.** None at this stage.
- **Exact symbols.** `observe.ts:2280`; `registry.ts:714,736,755,802`; `observe-alerts.ts:2309`; `input-market.ts:1068,1084,1297`; `observe-views.ts:1589`.

## Defects

SEED-09 (Medium): flower seed is invisible to observation. SEED-05 (High): no flower plant enabling tool.
