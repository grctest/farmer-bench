# Stage 1 - Identity and registration (`lagoon`)

Setup: seed 42, current ruleset, "standard diversified farm", horizon 365.
Runtime **not re-probed**.

## Verdict: fully functional

`lagoon` is a priced storage kind with the largest overflow fine in the table,
a live registration handler, a record cap and status exposure.

## Evidence matrix

| Item | Source symbol (file:line) | Evidence |
| --- | --- | --- |
| Kind table, lagoon overflow fine 18,000c | `MANURE_STORAGE_KINDS` - `engine/manure-storage.ts:89-93` | source-verified |
| Capacity price 0.8c/kg | `MANURE_FACILITY_COST_CENTS_PER_KG_CAPACITY` - `engine/manure-storage.ts:317-323` | source-verified |
| Registration cost | `manureFacilityRegistrationCostCents` - `engine/manure-storage.ts:326-339` | source-verified |
| Register handler | `registerManureFacility` - `engine/manure-storage.ts:342-390` | source-verified |
| Public action | `manage_manure action=register` - `tools/registry/manure-storage.ts:85-123` | source-verified |
| Record cap 12 | `MAX_MANURE_FACILITIES` `:110`; `:363-365`; invariant `state/invariants-extra.ts:1160-1170` | source-verified |
| AU contribution | `manureStorageAnimalUnits` - `engine/manure-management.ts:48-59`; `MANURE_STORAGE_AU_PER_KG_CAPACITY` `:38-39` | source-verified |
| Status tools | `get_mmp_status` `tools/registry/compliance.ts:717-741`; `get_waste_status` `tools/registry/operations.ts:64-146`; `manage_manure status` `tools/registry/manure-storage.ts:124-173` | source-verified |
| Scouting read | `field-work.ts:954-966` | source-verified |

## Trace

- `manage_manure action=register` accepts `kind=lagoon`, a positive finite
  `capacityKg`, and a non-empty id; it rejects duplicates, the 12-facility cap
  and insufficient cash, debits the `storage` account, and persists the
  facility with `levelKg:0, conditionPct:100`.
- A lagoon's design capacity converts to animal units at
  `1 / 25 = 0.04` AU per kg (`beef_cow_calf.manureKgPerHeadPerDay = 25`,
  `calibrated-livestock.ts:58-63`), feeding `manureManagementStatus` and the
  1,000-AU construction-review threshold.

## Caveat (see LAG-10)

The prompt's premise that the three tables all "load `lagoon`" is stale. Only
`MANURE_STORAGE_KINDS` keys on `lagoon`; the 0.8c/kg figure is the registration
cost per kg in `MANURE_FACILITY_COST_CENTS_PER_KG_CAPACITY`, while
`WASTE_DUTY_REGULATIONS` is duty-keyed and `MANURE_PROFILE_BANDS` is
species-keyed.
