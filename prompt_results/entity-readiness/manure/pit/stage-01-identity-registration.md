# Stage 1 - Identity and registration (`pit`)

Setup: seed 42, current ruleset, "standard diversified farm", horizon 365.
Runtime behaviour **not re-probed**; all claims below are source-verified.

## Verdict: fully functional

`pit` is a priced storage kind with a live registration handler, a record cap,
and status exposure through `manage_manure`, `get_mmp_status`,
`get_waste_status` and field scouting.

## Evidence matrix

| Item | Source symbol (file:line) | Evidence |
| --- | --- | --- |
| Kind table, pit overflow fine 12,000c | `MANURE_STORAGE_KINDS` - `engine/manure-storage.ts:89-93` | source-verified |
| Capacity price 1.2c/kg | `MANURE_FACILITY_COST_CENTS_PER_KG_CAPACITY` - `engine/manure-storage.ts:317-323` | source-verified |
| Registration cost | `manureFacilityRegistrationCostCents` - `engine/manure-storage.ts:326-339` | source-verified |
| Register handler | `registerManureFacility` - `engine/manure-storage.ts:342-390` | source-verified |
| Public action | `manage_manure action=register` - `tools/registry/manure-storage.ts:85-123` | source-verified |
| Record cap 12 | `MAX_MANURE_FACILITIES` - `engine/manure-storage.ts:110`; enforced `:363-365`; invariant `state/invariants-extra.ts:1160-1170` | source-verified |
| Status tools | `get_mmp_status` - `tools/registry/compliance.ts:717-741`; `get_waste_status` - `tools/registry/operations.ts:64-146`; `manage_manure action=status` - `tools/registry/manure-storage.ts:124-173` | source-verified |
| Scouting read | `field-work.ts:954-966` publishes fillFraction and daysToFull per facility | source-verified |

## Trace

- Public surface: `manage_manure` (domain `field_work`, phase `M/A/E`), action
  `register` with `facilityId`, `kind` in {`pit`,`lagoon`,`stockpile`},
  `capacityKg`.
- Registration validates kind, positive finite capacity and non-empty id,
  rejects duplicates (`ALREADY_CONTAINED`), cap (`RECORD_CAP_EXCEEDED`), and
  insufficient cash (`INSUFFICIENT_FUNDS`), then debits the `storage` account and
  persists `{id, kind, capacityKg, levelKg:0, conditionPct:100}`.
- `pit` contributes to MMP animal units through
  `manureStorageAnimalUnits` (`engine/manure-management.ts:48-59`), so a
  registered pit raises `animalUnitCapacity` in `manureManagementStatus`
  (`:246-258`).

## Caveat (see PIT-10)

The prompt's premise that `MANURE_STORAGE_KINDS`, `WASTE_DUTY_REGULATIONS` and
`MANURE_PROFILE_BANDS` all "load `pit`" is stale. Only `MANURE_STORAGE_KINDS`
keys on `pit`; `WASTE_DUTY_REGULATIONS` is keyed by waste duty
(`waste-system.ts:758-810`) and `MANURE_PROFILE_BANDS` by species profile
(`manure-application.ts:37-66`). The 1.2c/kg figure is the registration cost per
kg of capacity, not a capacity stored in the kind table.
