# Findings and fixes - pasture and grazing-lease farmer

All findings **source-verified**; no runtime probe. Re-audit guard in `README.md`.

## New findings

### PG-1 - Medium - pasture intake is demand-limited and sequential while stocking density is aggregate

`src/farmbench/engine/livestock-tick-helpers.ts#pastureIntake` walks fields in order and debits each until the quarterly need is met, while `src/farmbench/engine/livestock-tick.ts:1280-1327` divides animal units by **all** grazeable pasture acres. A herd whose need is met from the first field is never charged against the rest, yet adding acres still lowers the density (and its condition/mortality penalty). Prior F1 confirmed with this nuance (not literally "only the first field").

- Fix: either allocate intake proportionally across grazeable fields (`allocateProportionalShares` already exists for reserves) so every counted acre also feeds, or measure density over the fields actually grazed.
- Positive regression: with two fields the intake is split in proportion to standing forage and the density denominator equals the grazed acres.
- Negative regression: one field behaves exactly as before.

### PG-2 - Low - `lease_pasture` discards caller values without an echo

`leases.ts:1331` clamps caller per-acre/per-AUM rates and overrides caller `acres` with the bound field's acres, but always returns `ignoredArgs: []`.

- Fix: echo replaced keys with the engine value.
- Positive regression: an out-of-band rate returns `ignoredArgs: ['rateCentsPerAcre']` plus the clamped rate.
- Negative regression: in-band values apply unchanged.

### PG-4 - Medium - a bound-field pasture lease assigns the whole field

`lease_pasture` sets `const acres = boundField.acres` and `pastureAcres: Math.min(field.acres, acres)`, so a caller request of 10 acres on a 40-acre field assigns 40 acres to pasture (and prices 40). The `acres` bound only rejects values above the field.

- Fix: use the validated caller acres for the field stamp and the rent, with the field as a capacity ceiling.
- Positive regression: `fieldId=F-001, acres=10` on a 40-acre field leaves `pastureAcres: 10` and prices 10 acres.
- Negative regression: `acres=41` still returns `CAPACITY_EXCEEDED`.

### PG-5 - Medium - vacated-paddock rest is credited 7 days per rotation move

`housing.ts#restHousingPaddock` calls `restPaddockGrowth(..., { days: 7, ... })` on every `rotate_pasture`, and `grazing.ts#advancePaddocksNight` adds another day each Night. With daily moves, `restDays` grows about 8 per calendar day, so the 21-day rest gate is satisfied after ~3 days and parasite load decays as if a week passed per move (0.95^7 each).

- Fix: rest by elapsed calendar days only (1/day), or book the move's own day.
- Positive regression: after a move on day 10, re-entry is refused until day 31.
- Negative regression: a Night with no moves still adds exactly one rest day.

### PG-6 - Medium - no paddock removal or disposal path

`establishPaddockResult` caps paddocks at 64 (`RECORD_CAP_EXCEEDED`) and no registered tool removes or retires a paddock (registry search: only establish/rotate/graze/rest/heater). The cap is terminal, with no way to recover a slot and no salvage value.

- Fix: add a `remove_paddock`/`dispose_paddock` action that returns standing forage to a field and retires the record, with an invariant for references.
- Positive regression: establishing a 65th paddock after removal succeeds.
- Negative regression: removing a paddock with a herd inside is refused.

### PG-7 - Low - `heat_paddock_water` is a permanent one-time purchase

`housing.ts#invokeHeatPaddockWater` charges 2,500 cents once (utilities/cash) and sets `waterHeated: true` forever; there is no annual upkeep, expiry, or asset condition. A heater is therefore free after year one and invisible in NAV.

- Fix: model an annual upkeep or an asset with condition, or document the one-time simplification in the published band.
- Positive regression: the heater appears in NAV or draws an annual cost.
- Negative regression: a second call returns `alreadyHeated` and charges nothing.

## Severity summary

| Severity | Count | Ids |
| --- | --- | --- |
| Critical | 0 | - |
| High | 0 | - |
| Medium | 4 | PG-1, PG-4, PG-5, PG-6 |
| Low | 2 | PG-2, PG-7 |
