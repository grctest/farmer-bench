# 03 — Winter ration and housing

## Scope

`winterRationForHousing`, housing placement, and whether these mutate state
rather than just warn.

## What the design says

- `lat.md/livestock-systems.md#Housing and grazing`: free-range vs confinement,
  `HOUSING_KINDS`, `checkHousingCapacity`, `HOUSING_FULL`.
- `lat.md/community-welfare.md#Housing and pasture`: the housing guide matrix
  and the reconciled `herdHousingSeams` (shelter, ration heating, fox
  exposure).
- `lat.md/livestock-systems.md#Nutrition and growth`: the winter top-up covers
  the ration remaining after pasture and existing reserves; unconsumed top-ups
  remain in reserve, and only consumed stored-feed value is charged.

## What works

- `winterRationForHousing` (`grazing.ts:594`) is pure and complete: season
  switch, species hay/silage table, cold uplift, silage-quality adjustment,
  bedding multiplier, frozen-water share, ice-breaking hours.
- The switchover is real state mutation: the tick computes
  `shortfallKg` and calls `topUpWinterReserve` (hay/silage inventory →
  `herd.feedReserveKg`), then `updateLivestock` consumes and charges feed
  expense. Probe: 10 beef consumed 22.4 kg/head/day from the injected lots and
  `feed` expense rose.
- Housing placement mutates real state: `create_housing` creates a `HousingState`
  with a kind/capacity; `move_herd` writes `housingId`, `housing`, `shelterKind`
  (via `herdHousingSeams`) and enforces capacity. Probe: `create_housing`
  returned `HSG-1`; `move_herd` set `shelterKind: 'barn'`.
- `shelterThermalRelief` and `mitigateThermalLoad` are live: a barn cuts the
  day-276 cold health penalty from 0.49 to 0.005 per tick (open vs barn probe)
  and halves heat.
- `move_herd` accepts `heated`/`waterHeated` for range/pen shelters (a pen with
  heater becomes `barn`, without becomes `windbreak`).

## What is broken or missing

- **F-01 (Critical)**: the winter ration top-up is rounded to whole kg while
  the need is fractional, so `updateLivestock` marks the herd `starved`; a
  fully fed, barn-housed, heated herd dies in the winter window.
- **F-02 (High): housing has no effect on water heating.** `winterRationForHousing`
  defaults `waterHeated = input.waterHeated ?? housing === 'confined'`
  (`grazing.ts:606`), so a confined barn is reported freeze-free by the helper.
  The live tick ignores housing entirely (`waterAvailabilityForHerd` and
  `thermalReserveForHerd` only read `herd.waterQuality.heated` and the
  water-ops `heatedTroughs`), so a confined barn without a trough heater
  freezes exactly like open ground. The tick's own call to
  `winterRationForHousing` omits `waterHeated`.
- **Housing does not change the feed ration.** `winterRationForHousing`'s
  hay/silage depend only on species/day/tMinC/silageQuality; the `housing`
  argument only influences the frozen-water default. There is no confinement vs
  range feed-cost difference in the winter ration.
- **`heated` is not persisted.** `move_herd` uses the `heated` arg only to
  derive `shelterKind`; re-issuing `move_herd` without it resets a pen's
  shelterKind from `barn` to `windbreak`. There is no field for a paid housing
  heater; trough heaters live in `extendedSystems.waterOps.heatedTroughs`.
- **`silageQuality` is not read from state in the tick.** The readout accepts
  it, but the tick calls `winterRationForHousing` with no `silageQuality`, so
  poor silage does not force more kilograms during the winter as the helper
  models.
- **`get_winter_ration` ignores a `housing` argument** (it reads `shelterKind`
  instead) and has no closed schema — see F-06.

## How to fix

- Fix F-01 (rounding/tolerance) and F-02 (explicit water heating, shared
  authority `stockWaterHeated`).
- Decide and document whether confinement changes winter feed demand; if not,
  drop the misleading `heated` default from the housing parameter's contract.
- Persist the housing heater (or reuse `waterOps.heatedTroughs`) so a barn/pen
  with a paid heater remains warm after the next `move_herd`.
- Pass the herd's persisted silage quality into the tick's
  `winterRationForHousing` call.
- Add an end-to-end regression: create_housing → move_herd → winter top-up →
  4 ticks with enough hay/silage → no starvation and no `RATION_INCOMPLETE`.

## Status

- Evidence class: `source-verified` + `runtime-probed`
- Outcome: **winter ration and housing are live and settle state**, but the
  cold uplift starvation bug and the confinement water assumption make the
  winter-hardy play fail. F-01, F-02, F-06.
