# Stage 4: Planting

## Verdict

**Partially functional.** plant_field binds machine and operator or stays proposed; seed is charged only on a bound order and variety identity is persisted into stand traits.

## Public surface and trace

- **Public tool / action:** plant_field (*; mutation blocked during non-interactive Night) with field_id/fieldId, crop/cropId, seed_units/seedUnits, variety/varietyId, seedLotId/seed_lot_id
- **Exact schema / aliases:** seedUnits safe whole integer >0; variety alias trio; seedLotId alias; trafficOverride boolean.
- **Registration & availability predicate:** fieldWorkToolEntries (tools/registry/field-work.ts:108); createPlantingWorkOrder (registry-work-order-planting.ts).
- **Handler:** field-work.ts:118 -> createPlantingWorkOrder; variety validation at registry-work-order-planting.ts:633-655.
- **Engine mutation:** Queue/proposed work order; seed debit only on bound order; stand creation at completion.
- **Scheduler / Night caller:** maybeActivateCropWorkOrder / bindRunnableCropWorkOrder promote queued orders; scheduler runs bound orders.
- **Persisted state & invariants:** workOrders effectData.varietyId/seedUnits/seedLotId; crop stands.
- **Observation / alert:** Proposed/queued/active/reserved status; rejection codes.
- **Ledger / NAV settlement:** Inventory debit and cash once at completion (applyCropWorkOrderCompletion).

## Gate matrix

| Gate | Status / evidence |
| --- | --- |
| Exposed | One plant_field entry (source-verified). |
| Reachable | Machine+operator required for activation (source-verified). |
| Executed | Work-order dispatch live (source-verified). |
| Effective | Variety effect persists to stand (source-verified). |
| Observable | Order status disclosed (source-verified). |
| Settled | Seed debited once (source-verified). |
| Repeatable | No probe. |

## Evidence matrix

| Claim | Evidence class | Exact source symbol |
| --- | --- | --- |
| Both machine_id and operator required to activate | source-verified | tools/registry/field-work.ts:117 |
| Variety must be registered/engine-compatible | source-verified | registry-work-order-planting.ts:633-655 |
| Variety traits resolved at completion | source-verified | crop-completion.ts:370-384, :776-782 |
| seedUnits safe integer | source-verified | registry-work-order-planting.ts:724-742 |

## Notes

No additional stage-specific notes.
