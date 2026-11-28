# Stage 6: Spray interplay — beneficial-insects-farmer

## Stage verdict

Fully functional (source-verified) as a gate; avoided-cost economics not measured.

## Scope

Verify sprays expire releases as advertised and that avoided REI, drift, resistance, coverage and fuel costs are real rather than narrative.

## Evidence matrix

| Gate | Current source | Evidence |
|---|---|---|
| Exposed | Spray tool and label-check reads are registrations | source-verified |
| Reachable | Cash/certification prerequisites apply | source-verified |
| Executed | `applySprayWorkOrder`, `reiEntryOutcome`, `checkApplicationLabel` are live callers | source-verified |
| Effective | Spray works through label/REI gates; release records remain date-bounded | source-verified |
| Observable | Label/rejection codes disclosed | source-verified |
| Settled | Spray costs post to ledger | source-verified |
| Repeatable | Recovery via specific rejection codes | source-verified |

## Positive path

A legal spray works; a skipped spray leaves beneficials active and avoids its posted cost.

## Negative / guard path

Label violations and REI breaches are refused non-destructively. Avoided-cost magnitudes are traced but not measured for this persona (see stage 7).

## Exact source citations

- src/farmbench/engine/crop-operations.ts#applySprayWorkOrder
- src/farmbench/engine/crop-interventions.ts#reiEntryOutcome
- src/farmbench/engine/application-constraints.ts#checkApplicationLabel

## Evidence labels

**source-verified** throughout; no **runtime-probed** claim.
