# Stage 6 — Pasture terms

Persona question: can the agent lease pasture by acre or by AUM, with exactly one basis, materialized field, and later rent settlement?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass (source-verified) | `lease_pasture` (`leases.ts:1196`) |
| Reachable | Pass | optional `fieldId` binding; validates pasture assignment when bound |
| Executed | Pass (source-verified) | handler materializes parcel/field and appends a `grazing` agreement |
| Effective | Pass with caveat | rent from `grazingLeaseCents`; per-AUM and per-acre basis recorded |
| Observable/recoverable | Partial (F-80-2) | `ignoredArgs` falsely names honored rate inputs |
| Settled/durable | Partial | rent settles through stage 3 `leaseRentNight`; pasture rent also appears in obligations |
| Repeatable/economical | Not verifiable | no probe |

## Trace

- **Tool/schema:** `lease_pasture` (`leases.ts:1196`) accepts either `acres` + `rateCentsPerAcre` or `animalUnitMonths` + `rateCentsPerAum`, plus optional `fieldId`, `parcelId`, `leaseId`.
- **Registration/availability:** one entry, domain `leases`, phase `M/A/E`.
- **Handler:** invoke (`leases.ts:1202`).
- **Engine mutation:** `grazingLeaseCents` (`parcel-transfers.ts:228`) enforces exactly one basis (`:238-240`); `clampAnimalUnitMonths` and `clampLeaseRentPerAcreCents` bound rates; `createLeaseAgreement` (`lease-engine.ts:236`) stores structure `grazing`, `basis: 'per_aum' | 'per_acre'`, and AUM fields; parcel and field are materialized with `pastureAcres` and `forageKgHa` capped at `PASTURE_FORAGE_CEILING_KG_HA` (`leases.ts:1374-1419`).
- **Scheduler/Night caller:** `leaseRentNight` (stage 3) settles grazing rent; `finishReconcile` no separate pass.
- **Persisted state/invariants:** `leaseIdentityConflict` prevents duplicate pasture-field leases (`:1338-1353`); `validatePastureAssignment` gates a bound field (`:1309-1329`).
- **Observation/alert:** result returns the lease, `fieldId`, `pastureAcres`, `ignoredArgs`.
- **Ledger/NAV:** rent posts in stage 3; no separate pasture NAV authority.
- **Source symbols:** `lease_pasture`, `grazingLeaseCents`, `createLeaseAgreement`, `clampAnimalUnitMonths`, `clampLeaseRentPerAcreCents`, `validatePastureAssignment`.
- **Evidence class:** source-verified.

## Notes

F-80-2 (`ignoredArgs`): see findings. The AUM→acre conversion is `GRAZING_ACRES_PER_AUM = 1` (`lease-engine.ts:94`), audited under the pasture-grazing-lease persona (F-81-1); it applies here too.
