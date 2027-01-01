# Leasing

## Scope

Trace `lease_pasture` with either `acres` + `rateCentsPerAcre` or `animalUnitMonths` + `rateCentsPerAum`; verify mutual exclusivity, AUM conversion, field/parcel materialization, lease basis, rent schedule and duplicate-lease behavior.

**Stage status: Partial — the core lease creation, identity conflict gate and rent settlement exist; silent caller-input overrides, unknown-field materialization, termination cleanup and AUM semantics remain defective.**

## Evidence matrix

Evidence classes: `SV` = source-verified; `CA` = committed-artifact lead; no `RP` claim is made. Baseline for all evidence: seed `scenario-farm-year` (canonical `farm-year-1y`; no persona seed exists), ruleset `realism_v1`, opening `buildStartingState` (`home_place_40`, 40 leased acres, 60 layers, no paddocks), horizon 365 days.

| Gate | Tool / action and exact provider schema | Registration / availability | Handler → engine mutation | Scheduler / Night caller | Persisted state / invariants | Observation / alert | Ledger / NAV | Source symbol / class |
|---|---|---|---|---|---|---|---|---|
| Per-acre lease creation | `lease_pasture`; generated schema exposes `acres`, `animal_unit_months`, `rate_cents_per_acre`, `rate_cents_per_aum`, `field_id`; `required` alternatives require an acre/AUM key and a rate key | `leasesToolEntries` order 29.3; domain `leases`; phase `M/A/E`; no state prerequisite | `leases.ts` inline invoke → `grazingLeaseCents` → `createLeaseAgreement`; materializes field + parcel if no `fieldId` | `leaseRentNight` on days 1 and 215; `renewLeasesOnNoticeDay` on day 185 | `LeaseAgreement` (`structure: 'grazing'`, `basis: 'per_acre'`, installments), `state.fields`, `state.land.parcels`; `leaseIdentityConflict`; `assertLeaseRentObligations` | `get_lease_status` returns agreement, installments, basis and `pastureFieldId` | `leaseRentNight` debits `rent`, credits `cash`, or books `accounts_payable` for shortfall; `contractLeaseRentCents` includes remaining rent | `src/farmbench/tools/registry/leases.ts#leasesToolEntries`; `src/farmbench/engine/parcel-transfers.ts#grazingLeaseCents`; `src/farmbench/engine/lease-engine.ts#createLeaseAgreement` — SV |
| Per-AUM lease creation | Same tool; `animal_unit_months` + `rate_cents_per_aum` | Same | `clampAnimalUnitMonths` bounds AUM to field/requested acres; `GRAZING_ACRES_PER_AUM = 1`; sets `basis: 'per_aum'` and `rateCentsPerAum` | Same | Same; `animalUnitMonths` and `rateCentsPerAum` stored | Same | Same | `src/farmbench/engine/lease-engine.ts#GRAZING_ACRES_PER_AUM`, `#clampAnimalUnitMonths` — SV |
| Mutual exclusivity | Same tool/schema | Same | `grazingLeaseCents` throws when `byAcre === byAum`; handler maps to `VALIDATION_ERROR` | n/a | No mutation on refusal | Returns `VALIDATION_ERROR` reason “price by acres or by AUM, not both” | No posting | `src/farmbench/engine/parcel-transfers.ts#grazingLeaseCents` — SV |
| Duplicate IDs and active leases | Same tool/schema | Same | `leaseIdentityConflict` checks leaseId, parcelId, pastureFieldId; `nextLeaseSequenceId` allocates default IDs from highest persisted suffix | n/a | Refusal returns `DUPLICATE_LEASE_ID`, `PARCEL_ALREADY_LEASED` or `FIELD_ALREADY_LEASED`; no mutation | Error data names lease/parcel/field | No posting | `src/farmbench/engine/lease-engine.ts#leaseIdentityConflict`, `#nextLeaseSequenceId` — SV |
| Termination / notice | `terminate_lease`, `give_lease_notice`; `get_lease_status` schema exposes `lease_id` | `leasesToolEntries` phase `M/A/E`; `get_lease_status` phase `*` | `terminate_lease` sets `terminated: true` and drops scheduled items; `give_lease_notice` stores an application marker; day-185 `renewLeasesOnNoticeDay` may terminate | `leaseRentNight` skips terminated leases; `renewLeasesOnNoticeDay` runs from `lending-night.ts` | `terminated`, `applications`, `scheduled` change; **field pasture acres/forage are not cleared** | `get_lease_status` sets notice/renewal fields; termination notice posted | No final settlement post; future rent stopped | `src/farmbench/tools/registry/leases.ts#leasesToolEntries`; `src/farmbench/engine/lease-engine.ts#renewLeasesOnNoticeDay` — SV |
| Settlement and NAV | Rent schedule is 2 installments, days 1/215 | `leaseRentNight`, `upcomingObligationItems`, `contractedLeaseRentCents` | Pure grazing leases are payable; `flex` and `crop_share` are excluded from `payableLeaseInstallmentCents` | Night finance; `upcomingObligationItems` read model | Installments satisfy `assertLeaseRentObligations` (both >0; sum = annual) | `get_lease_status.upcomingRent`; `get_observation` obligations wall | Rent debits `rent`; remaining `contractLeaseRentCents` enters `obligations` and `leaseRentLiability` memo | `src/farmbench/engine/finance/obligations-night.ts#leaseRentNight`; `src/farmbench/engine/scoring.ts#contractedLeaseRentCents` — SV |

