# Stage 6: Spray interplay — beneficial-insects-farmer

## Stage verdict

Fully functional

## Scope and gates

| Gate | Current status | Evidence class |
|---|---|---|
| Exposed | Spray work-order + label check registrations | source-verified |
| Reachable | Product inventory, certifications, label gates | source-verified |
| Executed | `applySprayWorkOrder` expires releases as advertised | source-verified |
| Effective | REI/drift/resistance/coverage/fuel costs are real state variables | source-verified |
| Observable | Rejection codes specific and non-destructive | source-verified |
| Settled | Spray cash posted once via ledger | source-verified |
| Repeatable | Guard paths fail safely | source-verified |

## Trace (source-verified)

A spray application clears active beneficial releases; avoided costs correspond to real REI, drift, resistance, coverage and fuel variables rather than narrative. Checked without measuring persona-level spend.

## Positive path

A spray-bound field shows releases cleared and applicable gates enforced.

## Negative / guard path

A refused label/pesticide check leaves releases and cash unchanged.

## Exact source symbols

- `engine/crop-operations.ts#applySprayWorkOrder`
- `engine/crop-interventions.ts#reiEntryOutcome`
- `engine/application-constraints.ts#checkApplicationLabel`

## Stage finding

- None.

## Evidence labels

All claims above are **source-verified** from a direct current-source read. No **runtime-probed** claim is made; no fixed-seed dispatcher probe was authorized.
