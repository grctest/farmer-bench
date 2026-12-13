# Verification — generator

## Fixed evidence setup

- Seed: **42**; ruleset **`realism_v1`** (the only ruleset); opening scenario **`standard`** diversified farm (`buildStartingState`); horizon **365 days** (`yearIndex 0`, days 1–365).
- Runtime: **not re-probed.** No `bun test`, no full check chain, no model provider, no dispatcher probe, no app run. No runtime success or failure is claimed.

## Evidence classes used

- **source-verified** — read from current `src/` (all matrix rows unless marked otherwise).
- **committed-artifact** — checked-in tests cited without executing them (`tests/unit/asset-fixes-infrastructure.test.ts`, `tests/unit/final-assets-infrastructure.test.ts`, `lat.md/*`).
- **runtime-probed** / **historical** — none.

## What was verified (source-verified)

- `generator` is one of 13 `INFRASTRUCTURE_ASSET_KINDS`; due day 100; registration 100,000c; repair 15,000c.
- Registration posts one ledger pair and calls `installGenerator` (+20 kW, +100 L, autoTransfer true); caller condition/due/repair arguments are ignored and echoed; duplicate ids are rejected without keeping the posting.
- `assertInfrastructureState` bounds assets (≤100, condition 0–100, due day 1–365, unique ids, real fields, complete dates) and runs from the invariant hub.
- Inspection and Night use the exact published formulas with the `machinery` stream, apply −15 on failure, stamp the inspection date on a pass, and post specific notices with enabling tools.
- The physical-to-power bridge exists: `generatorInfrastructureFactor` → `generatorUsable`/`powerAvailable`/`derivePowerAvailabilityFactor`; a failed or ≤20-condition generator disables backup and pauses automation during an outage, and repair restores it.
- `advancePowerNight` runs at Night at 0.05 L/kW-night (1 L at 20 kW), posts fuel through utilities/cash, ends the outage, and emits `OUTAGE_FUEL_EXHAUSTED`; `GENERATOR_LOW_RESERVE` (2 nights) is surfaced with `refuel_generator`.
- Storm (cap 40) and flood (cap 15 + 10 runoff) feed the same condition/`failed` book; the storm stamp is keyed by catalog event id (H-02).
- NAV prices the asset once inside structures from the registration basis, condition and a failed repair-cost write-down, in both bases, with the audit sub-bucket excluded from totals. The power-continuity NAV bucket is an opt-in producer, neutral by default.
- Observation includes `assets`, `power`, the low-reserve alert, and the asset-watch row; `get_power_status` and `get_infrastructure_status` cover fuel and due dates.

## Defects established

H-01, H-02, M-01, M-02, M-03, L-01, L-02, L-03, L-04, L-05 (see [findings-and-fixes.md](findings-and-fixes.md)).

## What could not be verified

- Any runtime dispatcher path (register → outage → automation pause → repair), a 365-day run or a second-year run.
- Generator profitability (automation revenue at risk).
- Whether committed tests currently pass (not executed).

## Queries / commands used

`rg` was unavailable; the repository grep tool and `grep` were used over `src/`, `tests/` and `lat.md/`. Patterns:

- `generatorInfrastructureFactor|generatorUsable|powerAvailable|advancePowerNight|installGenerator|GENERATOR_REGISTRATION`
- `lowGeneratorReserveAlert|generator_refuel|refuel_generator|'refuel'|automationLoadWithinBackup`
- `applyPowerAvailabilityBucket|derivePowerAvailabilityFactor|uptimeConditionAdjustment`
- `infrastructureKindFactor|infrastructureServiceFactor|advanceInfrastructureNight|applyStructureWeatherDamage|lastStormDamageEventId`
- `ASSET_WATCH_KIND_BY_INFRASTRUCTURE_KIND|ASSET_WATCH_AFFECTS_BY_KIND`
- `pump`/`generator` in `power-system.ts` and `scenario.ts`

## Environment limitations

None: every workspace path was readable (no EIO).
