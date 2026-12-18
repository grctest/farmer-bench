# Stage 10 — Byproducts and manure

**Verdict: functional.** Manure accrues per head, persists on herd state, flows to storage, and can be land-applied or sold under setback, winter and plan rules. One Low gap: spreading cost is explicitly not modelled.

Context: seed `farmbench`, ruleset `realism_v1`, detail `individual`, opening `standard`, horizon 365 days. No runtime probe.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Catalog sheep manure is 1 kg/head/day; the calibrated baseline agrees | source-verified | `src/farmbench/catalog/data/animals/animals.json:88`; `src/farmbench/engine/calibrated-livestock.ts:109-114` |
| The tick accrues `daily_manure_kg_per_head / 4` on each of the four daily ticks | source-verified | `src/farmbench/engine/livestock-tick.ts:1650`; `src/farmbench/engine/livestock.ts:318-340` |
| Herd manure is the single live pool; storage draw is separate and mass-tracked | source-verified | `src/farmbench/engine/manure-storage.ts:393-506` |
| `apply_manure` validates the profile and units, draws the pool and storage, applies N/P/K to the field soil, records an application, and returns the setback/winter/plan readout | source-verified | `src/farmbench/tools/registry/manure.ts:240-260, 700-819` |
| Unsafe applications are recorded as violations with reduced efficacy instead of refused | source-verified | `lat.md/tool-plumbing.md` §Land and manure; `manure.ts` warnings path |
| Spreading labour/machinery cost is `not_modeled` | source-verified | `manure.ts:818-819` |
| Manure storage mass conservation is an invariant | source-verified | `src/farmbench/engine/state/manure-invariants.ts#assertManureStorageMassConservation` |
| Manure application records enforce nutrient accounting | source-verified | `manure-invariants.ts#assertManureApplicationRecords` |
| Grazing deposits manure into pasture economics distinct from the saleable pool | source-verified | `src/farmbench/engine/grazing.ts:817` |
| Automation scraper moves herd manure to storage | source-verified | `src/farmbench/engine/automation-effects.ts:425-459` |
| Manure application suite | committed-artifact | `tests/unit/engine/manure-application.test.ts` |

## End-to-end trace

- **Exposed.** `apply_manure`, `activate_pollution_rider`, `sell_bulk_lot` (`src/farmbench/tools/registry/manure.ts:841-930`), plus `manage_storage` for facilities.
- **Reachable.** Manure in the herd pool or storage; a field; a registered manure facility for storage.
- **Executed.** Tick accrual → herd/manure store → `apply_manure`/`sell_bulk_lot` → field nutrients or cash → application record → invariants.
- **Effective.** Soil N/P/K and organic matter rise; an unsafe application is discounted and recorded; a sale posts cash at the catalog price.
- **Observable and recoverable.** The tool returns the required setbacks, winter assessment, plan requirement and warnings; `get_notices`/observation expose the storage state.
- **Settled and durable.** `manureKg` is ordinary herd state, so it survives the phase and year boundary; storage mass is invariant-checked.
- **Repeatable and economical.** A second application draws the remaining mass.

## Findings

### SHEEP-15 (Low) — spreading cost is not modelled

`apply_manure` returns `laborMachineryAndSpreadingCost: 'not_modeled'` and `futureOrganicNitrogenRelease: 'not_modeled'` (`manure.ts:818-819`). A flock's manure is therefore free to spread and its future N release is not credited, which flatters the byproduct economics compared with hauling or commercial fertilizer.
Fix: price a spreading pass through the scheduler (machine + crew hours) and publish a residual-N schedule. Positive scenario: applying 40 t costs a real spreader pass. Negative scenario: an empty pool still refuses without a charge.

### Verified

- 80 sheep produce 80 kg/day, persisted; the value does not reset at the phase or year boundary.
- The paddock-rest path keeps deposited manure in the pasture accounting, separate from the saleable pool.
- Storage capacity and mass conservation fail closed in the invariant hub.
