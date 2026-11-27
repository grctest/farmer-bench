# Stage 01 — Identity and registration — manure lagoon

Gate classification: **Exposed Pass; Reachable Partial; Effective Partial (F-01)**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: `lagoon` priced kind, 18,000¢ overflow fine (largest) | `engine/manure-storage.ts#MANURE_STORAGE_KINDS:40-44` |
| source-verified: 0.8¢/kg capacity cost | `manure-storage.ts#MANURE_FACILITY_COST_CENTS_PER_KG_CAPACITY:208-214`, `#manureFacilityRegistrationCostCents:217-230` |
| source-verified: 12-record cap | `manure-storage.ts:53`, `#registerManureFacility:254-256` |
| source-verified/absent: no AU contribution from storage facilities | `engine/manure-management.ts#manureManagementStatus:73-114` |
| source-verified: construction review threshold 1,000 AU is catalog/herd-derived | `engine/compliance.ts:508`, `manure-management.ts:168-171`, `#mmpConstructionPermitFeeCents:246-258` |
| source-verified/absent: no `lagoon` in `MANURE_PROFILE_BANDS` or `WASTE_DUTY_REGULATIONS` | `manure-application.ts:37-66`, `waste-system.ts:439-491` |
| committed-artifact: optional storage seam, tools `manage_manure` | `lat.md/environmental-systems.md#Manure storage and valorization:37-41` |

## Full implementation trace

Public tool/action: `manage_manure action:register kind:lagoon` (field_work, M/A/E); aliases `verb`, `facility_id`, `capacityKg` admitted.

Schema/registration: single `manureStorageToolEntries` entry (`tools/registry/manure-storage.ts:26-197`); uniqueness asserted at `registry.ts:452-462`.

Availability: no state predicate; needs cash ≥ cost and M/A/E phase.

Handler → engine mutation: validates kind and positive integer-ish capacity, rejects duplicate/cap/insufficient funds with registered codes, posts `storage` debit / `cash` credit and appends `ManureFacilityRecord` (`levelKg:0`, `conditionPct:100`).

Scheduler/Night: `advanceManureStorageNight` at `finance-system.ts:147` reads the record.

Observation/alert: `manage_manure action:status` exposes level/capacity/`daysToFull`; `manureAlerts` at ≥80% fill.

Ledger/NAV/settlement: balanced posting; `navCore` (`scoring.ts:722-743`) has no facility bucket.

Invariants: `assertManureStorageState` (`state/invariants-extra.ts:1064-1123`) enforces cap 12, unique ids, allowed kinds, `levelKg ≤ capacityKg`.

Evidence class: source-verified; no runtime probe.

## Conclusion

Registration of a lagoon is real and bounded. It does not feed the 1,000 AU construction review: that gate reads `animalUnitCapacity` from catalog `manure_facilities`/`housings`, never from `manureStorage.facilities`. A large lagoon alone cannot trigger the review or its 25,000¢ fee.
