# 11. Profit, invariants and repeatability

## Scope

Reconcile a fixed-seed 365-day year for fence: registration, inspection and
repair costs against the field access, storage protection, housing, power or
theft loss it prevents. Repeat a second year to prove condition, due day and
failure history persist and `assertStateInvariants` holds. Report technical
support and economic viability separately.

## Verdict

- **Technical support: partial.** The asset, its inspection clock, failure
  state, notices, pasture gate, theft uplift, storm/flood damage and NAV all
  persist and are validated by `assertStateInvariants`. A second year is not
  repeatable as designed because the overdue clock accumulates (FENCE-01), the
  construct path is unreachable from the opening fleet (FENCE-06), and the
  opening fence is a parallel, unlinked book (FENCE-02).
- **Economic result: not viable (source-derived arithmetic; not re-probed).**
  A fence costs 100,000c to register and 15,000c per repair, generates no
  positive service (no field access, storage, housing, power or spoilage
  protection), and reduces expected theft loss by at most ~17.5c/year. The
  rational agent policy is to never register a fence (and to `dispose` one if
  it exists).

## Source-derived economics (seed-independent)

| Line | Cents | Basis |
|---|---:|---|
| Registration cash out | −100,000 | `infrastructureRegistrationCostCents('fence')` (`infrastructure-service.ts` 68–80) |
| Direct repair cash out (per failure) | −15,000 | 15% of registration in `register_infrastructure_asset` (`registry/infrastructure.ts` 238) |
| Inspection cash | 0 | inspection handler posts nothing |
| Theft loss with no fence | −125 expected/yr | 0.05 × 2,500c low-severity base (`events.json` theft `annual_probability:0.05`; `theftNight` 2,500c) |
| Theft loss with a healthy fence | −125 expected/yr | exposure factor 1.0 (`theftExposureFactor`; `THEFT_UPLIFT_BY_ASSET.fence = 0.35`, factor 1.0 when healthy) |
| Theft loss with a failed fence | −142.5 expected/yr | 1.14 exposure (0.35 × (1 − 0.6) = 0.14) × 2,500c × 0.05 |
| **Maximum theft benefit of a fence** | **+17.5/yr** | 0.05 × 2,500c × 0.14 |
| Pasture access benefit | 0 | `validatePastureAssignment` never requires a fence asset to exist; it only refuses when one is failed |
| Field access / storage / housing / power | 0 | fence is not in `DRAINAGE_ASSET_KINDS`, not a structure, not bin/silo/cooler |

Even before counting repair cost, the fence's maximum recurring benefit
(~17.5c/yr) is ~5,700× smaller than the registration outlay (100,000c) and
~857× smaller than one repair (15,000c). A failed fence also blocks pasture
assignment, so the asset is a liability, not an investment.

## Evidence matrix

| Gate | Result | Evidence class | Source |
|---|---|---|---|
| Registration/repair costs | pass | source-verified | 100,000c / 15,000c as above |
| Theft benefit | pass (tiny) | source-verified | `theftExposureFactor`, `THEFT_UPLIFT_BY_ASSET.fence`, `theftNight`; `events.json` theft probability and low severity |
| Field-access benefit | none | source-verified | `infrastructureBlocksField` excludes `fence` (`infrastructure-assets.ts` 1438–1448) |
| Storage/housing/spoilage/power | none | source-verified | no fence consumer in `failedStorageSpoilageFactor`, `barnCapacityLossHead`, `power-system.ts` |
| Persistence across year | pass | source-verified | `extendedSystems.infrastructure.assets`, `conditionPct`, `dueDay`, `failed*`, `lastInspected*`, notice stamps are canonical state |
| Invariants | pass | source-verified | `assertInfrastructureState` in `assertStateInvariants` (`state/invariants.ts` 226); bounds condition/dueDay/failed pairing/ids/≤100 |
| Second-year repeatability | **fail** | source-verified | after an on-time day-140 inspection, `infrastructureOverdueDays` = 1 the next day and 365 at the next year's day 140 (73% Night failure risk) (FENCE-01) |
| Runtime 365-day probe | not performed | — | no operator authorization; no `runtime-probed` claim |
| Economic viability | **negative** | source-derived arithmetic | table above |

## Complete trace

| Link | Current implementation | Evidence class |
|---|---|---|
| Public tool/action | register / inspect / repair / status / protect / dispose | source-verified |
| Exact schema | see stages 1, 5, 7, 8, 10 | source-verified |
| Availability predicate | all operations-phase tools always available; no certification or capacity gate | source-verified |
| Dispatcher | `invokeTool` -> normalize -> validate -> handler | source-verified |
| Handler | `registry/infrastructure.ts` | source-verified |
| Engine mutation | `addInfrastructureAsset`, `inspectInfrastructureAsset`, `advanceInfrastructureNight`, `repairInfrastructureAsset`, `applyInfrastructureConstruction`, `applyStructureWeatherDamage`, `applyFloodAssetExposure` | source-verified |
| Scheduler/Night caller | `createSchedulerSystem` -> `runNightAutomations` -> `advanceInfrastructureNight`; `events` system for storm/flood; `runTick` for invariant check | source-verified |
| Persisted state & invariants | `FarmState.extendedSystems.infrastructure`; `assertInfrastructureState` | source-verified |
| Observation/alert | status tool, `observation.infrastructure`, notices/alerts with `enablingTool` | source-verified |
| Ledger/NAV settlement | 100,000c registration, 15,000c repair, NAV condition/damage write-downs, single pricing path | source-verified |
| Exact source symbols | all symbols cited in stages 1–10 | source-verified |

## Notes

- A second year also carries a latent credit to the theft differential only if
  a `theft` event actually fires (5%/year) and no security control clamps the
  deterrence factor (`theftDeterrenceBreakdown` clamps at 1).
- `derivePowerAvailabilityFactor` has a live consumer
  (`scoring.ts#environmentalQualityBreakdown` `powerContinuityCents`, opt-in via
  `enablePowerAvailabilityBucket`), but it is not a fence path and was not
  credited here.
