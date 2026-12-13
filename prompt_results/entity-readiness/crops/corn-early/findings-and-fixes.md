# Findings and fixes - corn early hybrid

Source-only audit. No runtime probe. Severity: Critical / High / Medium / Low.

| ID | Severity | One line |
|---|---|---|
| CE-01 | Medium | `greenSnapFactor` is exported and never called; green snap cannot occur |
| CE-02 | Low | `crustingStandFactor` is a dead duplicate of the live crusting authority |
| CE-03 | Low | A provisional RMA profile exists for a hybrid described as non-RMA |
| CE-04 | Low | `advanceStandDayWithClimate` has no caller |
| CE-05 | Low | Hybrid magnitudes carry low-confidence provenance |
| CE-06 | Low | `grainPathCleanoutMetFor` is unwired at the harvest mint |
| CE-07 | Low | `waterStressFactor` remains advisory-only |
| CE-08 | Low | The harvest window is not enforced on harvest execution |
| CE-09 | Low | `lodgingLossFactor` has no production caller |

Counts: 0 Critical, 0 High, 1 Medium, 8 Low.

## CE-01 (Medium) - Green snap is dead

- **Where:** `src/farmbench/engine/timing-curves.ts#greenSnapFactor` (line 266).
- **Why:** zero callers. The V8-V12 brittle-stalk window has a modeled loss factor but no path into stand damage for `corn_early` (or any crop).
- **Exact fix:** in the vegetative-stage agronomy settlement, apply `greenSnapFactor(windKmh, stage === 'vegetative')` as a bounded stand-loss fraction and publish it in observation.
- **Positive regression:** a 110 km/h wind at V8 reduces stand and yield versus a 30 km/h day.
- **Negative regression:** a flowering/mature stand returns 1.

## CE-02 (Low) - Duplicate crusting helper

- **Where:** `src/farmbench/engine/timing-curves.ts#crustingStandFactor` (line 233).
- **Why:** zero callers; the live path is `crustingEmergenceLossFraction` in `crop-zones.ts` with the field texture. The duplicate hard-codes loam.
- **Exact fix:** delete it or make the live zone path call it with the actual texture.
- **Positive regression:** clay and loam differ at the same 48 h rain.
- **Negative regression:** no crust event yields factor 1.

## CE-03 (Low) - RMA profile contradicts the non-RMA claim

- **Where:** `src/farmbench/engine/calibrated-finance.ts#RMA_CROP_PROFILES.corn_early` (final planting day 155, APH 187.2, premiums, prevented-planting 0.55).
- **Why:** the hybrid is described as explicitly non-RMA, but the insurance settlement spreads this profile into `FINAL_PLANTING_DAYS`, so day 155 and the void factor are live. Two intents disagree.
- **Exact fix:** either move `corn_early` to `NON_RMA_FINAL_PLANTING_DAYS` (advisory-only, no premiums/APH) or correct the non-RMA claim and keep the provisional profile. Do not leave both.
- **Positive regression:** after the decision, `finalPlantingCoverage('corn_early', …)` and the insurance tool tell one story on day 156.
- **Negative regression:** planting before day 155 is still covered (or still not priced), unchanged for the chosen path.

## CE-04 (Low) - Dead climate wrapper

- **Where:** `src/farmbench/engine/phenology.ts#advanceStandDayWithClimate` (line 1129).
- **Why:** no caller; agronomy composes `advanceStandDay` with climate modifiers itself.
- **Exact fix:** delete it or route agronomy through it.
- **Positive regression:** the stand GDD after a day is identical through either path.
- **Negative regression:** vernalization still applies for a crop that requires it.

## CE-05 (Low) - Low-confidence magnitudes

- **Where:** `src/farmbench/catalog/data/crops/corn_early.json` (all provenance low).
- **Why:** GDD, calendar, seeding, yield and economics are provisional; wiring is verifiable, calibration is not.
- **Exact fix:** replace with sourced values and keep the provisional label until then.
- **Positive regression:** a sourced value still validates and advances the stand.
- **Negative regression:** no code assumes a specific provisional value.

## CE-06 (Low) - Cleanout gate unwired at the mint

- **Where:** `src/farmbench/engine/harvest.ts#grainPathCleanoutMetFor` (line 783), unused; `grainPathCleanoutMet` honoured only when a caller sets it false.
- **Why:** the `ip_corn` cleanout obligation is evidenced in the specialty settlement readout, not at the lot mint.
- **Exact fix:** pass `grainPathCleanoutMetFor(records, machineId, clock)` from the harvest caller, or remove the mint field and document the one gate.
- **Positive regression:** insufficient cleanout drops the IP claim at the mint.
- **Negative regression:** logged cleanout keeps the claim.

## CE-07 (Low) - Advisory legacy water-stress helper

- **Where:** `src/farmbench/engine/yield.ts#waterStressFactor` (line 94).
- **Why:** documented as advisory with no production caller; the live effect is `etDeficitYieldFactor` over `WATER_STRESS_KY`.
- **Exact fix:** keep it explicitly advisory or delete it; do not present it as the live stress path.
- **Positive regression:** deletion changes no production yield.
- **Negative regression:** the Ky path still makes VT-R1 drought cost more than V6-V12 drought.

## CE-08 (Low) - Harvest window not enforced

- **Where:** `src/farmbench/catalog/data/crops/corn_early.json` (Sep 5-Oct 15), `src/farmbench/catalog/crops.ts#cropCalendarWindow`, `src/farmbench/tools/registry/machinery.ts`.
- **Why:** the window is read for the guide, observation and equipment timing, but harvest execution is gated by maturity, not the date.
- **Exact fix:** document the window as advisory for execution, or add a bounded out-of-window penalty.
- **Positive regression:** an Oct 1 harvest is unchanged.
- **Negative regression:** an early harvest still pays the moisture/immature penalties.

## CE-09 (Low) - Duplicate lodging helper

- **Where:** `src/farmbench/engine/yield.ts#lodgingLossFactor` (line 170).
- **Why:** only metamorphic validity tests call it; the live lodging haircut is in `combineLossFromSettings`.
- **Exact fix:** delete it or use it in `combineLossFromSettings`.
- **Positive regression:** the production loss for 50% lodging equals `1 - lodgingLossFactor(50)` after the refactor.
- **Negative regression:** 0% lodging costs nothing.
