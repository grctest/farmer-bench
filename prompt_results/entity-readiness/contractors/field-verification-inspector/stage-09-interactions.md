# Stage 9 - Interaction with fields, herds, machines and staff

Verdict: **Functional.** Verification reads work-order effects, bin moisture and ration records and binds no biological work order.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Reads the prior order's effect data | handler passes `prior.effectData` | source-verified |
| Reads bin moisture from real inventory lots | `verificationReadingsForOrder:127-141` | source-verified |
| Reads feed components and ration spec from herds | `:142-160` | source-verified |
| Cannot mutate crop/livestock state directly | only writes: verify work order, notices, downstream ledger/inventory dock, verification outcomes | source-verified |
| Bin probe respects real moisture | `high_moisture_storage` from lot moisture | source-verified |
| Spray card/feed audit read actual records | effect data and persisted ration | source-verified |
| No hidden labour capacity dependency beyond the booked operator | worker lookup for skill/fatigue only | source-verified |
| Sale outlets are unaffected | no sale path reads verification outcomes | source-verified |

## Trace

Prior work order + inventory + herd -> readings/effects -> outcome -> verify work order + record.

## Notes

- The only inventory mutation is the 5% bin spoilage dock, which is a deliberate downstream response to a real high-moisture finding.
