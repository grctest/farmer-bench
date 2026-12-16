# Stage 2 — Leasing

Verdict: **partially functional**
Evidence: source-verified.

## Question
Does `lease_pasture` with `acres`+`rateCentsPerAcre` or `animalUnitMonths`+`rateCentsPerAum` enforce mutual exclusivity, convert AUM, materialize the field, record basis and schedule rent without duplicate leases?

## Trace

| Element | Value |
|---|---|
| Public tool | `lease_pasture` (`src/farmbench/tools/registry/leases.ts#leasesToolEntries`) |
| Engine | `src/farmbench/engine/parcel-transfers.ts#grazingLeaseCents`, `src/farmbench/engine/lease-engine.ts#createLeaseAgreement` (236), `#leaseIdentityConflict` |
| Forms | per-acre or per-AUM, mutually exclusive |
| Conversion | AUM → acres from the field's grazing basis
| Materialization | field bound; caller acres replaced by the field's acres
| Clamping | caller rate clamped to the published band
| Ignored args | returned empty despite the clamp/override (PG-2)
| Rent | the same day-1/day-215 installment path as cropland leases (`finance/obligations-night.ts#leaseRentNight`), so the after-day-215 gap applies here too
| Persisted state | agreement with grazing basis
| Ledger/NAV | rent posting or payable
| Invariant | lease/scheduled invariants
| Evidence class | source-verified |

## Gates
Exposed pass; Reachable pass; Executed pass; Effective pass; Observable **partial**; Settled pass; Repeatable pass.
