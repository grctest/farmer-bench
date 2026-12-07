# Stage 5 - Application gates and setbacks

## Verdict: fully functional

`apply_manure` is exposed, reachable, validated, gated by state-derived
setbacks and winter rules, and changes the field's persisted nutrient state.
Breaches are committable but recorded and efficacy-reduced, which matches the
documented "free will with fines" model.

## Evidence matrix

| Gate | Tool/action and schema | Availability | Handler | Engine mutation | Caller | Persist / invariant | Observation | Ledger | Source | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Exposed | `apply_manure` (`herdId/fieldId/manureKg/applicationMethod` + aliases) | phase `*`, field_work domain | `applyManure` | computes nutrients, flags breaches, applies soil N/P/K | tool | `manureApplicationRecords`; `assertManureApplicationRecords` | `manureReadinessObservation` | organic-matter / no spreading cost | `registry/manure.ts:212-747,751-763`; `manure-application.ts:456-547` | source-verified |
| Reachable | same | herd exists, field exists, `manureKg <= herd.manureKg` | same | pool draw + storage draw | tool | `INSUFFICIENT_INVENTORY`, `UNKNOWN_FIELD`, `UNKNOWN_ID` | rejection codes | n/a | `registry/manure.ts:219-258,704-712` | source-verified |
| Effective | setbacks | state distances | `manureSetbackCheck` | efficacy *0.5, records `manure_runoff` | tool | violation persisted | warnings | n/a | `manure-application.ts:646-703`; `registry/manure.ts:552-591` | source-verified |
| Effective | winter | liquid + AU | `manureWinterSpreadAssessment` | efficacy *0.5, records `manure_window` | tool | violation persisted | `winterRuleAssessment` echoed | n/a | `manure-application.ts:205-281`; `registry/manure.ts:460-506` | source-verified |
| Executed | incorporation | surface broadcast | `manureIncorporationTiming` | efficacy *0.7 past 4 days | tool | violation | warnings | n/a | `manure-application.ts:717-740` | source-verified |

## Trace

- Animal-unit capacity is state-derived from `manureManagementStatus` (herd + catalog), and a caller-supplied `animalUnitCapacity` is echoed as `ignoredArgs` rather than trusted (`registry/manure.ts:321-336`).
- `emergencyDnrVariance` is likewise ignored as a caller boolean; `manureVarianceActive` reads only persisted state-issued variances (`manure-application.ts:183-193`).
- No spreading labour, machinery or capacity is modelled: the tool returns `laborMachineryAndSpreadingCost: 'not_modeled'` (`registry/manure.ts:735`). This is recorded as SP-06.
- The nutrient record keeps gross (pre-runoff) nutrients with an explicit `efficacyFactor`; the scaled values settle into the soil once, and the record passes unit validation before commit (`registry/manure.ts:639-694`).
