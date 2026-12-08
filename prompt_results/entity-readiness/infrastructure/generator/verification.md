# Verification — generator

## Fixed evidence setup

- Seed: **42**
- Ruleset: **current / standard**
- Opening scenario: **"standard diversified farm"**
- Horizon: **365 days**
- Runtime: **not re-probed** (no authorized dispatcher probe, no test harness, no live model, no `lat` CLI).

## What was verified (source-verified)

- `generator` kind, due day 100, bounded invariant state, and registration installing 20 kW/100 L (stage 1).
- Inspection formula/stream and stamp updates; Night risk roll and `−15` loss (stage 2).
- Night failure/due notices, `advancePowerNight`, 0.05 L/kW-night burn, exhaustion notice and low-reserve alert (stage 3).
- `powerAvailable`/`generatorUsable` as real execution gates for automation (stage 4).
- Repair/construct idempotency and cash safety; repair-then-refuel recovery (stage 5).
- Generator condition consumed by the power seam (stage 6).
- Weather damage feeding the same condition book and disabling power below 20 (stage 7).
- Status/observation/power status and reserve alert (stage 8).
- NAV asset bucket and the conditional power-continuity bucket (stage 9).
- Specific non-destructive failures and no condition/cash mint on rejection (stage 10).
- Persisted durability and invariant validation (stage 11).

## What could not be verified

- Actual dispatcher success for any tool path (no probe).
- A 365-day run to terminal state, second-cycle repeatability, harness-fault freedom (no run).
- Economic viability: no fixed-seed generator economics artifact.
- Grid-outage arrival and fuel-endurance in a live season (source only).

## Queries used

- `grep` over `src/farmbench` for: `lowGeneratorReserveAlert`, `refuel_generator`, `generatorBurnForNight`, `installGenerator`, `powerAvailabilityBucketEnabled`, `generatorInfrastructureFactor`, `generatorUsable`, `powerAvailable`, `advancePowerNight`, `infrastructureServiceFactor`, `failedInfrastructureKinds`, `assertInfrastructureState`.
- Direct reads of `power-system.ts`, `infrastructure-assets.ts`, `infrastructure-service.ts`, `automation.ts`, `automation-assets.ts`, `automation-profiles.ts`, `run-config.ts`, `events.ts`, `observe-views.ts`, `scoring.ts`, `scoring-nav-helpers.ts`, `structure-wear-night.ts`, `housing.ts`, `registry/infrastructure.ts`, `registry-work-orders.ts`.

## Evidence-class summary

| Class | Count |
|---|---|
| source-verified | all material claims |
| committed-artifact | 0 |
| runtime-probed | 0 |
| historical | used only to compare prompt notes, never as current status |

## Enhancement pass

Re-verified all nine findings against current source (no bash, no harness, no lat CLI;
runtime not re-probed).

- **Re-verified in source:** G-01 (`power-system.ts:98-99,456-500`;
  `registry/infrastructure.ts:178-185`; `automation-assets.ts:231-237`;
  `automation-profiles.ts:148-152`; `infrastructure-service.ts:93`), G-02
  (`infrastructure-service.ts:103-115`), G-03 (`power-system.ts:120-152,215-224`), G-04
  (`structure-wear-night.ts:24-52`), G-05 (`infrastructure-assets.ts:902-913,3108,3123-3130`),
  G-06 (`registry/infrastructure.ts:370-415`; `observe-views.ts:1873-1881`), G-07
  (`power-system.ts:198-211`; `run-config.ts:311-316`), G-08
  (`infrastructure-assets.ts:122,125`), G-09 (`infrastructure-assets.ts:3134-3146,3163-3225`).
- **Could not be re-verified:** dispatcher success, 365-day terminal state, second-cycle
  repeatability, generator economics and live outage/fuel endurance (unchanged; no probe
  authorized).
- **Queries used:** Grep for `installGenerator`, `generatorInfrastructureFactor`,
  `infrastructureOverdueFactor|infrastructureOverdueDays`, `powerAvailabilityBucketEnabled`,
  `applyPowerAvailabilityBucket`, `infrastructureServiceFactor`; direct reads of
  `power-system.ts`, `structure-wear-night.ts`, `infrastructure-assets.ts`,
  `infrastructure-service.ts`, `registry/infrastructure.ts`, `run-config.ts`,
  `automation-assets.ts`, `automation-profiles.ts`, `observe-views.ts`.
- **Evidence-class summary:** source-verified 9; committed-artifact 0; runtime-probed 0;
  historical 0. Dispositions: confirmed 9, corrected 0, invalidated 0, new 0.
- **Cross-report collision:** G-02 and gate F-03 are the same `infrastructureOverdueDays`
  defect; fix the shared helper once.

## Caveats on prompt premises

- `get_infrastructure_status` does **not** expose generator fuel (G-06).
- The prompt's "no producer" note for `availabilityFactor` is stale in one direction: a producer exists but is opt-in (G-07).
- The prompt's note that the infrastructure projection has no `assets` array is stale (`observe-views.ts:1873`).
