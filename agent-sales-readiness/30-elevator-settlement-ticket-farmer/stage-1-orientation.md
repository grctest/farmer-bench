# Stage 1 — Orientation

The agent needs to see moisture, dockage and defect-relevant flags on a lot before it commits to a haul. **Partly available:** lot grade and moisture are reachable through dedicated read tools and a structured NAV view, and the haul tool itself previews buyer terms, but the canonical `buildObservation` surface exposes neither inventory lots nor an elevator-sale opportunity, so an agent relying only on its observation prompt cannot perceive the ticket inputs.

## What works

- `get_inventory` (`src/farmbench/tools/registry/observe.ts:333-357`, `phase:'*'`, `readOnly:true`) returns the raw inventory lots, including the `grade` and `moisturePct` fields that `settle_elevator` later reads (`logistics.ts:677-678,724`). [[lat.md/tool-catalog#Observation and memory]]
- `get_detailed_nav` calls `lotNavLines` (`src/farmbench/tools/registry/observability.ts:819-822`; definition `src/farmbench/engine/zone-observability.ts:261-279`), which projects each lot's `lotId`, `grade`, `moisturePct` and `valueCents` into an agent-readable line together with a `cash` NAV component (`observability.ts:814,829`). [[lat.md/validity-evidence#Baselines]]
- `rankHaulDestinations` (`src/farmbench/tools/registry/logistics.ts:92-168`) computes buyer offers with basis, premium, moisture discount, drying fee, transport and queue wait before any haul; `haul_load` returns those `rankedDestinations` in its `data` (`logistics.ts:464-470`). [[lat.md/marketing-channels#Elevator and freight]]
- The grain-handling catalog is consulted live in settlement for drying gates and shrink rates (`logistics.ts:672-711`), so moisture-dependent terms are state-derived rather than caller-supplied. [[lat.md/catalog-domains#Operations catalogs]]

## What is broken or missing for an AI agent

- **F-07 — `buildObservation` has no lot view.** The `Observation` interface (`src/farmbench/engine/observe.ts:444-612`) carries fields, herds, work orders, capacity, reputation and market-report state but no inventory/lot/grade/moisture/dockage slice, and `buildObservation` (`:667`) never adds one. An agent that plans solely from the observation cannot see which lot is defective or wet.
- **No elevator opportunity is advertised.** `PROFIT_OPPORTUNITIES` (`src/farmbench/engine/profit-opportunities.ts:16-307`) lists `sell_direct`, `specialty_sale`, `hedge_futures` and others but no `settle_elevator`, `sell_spot` or `haul_load`; the four/six-item slice projected into `buildObservation` (`:1120,1215-1216`, `MAX_OBSERVED_OPPORTUNITIES = 8` at `:45`) never names the elevator sale. [[lat.md/agent-readiness#Final remediation pass (current implemented state)]]
- **Defect inputs are already degraded at orientation.** The haul completion `applyHaulWorkOrder` (`src/farmbench/engine/crop-haul.ts:62-76`) builds the elevator lot from only product, quantity, unit, value, moisture, test weight and grade, so by the time the agent inspects the delivered lot the `harvestReport.crackedGrainPct`, `wetHoldingHours` and bin identity no longer exist — the exact flags that drive later dockage.
- **Buyer terms are not in the observation.** `Observation.reputation` (`observe.ts:518-523`) exposes counterparty scores, but the per-destination basis/premium/queue offers live only in tool `data` (`logistics.ts:464-470`), not in the observation stream.

## How to fix

1. Add a bounded `lots?: LotObservation[]` slice (id, product, quantity, grade, moisturePct, crackedGrainPct, wetHoldingHours, storageStructureId, settled value) to `Observation` and populate it in `buildObservation` from the same `lotNavLines` projection used by `get_detailed_nav`.
2. Add a `settle_elevator`/`haul_load` opportunity to `PROFIT_OPPORTUNITIES` with `requires: 'a bu lot at the elevator'` and keep it within the observed opportunity slice when a delivered lot exists.
3. Copy `harvestReport`, `wetHoldingHours`, settled-value fields and the origin `storageStructureId` (e.g. as `originStructureId`) into the elevator lot in `applyHaulWorkOrder` so orientation data survives the haul.

## Evidence

Source-verified: `tools/registry/observe.ts:333-357`; `tools/registry/observability.ts:814-822`; `engine/zone-observability.ts:261-279`; `engine/observe.ts:435-452,444-612,667,1120,1215-1216`; `engine/profit-opportunities.ts:16-307`; `tools/registry/logistics.ts:92-168,464-470,672-711`; `engine/crop-haul.ts:62-76`. No `--seed 1` tool-level probe was available; the single `--seed 1` probe ran the no-op driver only (see folder README and F-11).
