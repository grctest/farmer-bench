# Stage 2 - Power availability

Persona move: "the grid is down (or the generator is low) - which of my operations actually stop, and does the engine charge me for it?"

Docs consulted: `lat.md/land-water.md#Farm utilities`, `lat.md/machinery-labor.md#Automation and energy entities`, `lat.md/scoring.md#NAV and outcomes#Optional NAV buckets and settlement posting`, `lat.md/scheduler.md#Capital automation`.

## What works

`powerAvailable` is a real gate, not a notice. Its live callers in `src/farmbench`:

| Caller | What it gates |
|---|---|
| `src/farmbench/engine/automation.ts` (`:574`, `:635`, `:704`, `:768`, `:820`) | Night automation rule/asset execution - an unpowered rule records `power_unavailable` and does not execute |
| `src/farmbench/engine/automation-assets.ts#automationLoadWithinBackup` (`:284-286`), `pausedAutomationAssetsForState` (`:300-314`), `installedSecurityCameras` (`:318-325`) | The paused-asset list and powered camera count |
| `src/farmbench/engine/farm-security.ts` (`:218`, `:467`, `:502`, `:566`, `:574`) | Powered security controls, patrol/alarm readiness, theft deterrence |
| `src/farmbench/engine/herd-work.ts` (`:599`, `:625`) | Vaccine fridge power, so a warm fridge lowers `vaccineEfficacy` |
| `src/farmbench/engine/diversified-enterprises.ts#buildDigester` (`:1140`) | Digester construction refused as `power_unavailable` |
| `src/farmbench/engine/scoring.ts#uptimeConditionAdjustment` (`:1195-1206`) | Stewardship signal (not a NAV sum) |
| `src/farmbench/engine/state/invariants-extra.ts#assertPowerAvailabilityParity` (`:446-463`) | Opt-in producer/consumer parity check |

The paused-asset list is derived from the same gate the Night pass uses, and is published in observation (`observe-views.ts`, `:2912-2915`). That is a genuine state-driven gate with economic consequences (unaexecuted automation, lower theft deterrence, warm vaccine fridge), not a status notice.

## What is broken or missing

1. **Irrigation pumping is not gated by power.** `water-rights.ts` never imports or reads `powerAvailable`, and the shared irrigation order gate checks only failed well/pump assets, not grid supply - `src/farmbench/tools/registry/field-work-irrigation-gates.ts#assertIrrigationOrderGates` (`:41-46`); the pump gate is `src/farmbench/engine/infrastructure-assets.ts#pumpDependentOrdersGate` (`:2674-2707`). An agent can pump and post an electricity debit in the middle of a grid outage (with no generator), which contradicts the physical story the power seam tells.
2. **No electric bill for automation load.** Automation assets carry `powerKw` (`src/farmbench/engine/automation-profiles.ts`, e.g. `auto_feeder` 3 kW at `:61-71`) but the only cash charges are annual maintenance (`src/farmbench/engine/automation-assets.ts#chargeAutomationAnnualMaintenance`, `:440-474`) and outage-night generator fuel. Consuming 3 kW for 365 days posts no per-kWh utility cost, so the "electricity as purchased input" story is absent from the automation loop.
3. **The NAV consequence is opt-in and off by default.** `powerAvailabilityBucketEnabled` returns true only when `runConfig.enablePowerAvailabilityBucket === true` (`src/farmbench/engine/run-config.ts`, `:304-307`), `applyPowerAvailabilityBucket` is a no-op otherwise (`src/farmbench/engine/power-system.ts`, `:217-230`), and `environmentalQualityBreakdown` reads a default of 1 when the factor is absent, producing 0 cents (`src/farmbench/engine/scoring.ts`, `:680-687`). So in default runs an outage is NAV-neutral except through lost automation.
4. **No power seam means "available" with no utility service.** `powerAvailable` returns `true` when `extendedSystems.power` is undefined (`:233-242`). On the opening farm every powered control is considered live with no grid connection, meter or bill.

## Fix

- Add a power check to the irrigation settlement/order gate (`water-rights.ts` completion path and `assertIrrigationOrderGates`): if `!powerAvailable(state)`, refuse or post a `POWER_UNAVAILABLE` notice with `refuel_generator` / `buy_automation` as enabling tools. This makes the electricity cost seam obey the power seam.
- Charge automation load through the utility price authority (or draw down an electricity inventory lot) so kW-hours are actually purchased.
- Decide one default: either make the power-continuity NAV bucket default-on for outages, or stop advertising it as a NAV consequence in docs (currently `ENVIRONMENTAL_QUALITY_PRODUCERS` marks it `optIn: true`, `scoring.ts`, `:536-539`).

## Evidence summary

- Works: `power-system.ts#powerAvailable` -> automation/security/herd-work/digester callers listed above.
- Gap: no `powerAvailable` call in `water-rights.ts` or `field-work-irrigation-gates.ts`; no per-kWh automation charge; NAV bucket behind `runConfig.enablePowerAvailabilityBucket`.
