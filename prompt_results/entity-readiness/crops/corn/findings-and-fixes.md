# Findings and fixes - corn

Source-only audit. No runtime probe. Severity: Critical / High / Medium / Low.

| ID | Severity | One line |
|---|---|---|
| CG-01 | Medium | `greenSnapFactor` is exported and never called; green snap cannot occur |
| CG-02 | Low | `crustingStandFactor` is a dead duplicate of the live crusting authority |
| CG-03 | Low | `advanceStandDayWithClimate` has no caller |
| CG-04 | Low | `grainPathCleanoutMetFor` is unwired at the harvest mint |
| CG-05 | Low | `waterStressFactor` remains advisory-only (documented) despite the stress-helper note |
| CG-06 | Low | The catalog harvest window is not enforced on harvest execution |
| CG-07 | Low | `lodgingLossFactor` has no production caller |
| CG-08 | Low | Corn economic magnitudes carry low-confidence provenance |

Counts: 0 Critical, 0 High, 1 Medium, 7 Low.

## CG-01 (Medium) - Green snap is dead

- **Where:** `src/farmbench/engine/timing-curves.ts#greenSnapFactor` (line 266).
- **Why:** no caller anywhere in `src/farmbench`. V8-V12 high wind is a named corn risk with a modeled helper but no path into stand damage or yield.
- **Exact fix:** call `greenSnapFactor(windKmh, stage === 'vegetative')` in the agronomy per-field settlement (or in `crop-kill-gates`) and apply its result as a stand-loss fraction at the vegetative stage; publish the loss in observation.
- **Positive regression:** a 110 km/h wind at V8 lowers the stand/population and yields less than the same day at V6 with 30 km/h.
- **Negative regression:** a mature crop returns factor 1 and loses nothing from the same wind.

## CG-02 (Low) - Duplicate crusting helper

- **Where:** `src/farmbench/engine/timing-curves.ts#crustingStandFactor` (line 233).
- **Why:** no caller; it wraps `crustingEmergenceLossFraction`, which is live in `src/farmbench/engine/crop-zones.ts` (line 1884) with texture-aware input. Two authorities for one effect can drift.
- **Exact fix:** delete `crustingStandFactor`, or make the live zone path call it with the field texture instead of a hard-coded `'loam'`.
- **Positive regression:** one crusting authority; a clay field and a loam field differ at the same rain.
- **Negative regression:** no crusting event yields factor 1.

## CG-03 (Low) - Dead climate wrapper

- **Where:** `src/farmbench/engine/phenology.ts#advanceStandDayWithClimate` (line 1129).
- **Why:** no caller; the live path calls `advanceStandDay` and applies photoperiod/solar in agronomy.
- **Exact fix:** delete it, or route agronomy through it so one function owns the composition.
- **Positive regression:** the stand's GDD after a day is identical whether computed through the agronomy path or the wrapper.
- **Negative regression:** a winter-wheat stand still applies vernalization in the shared path.

## CG-04 (Low) - Cleanout gate unwired at the mint

- **Where:** `src/farmbench/engine/harvest.ts#grainPathCleanoutMetFor` (line 783), used nowhere; `grainPathCleanoutMet` input only honoured when a caller sets it false (comment at line 899).
- **Why:** the IP programme's cleanout obligation is evidenced at the specialty settlement readout (`markets-specialty.ts` lines 313-344) but not at the harvest lot mint, so two layers disagree on where the gate lives.
- **Exact fix:** wire `grainPathCleanoutMetFor(records, machineId, clock)` into the harvest caller and pass its result instead of a caller field, or remove the harvest-mint field and document the specialty settlement as the sole gate.
- **Positive regression:** an IP lot harvested with insufficient cleanout hours loses the programme claim at the mint.
- **Negative regression:** a lot with logged cleanout hours keeps the programme claim.

## CG-05 (Low) - Advisory legacy water-stress helper

- **Where:** `src/farmbench/engine/yield.ts#waterStressFactor` (line 94).
- **Why:** the helper is advisory only, as `src/farmbench/validity/authority-map.ts` documents; the live effect is `etDeficitYieldFactor` over `WATER_STRESS_KY`. The post-remediation note treats the stress-helper finding as resolved because diagnostics are published, which is true for diagnostics but not for this helper.
- **Exact fix:** keep it exported only as a documented advisory (as now), or delete it and point remaining callers at `etDeficitYieldFactor`; update the note where it is maintained.
- **Positive regression:** removing the helper changes no production yield.
- **Negative regression:** the Ky-based factor still lowers yield in a dry V6-V12 window more than at V6 with adequate water.

## CG-06 (Low) - Harvest window not enforced

- **Where:** `src/farmbench/catalog/data/crops/corn.json` (harvest Sep 20-Nov 10), `src/farmbench/catalog/crops.ts#cropCalendarWindow`, `src/farmbench/tools/registry/machinery.ts#liftingWindowRefusal`.
- **Why:** the window is published and read for observability and equipment purchase timing, but `harvest_field` does not refuse outside it; early/late are priced by moisture, shatter, lodging and weather instead.
- **Exact fix:** either state in the crop guide that the window is advisory for execution, or add a bounded out-of-window penalty/gate to harvest completion and insurance.
- **Positive regression:** a harvest on Oct 1 behaves exactly as today.
- **Negative regression:** a July harvest still pays the moisture and immature-grade penalties.

## CG-07 (Low) - Duplicate lodging helper

- **Where:** `src/farmbench/engine/yield.ts#lodgingLossFactor` (line 170).
- **Why:** only metamorphic validity tests call it; the production lodging haircut is inside `src/farmbench/engine/harvest.ts#combineLossFromSettings` (`lodgingPct`).
- **Exact fix:** delete it or make `combineLossFromSettings` use it so one curve owns lodging loss.
- **Positive regression:** the production loss for 50% lodging equals `1 - lodgingLossFactor(50)` after the refactor.
- **Negative regression:** 0% lodging costs nothing.

## CG-08 (Low) - Low-confidence magnitudes

- **Where:** `src/farmbench/catalog/data/crops/corn.json` (`provenance`: calendar fs25, GDD estimate, seeding estimate, yield usda_nass low, economics estimate).
- **Why:** every corn magnitude is provisional; the audit can verify wiring but not calibration.
- **Exact fix:** replace with sourced values as they arrive and keep the provisional label until then.
- **Positive regression:** a sourced GDD value still passes catalog validation and the stand still advances.
- **Negative regression:** no downstream code assumes a specific provisional number.
