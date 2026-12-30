# 03 Night effects

## Scope

Does the Night pass charge overflow and cure compost with booked turn labour?

Docs: `lat.md/environmental-systems.md#Waste handling`,
`lat.md/environmental-systems.md#Manure storage and valorization`.

Source: `src/farmbench/engine/manure-storage.ts#advanceManureStorageNight`,
`src/farmbench/engine/manure-storage.ts#manureAlerts`,
`src/farmbench/engine/finance-system.ts#createFinanceSystem` (the Night composer calls
`advanceManureStorageNight` at the Manure-storage slot),
`src/farmbench/engine/finance/structure-wear-night.ts#structuresWearNight`.

## What works (runtime-probed)

**Overflow.** A 1 kg `pit` with a 100 kg herd delta on one Night:

- The facility level caps at 1 kg and the herd pool is drained of the clamped mass
  (`manureOverflowMarks: ["MF-TINY"]`).
- `MANURE_STORAGE_KINDS.pit.overflowFineCents` (12,000 c) is posted to `fines` and
  taken from cash. Registered once per facility per overflow episode: the next Night
  charged 0.
- A `MANURE_OVERFLOW` notice is appended (`"MF-TINY is over capacity"`).
- `manureAlerts` reports `manure:full:*` (severity high) and
  `manure:unsafe_freeboard:*` (medium) as separate conditions.

**Compost cure and labour.** A 100 kg windrow built on day 1, turned on days 8, 15 and
22 (all `OK`) reached `cured: true` on day 61 (age 60):

- `labourHours` is 6.5 = 3 × `COMPOST_TURN_LABOUR_HOURS` (1.5) + `COMPOST_CURE_LABOUR_HOURS` (2).
- The cure Night posted a `Compost cure labour: COMPOST-0-1-0` ledger entry and charged
  13,692 c (6.5 h × the loaded wage) from cash in the same Night, i.e. the turn labour is
  booked to cash at cure, not left as an unbooked number.
- A further Night did not re-post the cure labour (cash delta 0).
- `manureAlerts` emits `manure:cured:<id>`; before turns it emits
  `manure:turn_due:<id>` once 7 days have passed.

The Night composer (`createFinanceSystem`) runs `advanceManureStorageNight` after
settlement sweeps and before market rhythm, as `lat.md/environmental-systems.md`
describes; `probe-accrual-single-debit` exercises that ordering end-to-end.

## What is broken or missing for an AI agent

**F-06 — facility condition wear has no repair path.** `structuresWearNight` applies
`MANURE_FACILITY_MONTHLY_WEAR_PCT` (0.5) to every `manureStorage.facilities[i].conditionPct`
on every 30th day, and `manureFacilityNavValueCents` prices the facility at
`registrationCost × condition / 100`. No tool writes a manure facility's condition:
`repair_structure` only maps `state.structures` and `repair_infrastructure_asset` only
maps `infrastructure.assets`. The facility therefore loses ~6% of its NAV per year with
no remediation action — a dead end for an agent trying to preserve the asset.

**An empty facility registration never re-earns condition** and the registration price
is recomputed from `kind`/`capacityKg` (`manureFacilityRegistrationCostCents`) rather
than stored, so two facilities of the same dimensions are always priced the same.

## How to fix

- Add a `manage_manure action=repair` (or extend `repair_structure` to accept
  `facilityId`): cost derived from `manureFacilityRegistrationCostCents(kind, capacityKg)`
  and the missing condition, restoring `conditionPct` to 100 and posting a balanced
  repair ledger entry.
- Persist a `registrationCostCents` on `ManureFacilityRecord` (as infrastructure assets
  do with `registrationCostCents`) and have `manureFacilityNavValueCents` read it.
- Surface the manure-facility condition in `manage_manure status` (currently only
  `capacityKg/levelKg/fillFraction/freeboardKg/daysToFull` are returned) so wear is
  observable before it shows in NAV.

## Evidence

- `runtime-probed`: `probes/probe-night-effects.seed1.ts` →
  `probes/probe-night-effects.seed1.out`.
- `source-verified`: `advanceManureStorageNight`, `manureAlerts`,
  `createFinanceSystem`, `structuresWearNight`, `manureFacilityNavValueCents`.
