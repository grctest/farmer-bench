# Stage 2 — Leasing

Persona question: can the agent take pasture by acre or AUM with exactly one basis, a materialized field, a lease basis, a rent schedule and duplicate protection?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass (source-verified) | `lease_pasture` (`leases.ts:1196`) |
| Reachable | Pass | optional `fieldId` binding gated by `validatePastureAssignment` |
| Executed | Pass (source-verified) | handler appends agreement and materializes parcel/field |
| Effective | Partial (F-81-1) | AUM and acre bases are equivalent at conversion 1 |
| Observable/recoverable | Partial (F-81-2) | `ignoredArgs` misreports honored inputs |
| Settled/durable | Partial | rent settles in `leaseRentNight`; year-boundary not probed |
| Repeatable/economical | Not verifiable | no probe |

## Trace

- **Tool/schema:** `lease_pasture` accepts `acres`/`rateCentsPerAcre` or `animalUnitMonths`/`rateCentsPerAum`, optional `fieldId`, `parcelId`, `leaseId`.
- **Registration/availability:** one entry, domain `leases`, phase `M/A/E`.
- **Handler:** invoke (`leases.ts:1202`).
- **Engine mutation:** `grazingLeaseCents` (`parcel-transfers.ts:228`) enforces exactly one basis; `createLeaseAgreement` (`lease-engine.ts:236`) persists `structure: 'grazing'`, `basis`, AUM fields; field gets `pastureAcres` and capped `forageKgHa` (`leases.ts:1374-1419`).
- **Scheduler/Night caller:** `leaseRentNight` (`obligations-night.ts:333`).
- **Persisted state/invariants:** `leaseIdentityConflict` (`lease-engine.ts:186`) prevents duplicate id and second active lease on the same pasture field; `validatePastureAssignment` gates bound fields.
- **Observation/alert:** result returns lease, `fieldId`, `pastureAcres`, `ignoredArgs`.
- **Ledger/NAV:** rent posts in stage 3; parcel `annualRentCents` mirrored.
- **Source symbols:** `lease_pasture`, `grazingLeaseCents`, `GRAZING_ACRES_PER_AUM`, `clampAnimalUnitMonths`, `clampLeaseRentPerAcreCents`.
- **Evidence class:** source-verified.

## Notes

Mutual exclusivity is enforced: supplying both bases makes `grazingLeaseCents` throw and the handler return `VALIDATION_ERROR` "grazing leases price by acres or by AUM, not both" (`leases.ts:1292-1300`). F-81-1 concerns the conversion constant, not the exclusivity check.
