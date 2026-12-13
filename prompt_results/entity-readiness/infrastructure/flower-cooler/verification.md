# Verification — flower cooler

## Fixed evidence setup

- Seed: **42**; ruleset **`realism_v1`** (the only ruleset); opening scenario **`standard`** diversified farm (`buildStartingState`); horizon **365 days** (`yearIndex 0`, days 1–365).
- Runtime: **not re-probed.** No `bun test`, no full check chain, no model provider, no dispatcher probe, no app run. No runtime success or failure is claimed.

## Evidence classes used

- **source-verified** — read from current `src/`.
- **committed-artifact** — `lat.md` design statements and checked-in tests cited as documentation, not as proof of current behaviour.
- **runtime-probed** / **historical** — none.

## What was verified (source-verified)

- The `flower_cooler` infrastructure kind exists; `StructureState` carries `bunchCapacity`, `holdingTempC` and `holdingRhPct`; the structure id `flower_cooler` and asset id `flower_cooler_asset` are distinct from grain bins, silos and root cellars.
- `build_structure flower_cooler` is a single provider-visible entry with a closed schema, cash and duplicate guards, one 400,000c posting, 24 owner hours, and no field binding.
- `hold_flowers` enforces cooler serviceability and bunch capacity, ignores caller setpoints/grade/price, and writes the holding record on the lot.
- Nightly decay runs from the agronomy Night pass with persisted temperature/RH and a monotone grade ladder; the persisted grade drives the florist channel price and the cull channel refuses premium grades.
- Harvest, sale and hold all require a serviceable cooler; observation alerts disclose non-serviceable and full coolers with enabling tools.
- Energy/handling posts nightly once per cooler-day; the cooler's due day is 150 and the shared inspect/night/repair/storm/flood machinery reaches the linked asset.

## Defects established

- **FC-C1** (Critical): the structure and the linked asset are both priced, minting 500,000c NAV on a 400,000c build.
- **FC-C2** (Critical): `sell_structure` leaves the linked asset behind; NAV is retained and a rebuild throws.
- **FC-H1** (High): a failed cooler asset (condition 85) does not accelerate spoilage.
- **H-01**, **H-02** (High): shared infrastructure-asset overdue clock and storm stamp.
- **L-01**, **FC-L1**, **FC-L2** (Low).

See [findings-and-fixes.md](findings-and-fixes.md).

## Current-source corrections to the prompt's framing

The prompt's opening says current source has no `flower_cooler` kind, no bunch-capacity field and no nightly bunch-decay caller. Current source has all three (`infrastructure-assets.ts:174`, `storage-state.ts:34-36`, `agronomy.ts:2150`). They are documented as present, not re-reported as missing.

## What could not be verified

- Any runtime dispatcher path, a fixed-seed 365-day cooler margin, or a second-season run.
- Cooler profitability (throughput-dependent).
- Whether committed tests currently pass (not executed).

## Queries / commands used

`rg` was unavailable; the repository grep tool and `grep` were used over `src/`, `tests/` and `lat.md/`. Patterns:

- `FLOWER_COOLER|flowerCooler|flower_cooler|bunchCapacity|holdingTempC|holdingRhPct`
- `buildFlowerCoolerStructure|holdFlowers|flowerCoolingGate|flowerCoolerCapacityGate|flowerCoolerSpoilageFactor|flowerLotHoldingFailed`
- `advanceFlowerQuality|advanceStoredCropQuality|postFlowerCoolerOperatingCost|flowerCoolerAlerts`
- `structureNavBasisCents|infrastructureAssetNavValueCents|infrastructureRegistrationCostCents`
- `sell_structure|clearProtectedStructureSeams|infrastructureAssetId`
- `lastStormDamageEventId|infrastructureOverdueDays`

## Environment limitations

None: every workspace path was readable (no EIO).
