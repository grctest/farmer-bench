# Stage 8 — Evidence and settlement

Question: does a fixed-seed 365-day year produce observable evidence that the partial-coverage guarantee holds, or is the mechanic cosmetic?

## Observable from source

- Zone soil after a targeted pass: `field.zoneSoils[zoneId]` changes; `get_zone_detail` and `get_field_status` summarize zone soil.
- Zone spray record: `zone.sprayDamage`, `weedSeedbank`, `phiUntilDay`, `reiUntilTick` on `ZoneState`; the `get_zones`/zone alert readers show part of it.
- Pest movement: `zone.pestLevel`/`diseaseLevel` change after `applySpilloverProducer`.
- Application audit: `field.zoneApplicationLogs[<order>:<zone>]` entries with rate, product, day, deposit and drift fields.
- Grid quality: `qDayByZone`/`fieldQDay` through `get_grid_status`, and NAV through `zoneCropValues` × `qDayByZone`.

## What cannot be shown

- A local **burn** from the partial pass: the deposit never reaches the burn rasters (see stage 3 and the burn-threshold audit H1).
- A local **spray-damage** consequence: zone damage is not settled (stage 5; burn-threshold audit H2).
- A **buffer** effect: `bufferMaskBlocked` is dead and breach is advisory (stage 4).
- A **drift-shifted** deposit in the zone path: no wind input is passed (stage 6).

## Assessment

A fixed-seed run can evidence that the untouched half is untouched and that pest pressure moves between zones. It cannot evidence local burn, local spray consequence or buffer enforcement. The mechanic is partially cosmetic.

Runtime behavior: **not re-probed**.
