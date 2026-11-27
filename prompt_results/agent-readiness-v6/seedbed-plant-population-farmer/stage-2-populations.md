# Stage 2: Populations

## Verdict

**Partially functional.** Population targets are accepted by planting and capped by a factor; catalog seed rates are the unit authority and seed cost follows inventory units.

## Public surface and trace

- **Public tool / action:** get_seed_population_guide (*); plant_field with seed_units/seedUnits and targetPopulationPerAcre/targetPopulation
- **Exact schema / aliases:** seedUnits whole integer >0; population aliases; out-of-band warnings.
- **Registration & availability predicate:** fieldWorkToolEntries; seed-populations catalog.
- **Handler:** createPlantingWorkOrder (registry-work-order-planting.ts) with population effect fields.
- **Engine mutation:** Work-order effectData population; seed rate conversion at completion (crop-completion.ts:730).
- **Scheduler / Night caller:** Scheduler activates bound orders.
- **Persisted state & invariants:** field stands with emerged population.
- **Observation / alert:** Seed population guide; warnings for out-of-band settings.
- **Ledger / NAV settlement:** Seed inventory debit once at completion.

## Gate matrix

| Gate | Status / evidence |
| --- | --- |
| Exposed | One plant_field entry (source-verified). |
| Reachable | Seed inventory (source-verified). |
| Executed | Handler live (source-verified). |
| Effective | Population affects establishment (source-verified). |
| Observable | Guide/warnings (source-verified). |
| Settled | Debit once (source-verified). |
| Repeatable | No probe. |

## Evidence matrix

| Claim | Evidence class | Exact source symbol |
| --- | --- | --- |
| seedRateSeedsPerAcre is catalog authority | source-verified | catalog/seed-populations.ts:203 |
| seedUnits must be safe integer | source-verified | registry-work-order-planting.ts:724-742 |
| Population factor capped at completion | source-verified | crop-completion.ts:925 plantingSeedbedFactor |

## Notes

No additional stage-specific notes.
