# Stage 9 — Harvest execution, stem/bunch units and quality

**Gate result:** Exposed ✗ · Reachable ✗ · Executed ✗ · Effective ✗ · Observable ✗ · Settled ✗ · Repeatable ✗ → **Not functional** (SF-02, SF-03, SF-06).

## Persona

Seed `1`, `standard`, default opening, 365-day horizon. **source-verified** current code; **committed-artifact** intent from `lat.md/crop-operations.md#Quality grading`. Runtime not re-probed.

## Evidence matrix

| Claim | Source symbol (file:line) | Evidence class | Gate |
|---|---|---|---|
| `harvestToInventory` mints a generic lot with caller `unit`/`grade` | `engine/harvest.ts#harvestToInventory:538-628` | source-verified | Executed ✓ (generic) |
| Grain metadata dominates: moisture, test weight, sprout/DON | `harvest.ts:580-626` | source-verified | **Effective ✗** (SF-03) |
| Oilseed bin heating is live and must not apply to stems | `storage-logistics.ts#siloHeatingRisk:603`, `#siloHeatingRiskLots:633` | source-verified | Guard needed (SF-09) |
| No florist a/b/c/cull grade or stem-length field | `grade-discounts.ts#GRADE_DISCOUNTS:19-56` | source-verified | Effective ✗ (SF-07) |
| Pollination outcome is not stamped on any lot | `crop-completion.ts:2517` (stand-level factor only) | source-verified | Effective ✗ (SF-06) |
| Rejected work rolls back with no lot mint | `runner/dispatcher.ts:832,1606` | source-verified | Recoverable (generic) |
| No crop-scoped flower cutter | `work-orders.ts:16-45`; `equipment.json` | source-verified | Reachable ✗ (SF-02) |

## Full trace

- **Public tool / action + schema.** `harvest_field`, `manage_storage`, `sell_spot`; no stem-cut action. Schemas at `tools/registry.ts:802`.
- **Registration / availability predicate.** `registry.ts:578,714`; no ornamental work order can be created.
- **Handler.** `tools/registry-work-order-harvest.ts#createHarvestWorkOrder`; `crop-completion.ts:2394` → `harvest.ts:538`. No stem branch.
- **Engine mutation.** Generic completion mints a bushel/lb lot; a stem lot would need bunch units, integer counts, cut/zone ids, florist grade and pollination stamp — all absent.
- **Scheduler / Night caller.** `scheduler/index.ts:234`; `tick.ts:26-43`.
- **Persisted state and invariants.** `InventoryLotState` validated at `state/invariants.ts:102`; no stem lot.
- **Observation / alert.** `SaleableLotObservation` (`observe-views.ts:352-407`) for existing lots only.
- **Ledger / NAV settlement.** Generic lot value enters inventory NAV (`scoring.ts:757`); no stem lot.
- **Exact symbols.** `harvest.ts:538,580,603`; `grade-discounts.ts:19`; `storage-logistics.ts:603`; `crop-completion.ts:2394,2517`; `work-orders.ts:16`.

## Defects

SF-03 (Critical): no stem/bunch lot. SF-02 (Critical): no cutter. SF-06 (High): pollination cannot stamp grade. SF-07 (High): no florist grades.
