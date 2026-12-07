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
