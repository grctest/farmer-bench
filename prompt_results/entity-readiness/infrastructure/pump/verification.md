# Verification — pump

## Fixed evidence setup

- Seed: **42**
- Ruleset: **current / standard**
- Opening scenario: **"standard diversified farm"**
- Horizon: **365 days**
- Runtime: **not re-probed** (no operator-authorized dispatcher probe, no test harness, no live model, no `lat` CLI).

## What was verified (source-verified)

- `pump` is a registered kind with due day 110 and bounded invariant state (stage 1).
- Public registration cannot forge a due day; cost is a flat provisional 100,000c.
- Inspection formula, seeded `machinery` stream and stamp updates (stage 2).
- Night risk roll, `−15` loss and failure/due notices with enabling tools (stage 3).
- Failed-pump order gate, stock-water condition gate, scheduler drain-only pause (stage 4).
- Repair/construct idempotency and cash safety (stage 5).
- Stock-water consumption of pump condition; absence of an irrigation condition consumer (stage 6).
- Storm/flood caps, shared condition book, and no failure promotion (stage 7).
- Status tool richness vs. thin observation view (stage 8).
- NAV bucket inclusion and bin/silo spoilage-to-sale path (stage 9).
- Specific non-destructive rejection codes and no condition/cash mint on rejection (stage 10).
- Persisted durability and invariant validation (stage 11).

## What could not be verified

- Actual dispatcher success for any tool path (no probe).
- 365-day terminal state, second-cycle repeatability and harness-fault freedom (no run).
- Economic viability: no fixed-seed pump economics artifact and no runtime.
- Whether `pumpAvailabilityBucket`-style NAV power continuity is credited: it is gated by `runConfig.enablePowerAvailabilityBucket === true` (`run-config.ts:312-316`) and is therefore absent/neutral in a standard run.

## Queries used

- `grep` over `src/farmbench` for: `infrastructureServiceFactor`, `fieldInfrastructureServiceFactor`, `pumpDependentOrdersGate`, `waterSystemStatus`, `failedInfrastructureKinds`, `infrastructureBlocksField`, `applyStructureWeatherDamage`, `applyFloodAssetExposure`, `advanceInfrastructureNight`, `assertInfrastructureState`, `construct_infrastructure`, `\.infrastructureServiceFactor`.
- Direct reads of `infrastructure-assets.ts`, `infrastructure-service.ts`, `power-system.ts`, `water-operations.ts`, `housing.ts`, `market-system.ts`, `scoring.ts`, `scoring-nav-helpers.ts`, `events.ts`, `observe-views.ts`, `scheduler/index.ts`, `registry/infrastructure.ts`, `registry/field-work-irrigation-gates.ts`.

## Evidence-class summary

| Class | Count |
|---|---|
| source-verified | all material claims |
| committed-artifact | 0 |
| runtime-probed | 0 |
| historical | used only to compare prompt notes, never as current status |

## Caveats on prompt premises

- "Current implementation notes" say the infrastructure projection has no `assets` array; it does now (`observe-views.ts:1873`). The note is stale.
- The prompt's claim that `fieldInfrastructureServiceFactor` makes service no longer depend only on tile drainage is only half true: the value is persisted but never read (P-01).

## Enhancement pass

Fixed setup for any future runtime probe: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime not re-probed in this pass.

### Re-verified (source-verified)

- P-01..P-10 were all re-derived at their cited symbols; none was invalidated. Line drift was at most one line (P-06 notices: `3163-3225`).
- P-01: `pumpDependentOrdersGate` reads only `failed` (`infrastructure-assets.ts:2596-2611`); `field.infrastructureServiceFactor` has no consumer beyond its writer (`infrastructure-service.ts:274,279`).
- P-02: `applyPumpDependentOrderExposure` (`infrastructure-assets.ts:2720-2758`) is called at `:3100` and `:3226` but only appends a notice; the scheduler pause path checks only `infrastructureBlocksField` (`scheduler/index.ts:894,1157,1627,1707`).
- P-03: `infrastructureOverdueDays` (`infrastructure-service.ts:107-114`) returns 365 at year 1 day 110 after a year 0 day 110 inspection; it feeds both Night risk (`infrastructure-assets.ts:3111-3115`) and inspection risk (`:889-893`).
- P-04: `structuresWearNight` touches only `state.structures` and manure facilities (`finance/structure-wear-night.ts:24-52`).
- P-05: inspection sets `failed` without a condition loss (`infrastructure-assets.ts:902-913`); Night skips failed (`:3108`) and applies `-15` only at `:3129`.
- P-06: failure notices are re-emitted nightly; only due notices carry `lastDueNoticeYearIndex` (`infrastructure-assets.ts:3134-3146,3187-3223`).
- P-07: `housing.ts:520` returns the action name `repair_infrastructure`; the tool is `repair_infrastructure_asset` (`registry/infrastructure.ts:250-252`) and no alias exists (`enabling-tool-aliases.ts:1-5`).
- P-08: caps remain private (`infrastructure-assets.ts:122,125`); the registration description lists four of thirteen kinds (`registry/infrastructure.ts:121-122`).
- P-09: observation assets are `{id, kind, conditionPct, dueDay, failed}` only (`observe-views.ts:1873-1881`).
- P-10: storm/flood writers never set `failed` (`infrastructure-assets.ts:1321-1329,1776-1786`).

### New

- NEW-01 (Medium): stock water reads every pump farm-wide (`water-operations.ts:269-276`) while the order gate scopes by field (`infrastructure-assets.ts:2592-2611`).

### Not re-verified

- Dispatcher/runtime behaviour of any tool path, the 365-day terminal state and second-cycle repeatability (no authorized probe).
- Pump economics: no fixed-seed artifact exists.

### Queries used

- `grep` over `src/farmbench` for: `pumpDependentOrdersGate`, `applyPumpDependentOrderExposure`, `infrastructureBlocksField`, `failedInfrastructureKinds`, `infrastructureServiceFactor`, `infrastructureOverdueDays`, `STRUCTURE_FAILED_CONDITION_PCT`, `MAX_STORM_STRUCTURE_DAMAGE_PCT`, `MAX_FLOOD_EXPOSURE_DAMAGE_PCT`, `waterSystemStatus`, `repair_infrastructure`.
- Direct reads of `infrastructure-assets.ts`, `infrastructure-service.ts`, `water-operations.ts`, `field-work-irrigation-gates.ts`, `structure-wear-night.ts`, `housing.ts`, `observe-views.ts`, `registry/infrastructure.ts`, `scoring-nav-helpers.ts`, `enabling-tool-aliases.ts`.

### Evidence-class summary

| Class | Count |
|---|---|
| source-verified | all re-verified findings and NEW-01 |
| committed-artifact | 0 |
| runtime-probed | 0 |
| historical | 0 |

Counts: 10 confirmed / 0 corrected / 0 invalidated / 1 new.
