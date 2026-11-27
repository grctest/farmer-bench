# Stage 9 — Harvest execution, bunch units and quality grading

**Gate result:** Exposed ✗ · Reachable ✗ · Executed ✗ · Effective ✗ · Observable ✗ · Settled ✗ · Repeatable ✗ → **Not functional** (CF-02, CF-03).

## Persona

Seed `1`, `standard`, default opening, 365-day horizon. **source-verified** current code; **committed-artifact** intent from `lat.md/crop-operations.md#Quality grading`, `lat.md/crops.md#Yield and harvest`. Runtime not re-probed.

## Evidence matrix

| Claim | Source symbol (file:line) | Evidence class | Gate |
|---|---|---|---|
| `harvestToInventory` mints a generic lot from caller `unit`, `quantity`, `grade` | `engine/harvest.ts#harvestToInventory:538-628` | source-verified | Executed ✓ (generic) |
| Lot metadata is grain-shaped: moisture, test weight, sprout/DON, header mismatch | `harvest.ts:580-626` | source-verified | **Effective ✗** (CF-03) |
| Canonical grade table has no `a`/`b`/`c`/`cull` florist grades | `engine/grade-discounts.ts#GRADE_DISCOUNTS:19-56` | source-verified | Effective ✗ (CF-06) |
| Lot ids are caller-derived (`L-${order.id}`) with no cut/zone uniqueness for flowers | `crop-completion.ts#applyCropWorkOrderCompletion:2394`; `harvest.ts:603` | source-verified | Settled ✗ (CF-03) |
| Rejected work rolls back with no lot mint | `runner/dispatcher.ts#invokeTool:832`, `#invokeBatch:1606` | source-verified | Recoverable (generic) |
| No crop-scoped flower cutter; only `forage_cutter` scoped to alfalfa/cover_mix | `catalog/data/equipment.json`; `work-orders.ts:16-45` | source-verified | Reachable ✗ (CF-02) |
| Nutrient export debits at existing harvests, not at four flower cuts | `crop-completion.ts:2394`; `crop-nutrients.ts` | source-verified | Effective ✗ (CF-04) |
| `sell_spot` exposes grade and net quote for existing graded lots | `observe-views.ts:352-407`; `markets-tool-sell-spot.ts:94` | source-verified | Observable (no flower lot) |

## Full trace

- **Public tool / action + schema.** `harvest_field`, `manage_storage action:'store'`, `sell_spot`. No flower cut action; no `bunches` unit in any schema (`registry.ts:802` schemas).
- **Registration / availability predicate.** `TOOL_REGISTRY:578`; `availableToolsForState:714`; a flower crop cannot create a work order (CF-01/CF-02).
- **Handler.** `tools/registry-work-order-harvest.ts#createHarvestWorkOrder`; `crop-completion.ts#applyCropWorkOrderCompletion:2394` calls `harvest.ts#harvestToInventory:538`. No flower branch.
- **Engine mutation.** Generic completion mints one lot, posts harvest costs and resets the stand (perennial branch at `:1262-1283`). A flower cut would require bunch units, integer counts, per-cut/zone ids, florist grade stamping and regrowth — all absent.
- **Scheduler / Night caller.** `scheduler/index.ts#runScheduler` binds `machine_operator` for `harvest`; `tick.ts:26-43`.
- **Persisted state and invariants.** `InventoryLotState` fields validated by `state/invariants.ts:102`; no bunch lot exists.
- **Observation / alert.** `SaleableLotObservation` (`observe-views.ts:352-407`) publishes grade/discount/net quote for existing lots; no flower lot reaches it.
- **Ledger / NAV settlement.** Lot value enters inventory NAV (`scoring.ts:757`); no flower lot.
- **Exact symbols.** `harvest.ts:538,603`; `grade-discounts.ts:19`; `crop-completion.ts:1262,2394`; `work-orders.ts:16`; `dispatcher.ts:832,1606`; `observe-views.ts:352`.

## Defects

CF-03 (Critical): no bunch lot, integer count, cut/zone id uniqueness or rollback-scoped flower mint. CF-02 (Critical): no cutter. CF-06 (High): no florist grade rows or per-bunch price.
