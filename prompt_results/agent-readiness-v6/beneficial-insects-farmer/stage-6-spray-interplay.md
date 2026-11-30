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

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Fully functional by source** — no still-open finding in `findings-and-fixes.md` maps to this stage. Implementation context: New/relevant symbols: `src/farmbench/engine/beneficials.ts#MIN_SUPPRESSION`, `src/farmbench/engine/pests.ts#pestAdvisoryPressure`, `src/farmbench/engine/pests.ts#pestObservationAlerts`.
Changed files: `src/farmbench/engine/agronomy.ts`, `src/farmbench/engine/pests.ts`, `src/farmbench/engine/application-constraints.ts`, `src/farmbench/engine/observe-alerts.ts`. Historical stage analysis above is retained; no runtime probe was run.
