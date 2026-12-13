# Verification — pump

## Fixed evidence setup

- Seed: **42**; ruleset **`realism_v1`** (the only ruleset); opening scenario **`standard`** diversified farm (`buildStartingState`); horizon **365 days** (`yearIndex 0`, days 1–365).
- Runtime: **not re-probed.** No `bun test`, no full check chain, no model provider, no dispatcher probe, no app run. No runtime success or failure is claimed.

## Evidence classes used

- **source-verified** — read from current `src/` (all matrix rows unless marked otherwise).
- **committed-artifact** — checked-in tests cited without executing them (`tests/unit/asset-fixes-infrastructure.test.ts`, `tests/unit/final-assets-infrastructure.test.ts`, `lat.md/*`).
- **runtime-probed** / **historical** — none.

## What was verified (source-verified)

- `pump` is one of 13 `INFRASTRUCTURE_ASSET_KINDS`; due day 110; registration 100,000c; repair 15,000c; `INFRASTRUCTURE_SERVICE_DERATES.pump = 0`.
- `register_infrastructure_asset` is exposed once, ignores and echoes caller condition/due/repair arguments, checks cash, posts one ledger pair and rejects duplicate ids without keeping the posting.
- `assertInfrastructureState` bounds assets (≤100, condition 0–100, due day 1–365, unique ids, real fields, complete dates) and runs from the invariant hub.
- Inspection and Night use the exact published formulas with the `machinery` stream, apply −15 on failure, stamp the inspection date on a pass, and post specific notices with enabling tools.
- `infrastructureBlocksField`/`infrastructureFieldGate` exclude pumps; a failed pump instead refuses new irrigation orders (`assertIrrigationOrderGates`), zeroes stock water (`waterSystemStatus` → herd Night tick and water actions) and blocks pasture assignment (`failedInfrastructureKinds`).
- `applyPumpDependentOrderExposure` is notice-only and `applyIrrigateCompletion` has no pump gate (H-03).
- Storm (cap 40) and flood (cap 15 + 10 runoff) damage feed the same condition/`failed` book, with the storm stamp keyed by catalog event id (H-02).
- NAV prices the asset once inside structures from the registration basis, condition and a failed repair-cost write-down, in both bases, with the audit sub-bucket excluded from totals.
- Observation includes `assets`, the `pump` asset-watch row with `affects: ['irrigation']`, `get_infrastructure_status` (including `waterServiceAvailable`) and the Night/stock-water notices.

## Defects established

H-01, H-02, H-03, M-01, M-02, M-03, L-01, L-02, L-03, L-04 (see [findings-and-fixes.md](findings-and-fixes.md)).

## What could not be verified

- Any runtime dispatcher path (register → inspect → night-fail → repair), a 365-day run, or a second-year run.
- Whether the committed tests currently pass (not executed; L-03 is source arithmetic).
- Pump profitability.

## Queries / commands used

`rg` was unavailable; the repository grep tool and `grep` were used over `src/`, `tests/` and `lat.md/`. Patterns:

- `'pump'|failedPumpAssetIds|waterSystemStatus|stockWaterOutage`
- `pumpDependentOrdersGate|applyPumpDependentOrderExposure|assertIrrigationOrderGates|applyIrrigateCompletion`
- `infrastructureKindFactor|infrastructureServiceFactor|fieldInfrastructureServiceFactor`
- `advanceInfrastructureNight|inspectInfrastructureAsset|applyInfrastructureConstruction|applyStructureWeatherDamage|lastStormDamageEventId`
- `infrastructureAssetNavValueCents|MAX_INFRASTRUCTURE_ASSETS`
- `pump` in `power-system.ts` (no matches)

## Environment limitations

None: every workspace path was readable (no EIO).