## Complete trace

1. A public `lease_pasture` call arrives at `dispatcher.ts`; `normalizeToolArgKeys` mirrors snake aliases (`animal_unit_months` → `animalUnitMonths`, `rate_cents_per_acre` → `rateCentsPerAcre`, `field_id` → `fieldId`). The generated closed schema accepts the declared keys; both required-alternative groups are enforced.
2. The handler resolves the optional bound field, clamps rates with `clampLeaseRentPerAcreCents` / `clampGrazingRatePerAumCents`, and computes `annualRentCents = grazingLeaseCents(...)`.
3. `grazingLeaseCents` enforces XOR. A per-acre call with `acres` and rate gives `round(acres * rate)`; a per-AUM call with `animalUnitMonths` and rate gives `round(aum * rate)`. Passing both bases reaches the handler but is rejected.
4. `leaseIdentityConflict` runs before `createLeaseAgreement`. `createLeaseAgreement` splits rent into two installments via `splitLeaseRent` (even split; odd uses floor/ceil).
5. Without a valid field id, `lease_pasture` creates a new field with `nextFieldId`, a new leased parcel (`GRAZING-<leaseId>`) if absent, and `pastureAcres`/`forageKgHa` on the field.
6. `leaseRentNight` runs on Night of day 1 and day 215: it posts `rent`/cash or `postUncoveredObligation`, updates landlord standing on shortfall, and guards with a per-lease/day once key. `renewLeasesOnNoticeDay` runs at day 185 and sets renewal or termination.
7. `get_lease_status` publishes the agreement, notice/renewal state, upcoming rent and pending lease settlements. `scoreFarmRun` includes remaining contracted lease rent in `obligations` and exposes `leaseRentLiability` as an audit bucket.

## Defects observed

- **F2 (Medium):** `ignoredArgs` is always `[]`; rate clamping and bound-field acreage/AUM override are unreported.
- **F5 (High):** `terminate_lease`/day-185 notice termination leaves `pastureAcres`/forage usable after rent stops.
- **F10 (High):** an unknown requested `fieldId` silently materializes a new field.
- **F15 (Low):** AUM is actually a 1:1 acre alias; no species/months demand conversion.

Runtime behaviour was not re-probed; all statements are source-verified.

## Post-remediation status (2026-12-31)

**Functional.** `lease_pasture` now refuses an unknown `fieldId` instead of materializing ground (F10), reports overrides/clamps in `ignoredArgs` (F2), terminates pasture access with the lease (F5), and derives per-AUM acres from the species sustainable stocking rate (F15). Verified by the F2/F5/F10/F15 tests in `tests/unit/engine/agent-readiness-v6-pasture-grazing-lease.test.ts`.

