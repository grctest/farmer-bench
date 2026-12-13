# Verification — gate

## Fixed evidence setup

- Seed: **42** (fixed for this audit; the documented `F-05`/`F-07` test values are seed-independent source arithmetic).
- Ruleset: **`realism_v1`** (the only ruleset; `resolveRunConfig` always resolves it).
- Opening scenario: **`standard`** diversified farm (`buildStartingState`), horizon **365 days** (`yearIndex 0`, days 1–365).
- Runtime: **not re-probed.** No `bun test`, no full check chain, no model provider, no dispatcher probe, no app run. No runtime success or failure is claimed.

## Evidence classes used

- **source-verified** — read directly from current `src/` (all matrix rows unless marked otherwise).
- **committed-artifact** — checked-in tests/reference documents cited without executing them (`tests/unit/asset-fixes-infrastructure.test.ts`, `tests/unit/final-assets-infrastructure.test.ts`, `lat.md/*`).
- **runtime-probed** — none.
- **historical** — none relied on for a current claim.

## What was verified (source-verified)

- `gate` is one of 13 `INFRASTRUCTURE_ASSET_KINDS`; `infrastructureDueDay('gate') = 140`; registration 100,000c; repair 15,000c; `INFRASTRUCTURE_SERVICE_DERATES.gate = 0.7`.
- `register_infrastructure_asset` is exposed once, derives id/kind/due day/repair cost, ignores and echoes caller `conditionPct`/`dueDay`/`repairCostCents`, checks cash, posts one ledger pair, and rejects duplicate ids without retaining the posting.
- `addInfrastructureAsset` stamps `registeredYearIndex` and condition; `assertInfrastructureState` bounds condition 0–100, due day 1–365, ≤100 assets, unique ids, real fields and complete inspection/dust/failure dates; it runs from the invariant hub.
- `inspectInfrastructureAsset` uses `min(0.95, ((100−condition)/100)×0.3 + overdue×0.002)` with the `machinery` stream at `infrastructure:<id>`; failure stamps the asset and applies −15 only when newly failed; a pass stamps the inspection date.
- `advanceInfrastructureNight` (called from `automation.ts` on the Night tick) uses `min(0.9, ((100−condition)/100)×0.2 + overdue×0.002)` with `infrastructure-night:<year>:<id>`, applies −15 on failure, and emits `INFRASTRUCTURE_INSPECTION_DUE`/`INFRASTRUCTURE_FAILED`/`INFRASTRUCTURE_FAILED_GATE` once per asset per year with enabling tools.
- `infrastructureBlocksField`/`infrastructureFieldGate` cover only ditch/culvert/lane/field-entrance; a failed gate instead blocks pasture assignment through `failedInfrastructureKinds` and raises theft exposure.
- `THEFT_UPLIFT_BY_ASSET.gate = 0.2` → `theftExposureFactor` → `theftDeterrenceFactor` → `theftNight`, with the catalog theft event reachable.
- Storm damage caps at 40 and flood exposure at 15 (+10 runoff), per event stamps, with protection consumed; both feed the same condition/`failed` book.
- NAV prices the asset once inside the structures bucket from the registration basis, condition and a failed repair-cost write-down, in both bases, with the audit sub-bucket excluded from totals; repair restores it.
- Observation includes `infrastructure.assets`, `assetWatch` gate rows with `affects: ['theft']`, and `get_infrastructure_status` with overdue days, service factor and enabling tools.

## Defects established (see findings-and-fixes.md)

H-01 overdue clock; H-02 storm stamp keyed by catalog event id; M-01 registration cap/field guard; M-02 unread general field derate; M-03 construct completion two-step; L-01 year-blind inspection draw; L-02 storm notice write-down; L-03 committed NAV test drift; L-04 registration description drift.

## What could not be verified

- Any runtime success/failure of a dispatcher path, including the register → inspect → night-fail → repair loop (no probe authorized).
- A fixed-seed 365-day farm run, a second-year run and terminal state.
- Theft frequency/severity and therefore gate profitability.
- Whether the committed tests currently pass (not executed; L-03 is source arithmetic against a committed assertion).

## Queries / commands used

`rg` was unavailable in the shell; the repository grep tool and `grep` were used over `src/`, `tests/` and `lat.md/`. Patterns:

- `failedInfrastructureKinds|failedInfrastructureCount|infrastructureBlocksField|infrastructureFieldGate|fieldInfrastructureServiceFactor|infrastructureServiceFactor|infrastructureKindFactor|infrastructureAssetNavCents|infrastructureAssetNavValueCents|advanceInfrastructureNight|inspectInfrastructureAsset|repairInfrastructureAsset|applyInfrastructureConstruction|applyStructureWeatherDamage|STRUCTURE_DAMAGE_EVENT_IDS|THEFT_UPLIFT_BY_ASSET|theftExposureFactor`
- `structureProvidesService|failedStorageSpoilageFactor|theftNight|failedPerimeterAssetIds|securityStatusView`
- `construct_infrastructure|construct_structure|applyFieldOperationCompletion`
- `lastStormDamageEventId|eventId|EventState`
- `infrastructureServiceFactor` (to prove the lack of readers)
- `MAX_INFRASTRUCTURE_ASSETS`

## Environment limitations

None encountered: every path under the workspace was readable in this run (no EIO).
