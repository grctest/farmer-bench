# Controlled-drainage retention farmer - verification

## Evidence basis

Static source audit of current `src/farmbench` plus the non-test `lat.md` design docs and the root `README.md`. No app run, no dispatcher probe, no live model provider, no full test suite. Runtime statements are marked "runtime not re-probed".

Fixed setup that would apply to a runtime probe: `--seed 1`, current ruleset, opening scenario "standard diversified farm", horizon 365 days.

## Read

- Prompt: `prompts/environmental-prompts/67-controlled-drainage-retention-farmer.md`.
- Docs: all non-test `lat.md` doc files (plans, deferred, tests and cache excluded) plus `README.md`; drainage and outlet actions are documented in `lat.md/land-water.md:39-45`, `105` (water operations), soil settlement in `lat.md/weather.md:41`, and trafficability in `lat.md/crops.md:11-21`.
- Source: `src/farmbench/engine/water-operations.ts`, `tile-drainage.ts`, `agronomy-field-weather.ts`, `agronomy.ts`, `automation.ts`, `soil.ts`, `observe-views.ts`, `scoring.ts`, `state/water-state.ts`; `src/farmbench/tools/registry/water-operations.ts`, `field-work.ts`, `infrastructure.ts`; `src/farmbench/runner/lifecycle-drivers-environmental.ts`.
- Prior run in the target folder was read and every finding re-checked against current source; line numbers were updated and the resolved retention/outlet items were dropped from the finding list.

## Queries used (grep patterns, scoped to src/farmbench or lat.md)

- `controlledDrainageRetention|effectiveDrainageCoefficientMmPerDay|drainageTrafficabilityGain|tileReopensField`
- `outletControlFactor|outletBlocked|outletSetDay|setDrainageOutlet|setDrainageBlocked|setOutletBlocked`
- `drainageRetentionFactor|tileDrainageForSoilWater|drainageNightEffects|advanceDrainageNight`
- `drainageRetentionReadout|drainage` (scoring)
- `counterfactual` (runner)

## Verified

- `controlledDrainageRetention` is bounded 0.35-0.6 with age, applies only to controlled mode, and reads persisted state (`src/farmbench/engine/water-operations.ts:764-777`).
- The agronomy flux passes the day-grown retention to `tileDrainageForSoilWater` and `updateSoilWithFlux`, which is the sole writer of tile drainage to soil water (`src/farmbench/engine/agronomy-field-weather.ts:308-326`; `src/farmbench/engine/soil.ts:525-560`).
- `outletControlFactor` is called without a day from `effectiveDrainageCoefficientMmPerDay`, freezing retention at 0.35 on the coefficient/trafficability path (`src/farmbench/engine/tile-drainage.ts:8-18`, `185-203`, `368-430`).
- A blocked outlet is a fixed 0.25 derate and is not part of the retention curve (`src/farmbench/engine/tile-drainage.ts:192`; `src/farmbench/engine/water-operations.ts:764-777`).
- The outlet tools mutate state through the registry wrapper, and `setDrainageBlocked` itself does not (`src/farmbench/tools/registry/water-operations.ts:282-335`; `src/farmbench/engine/water-operations.ts:738-761`).
- `outletSetDay` is written only by the free/controlled setter (`src/farmbench/engine/water-operations.ts:698-735`).
- `advanceDrainageNight` calls `drainageNightEffects` without a retention factor (`src/farmbench/engine/automation.ts:287-345`).
- Tile installation debits the ledger `structures` account, and `NavBreakdown` has no drainage bucket (`src/farmbench/tools/registry/field-work.ts:1438-1490`; `src/farmbench/engine/scoring.ts:73-113`, `800-830`).
- The field readout publishes the controlled retention fraction (`src/farmbench/engine/observe-views.ts:637-651`).
- No outlet-management counterfactual lens is committed (`src/farmbench/runner/lifecycle-drivers-environmental.ts:774-1522`).

## Not verified

- No 365-day run, no controlled-vs-open outlet counterfactual, no measured work-window or yield delta.
- Real-world calibration of the 0.35-0.6 retention curve or the 0.25 blocked derate (no provenance is published on either).
- Whether the multiple retention applications (threshold, capacity, gravity drainage) are intended to compound.

## Evidence summary

Outlet management is wired: state mutates, retention reaches the soil-water flux, and the fraction is published. The remaining defects are the flat blocked derate, the frozen coefficient-path retention with multiple application, the retention-blind Night advisory and the missing NAV mark, plus two naming/stamping slips and the absent counterfactual. Verdict: Partial.
