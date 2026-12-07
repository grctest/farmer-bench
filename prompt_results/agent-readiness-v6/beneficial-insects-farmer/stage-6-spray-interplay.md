# Stage 6 - Spray interplay

Verify sprays expire releases as advertised and that avoided REI, drift, resistance, coverage and fuel costs are real rather than narrative.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | Spray booking is `spray_field`; release records are on the same field state. |
| Reachable | Pass | A broad-spectrum insecticide pass on a field with active releases exercises the expiry. |
| Executed | Pass | `applySprayWorkOrder` filters releases and clears greenhouse counters on broad-spectrum insecticides. |
| Effective | Pass | Expired field releases no longer suppress; greenhouse counter is reset. |
| Observable/recoverable | Partial | The agent can re-release after the pass, but the expiry is not announced as a dedicated recovery alert. |
| Settled/durable | Pass | Spray REI and release records persist. |
| Repeatable/economical | Partial | Avoided spray costs are real consequences, but this seam does not credit them. |

## Trace

- **Tool/schema:** `spray_field` work order; `release_beneficials`/`manage_greenhouse`.
- **Registration/availability:** field work `M/A/E`.
- **Handler/engine mutation:** on a completed spray, `broadSpectrumInsecticide` is true when the product id starts with `insecticide-`. Surviving field releases are those from another year or already expired; active same-year releases are removed. Greenhouse `beneficialReleases` and records are cleared on the same condition (`src/farmbench/engine/crop-operations.ts:1047-1076`).
- **Scheduler/Night caller:** spray work-order completion.
- **Persisted state/invariants:** `field.beneficials`, `greenhouseClimate.beneficialReleases`, `beneficialReleaseRecords`, spray REI stamp.
- **Observation/alert:** REI is persisted and gates dispatch; release view updates after the pass.
- **Ledger/NAV:** the spray pass posts its own product, fuel and labor costs; skipping it avoids those entries and the REI window. The beneficial seam does not add a separate avoided-cost credit.
- **Source symbol:** `src/farmbench/engine/crop-operations.ts#applySprayWorkOrder`; `src/farmbench/engine/crop-interventions.ts#reiEntryOutcome`; `src/farmbench/engine/application-constraints.ts#checkApplicationLabel`.
- **Evidence class:** source-verified.

## Stage result

Spray expiry is implemented for the catalog's `insecticide-generic` id and for greenhouse counters. Avoided REI, drift, resistance, coverage and fuel are real consequences of not booking the pass, but they are not separately quantified by the release tool; any profit claim must model them explicitly.
