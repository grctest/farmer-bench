# flower_field_zones findings and fixes

All findings **source-verified**; no runtime probe.

## FFZ-01 (High) - Zoned flower cut bypasses the flower-cooler gate

- **Where:** whole-field path `src/farmbench/engine/crop-completion.ts` (1442-1476) calls `src/farmbench/engine/infrastructure-assets.ts#flowerCoolingGate` (435) and queues the order with `COOLING_REQUIRED`; the zoned harvest commit `src/farmbench/engine/crop-zone-commit.ts#applyZoneDECommit` (1018-1104) never calls it and settles the lot.
- **Why:** the same physical requirement (a serviceable cooler for ornamental holding) is enforced on one harvest path and not the other. A zone cut can mint a flower lot, and post a saleable grade, without the facility the whole-field cut demands. This is a gate divergence across two settlement paths for one crop.
- **Fix:** call `flowerCoolingGate(state)` at the top of the zoned flower harvest branch and queue the zone order with the same `COOLING_REQUIRED` reason/notice (and the same enabling tool) when it fails; carry `holdingTempC`/`holdingRhPct` into the zone lot's storage quality as the whole-field path does.
- **Positive regression:** with no serviceable cooler, a zoned flower cut is queued with `COOLING_REQUIRED`, no lot is minted and the stand is intact; with a cooler, the lot carries the cooler's holding temperature and humidity.
- **Negative regression:** non-flower zoned harvests and zoned cuts on a farm with a serviceable cooler are unchanged.

## FFZ-02 (Medium) - Zoned stand advancement omits the quality bundle

- **Where:** `src/farmbench/engine/agronomy.ts` (2078-2120) calls `advanceAllZones` without a `quality` input; `src/farmbench/engine/crop-zones.ts#advanceZoneTick` (751-790) defaults every quality channel to 1.
- **Why:** whole-field stands accumulate water/nutrient/pest/physical/management quality losses, while zoned stands only see thermal/kill channels. Zoned flower grade (derived from cumulative quality) is therefore optimistic, and zone stress never lowers it.
- **Fix:** compute per-zone quality inputs from the zone soil and settled pressure (mirroring `cropQualityInputs`) and pass them through `advanceAllZones`.
- **Positive regression:** a droughted or pest-heavy zone accrues cumulative quality below 1 and grades lower at the cut.
- **Negative regression:** an unstressed zone stays at quality 1, and a one-zone field matches the whole-field advancement for the same inputs.

## FFZ-03 (Medium) - Per-zone weather does not exist

- **Where:** `src/farmbench/engine/agronomy.ts` (2060-2120); `src/farmbench/engine/crop-zones.ts#advanceAllZones` (863-890); `#microclimateForField` (1746-1756).
- **Why:** every zone of a field is advanced with the same `tMinC`/`tMaxC`, frost minimum, hail intensity, WFPS and pond depth. Zones differ only through soil and history, so a frost or hail event hits all zones identically, contrary to the per-zone weather outcome the entity implies.
- **Fix:** derive per-zone weather exposure from zone position/soil (or explicitly document field-level weather as the contract and remove per-zone weather claims from `lat.md`).
- **Positive regression:** two zones with different drainage/exposure can differ in frost kill or waterlogging outcome on the same day.
- **Negative regression:** a single-zone field is byte-identical to today.

## FFZ-04 (Low) - Flower GDD defaults are absent

- **Where:** `src/farmbench/engine/crop-zones.ts#ZONE_GDD_TARGETS` (153-170), `#ZONE_GDD_BASE_C` (172-189); fallbacks in `#plantZone` (523-524).
- **Why:** direct `plantZone` callers (strip demos, tests) fall back to 1200 GDD / 10 °C for both flower crops instead of the catalog's per-cut GDD basis and base temperature. The work-order commit path passes catalog values, so the live season is right but the table is misleading.
- **Fix:** add `cut_flowers`/`sunflower_flowers` entries (or require explicit `gddTarget`/`baseTempC` for flower ids).
- **Positive regression:** direct strip planting of `cut_flowers` uses the catalog GDD and base temperature.
- **Negative regression:** every other crop's table entry is unchanged.

## FFZ-05 (Low) - No cross-zone cut parity or documented skip

- **Where:** `src/farmbench/engine/crop-zones.ts#harvestZone` (1449-1486).
- **Why:** each zone's `cutsThisYear` advances independently; nothing records a lockstep plan or an explicit skip, and no source comment documents independent advancement as the intended rule. Per-zone counters, cut-unique ids and the shared readiness gate do exist.
- **Fix:** document independent per-zone advancement as the rule in `lat.md/flowers.md` (or add a `skippedCut` record if lockstep is intended).
- **Positive regression:** the documented rule matches observed `cutsThisYear` per zone for a mixed-maturity field.
- **Negative regression:** zones with equal GDD still advance in the same order as today.
