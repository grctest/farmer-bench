# 11. Profit, invariants and repeatability

## Scope

Reconcile a fixed-seed 365-day year for pump: registration, inspection and
repair costs against the field access, storage protection, housing, power or
theft loss it prevents. Repeat a second year to prove condition, due day and
failure history persist and `assertStateInvariants` holds. Report technical
support and economic viability separately.

## Verdict

- **Technical support: partial.** Transaction paths, persistence and invariants
  are wired; the loop is weakened by the overdue clock (PUMP-01), the
  notice-only in-flight irrigation failure (PUMP-02), missing passive decay
  (PUMP-04) and the unreachable construct path (PUMP-06).
- **Economic viability: not viable (source-derived arithmetic; not re-probed).**
  A pump cannot earn anything: with no pump, `infrastructureKindFactor` returns
  1 and all gates pass, so a healthy pump provides **zero** marginal service.
  Every avoided loss the prompt lists belongs to other kinds/entities; the pump
  protects nothing that absence does not already provide.

## Source-derived reconciliation (declared fixture, not executed)

| Item | Cents | Basis |
|---|---|---|
| Registration (`pump`) | −100,000 | `infrastructureRegistrationCostCents('pump')` 100,000 (`infrastructure-service.ts` 69–78) |
| Inspection | 0 | `inspect_infrastructure_asset` charges nothing |
| Direct repair (per failure) | −15,000 | `round(100,000 × 0.15)` (register handler, `registry/infrastructure.ts` 236) |
| Construct repair | −3,000,000 machine (+ cash repair avoided) | `skid_loader` purchase price (`equipment.json`); opening fleet has no construct machine |
| Expected avoided loss from ownership | 0 | absence already yields service factor 1 (`infrastructureKindFactor` 197–206) |
| Storm/flood exposure (owner only) | up to −40% / −15% condition + failure write-down | `applyStructureWeatherDamage` / `applyFloodAssetExposure` |
| Net 365-day expectation | **≤ −100,000** + failure risk | pure liability; rational policy: do not register; dispose an existing pump |

The "field access / storage protection / housing / power / theft" losses the
prompt names are delivered by other assets: `infrastructureBlocksField` only
consumes `ditch/culvert/lane/field_entrance`; `failedStorageSpoilageFactor` only
`grain_bin/silo/flower_cooler`; `barnCapacityLossHead` only `barn`;
`theftExposureFactor` only `fence/gate`; `generatorInfrastructureFactor` only
`generator`. A pump has no such benefit.

## Evidence matrix

| Gate | Result | Evidence class | Source |
|---|---|---|---|
| 365-day technical path | partial | source-verified | register → inspect → fail → repair is wired; overdue arithmetic (PUMP-01) and in-flight irrigation (PUMP-02) are wrong |
| Second-year persistence | partial | source-verified | state persists on `extendedSystems.infrastructure.assets`; the due-day clock does not reset correctly (PUMP-01) |
| `assertStateInvariants` | pass | source-verified | `assertInfrastructureState` in the hub (`state/invariants.ts` 226); checks ids, kind, field, condition, 1–365 due day, ≤100, failure-date pairing |
| Snapshot persistence | pass | source-verified | whole `FarmState` (including `extendedSystems`) is serialized; no field is transient |
| Repeatability (determinism) | pass | source-verified | seeded inspection (`uniform` `machinery` stream) and Night roll (`infrastructure-night:${yearIndex}:${id}`) |
| Economic viability | **fail** | source-derived arithmetic | zero marginal service + 100,000c capex (PUMP-03) |
| Entity-specific loss prevented | **none** | source-verified | only stock water/irrigation gating, not field access/housing/storage/power/theft |

## Complete trace

| Link | Current implementation | Evidence class |
|---|---|---|
| Public tool/action | register / inspect / repair / status / dispose / protect_flood_assets | source-verified |
| Exact schema | as per prior stages; all closed and validated | source-verified |
| Availability predicate | interactive phases; no prerequisite | source-verified |
| Dispatcher | full path validated in prior stages | source-verified |
| Handler | as per prior stages | source-verified |
| Engine mutation | `addInfrastructureAsset`, `inspectInfrastructureAsset`, `advanceInfrastructureNight`, `repairInfrastructureAsset` | source-verified |
| Scheduler/Night caller | `runNightAutomations` → `advanceInfrastructureNight`; scheduler ticket loop | source-verified |
| Persisted state & invariants | asset records survive snapshots; `assertStateInvariants` at Night close | source-verified |
| Observation/alert | status, `assetWatch`, notices | source-verified |
| Ledger/NAV settlement | ledger capex + repair; NAV single pricer; power availability bucket opt-in only | source-verified |
| Exact source symbols | `INFRASTRUCTURE_ASSET_KINDS`, `infrastructureOverdueDays`, `infrastructureAssetNavValueCents`, `assertStateInvariants` | source-verified |

## Notes

- No fixed-seed dispatcher probe was run, so none of the second-year or
  profitability claims are `runtime-probed`.
- Even if the overdue clock (PUMP-01) and in-flight gating (PUMP-02) were fixed,
  the economics stay negative until a pump becomes a real precondition for
  irrigation/stock water (PUMP-03).
- If the design intent is that the `water_system` structure (not the pump
  asset) is the real precondition, the pump asset is redundant and the paid
  registration should be removed or repurposed.

