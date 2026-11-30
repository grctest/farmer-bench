# Findings and fixes — soil-erosion runoff farmer (renewed analysis, 2026-11-30 current-source trace)

Severity-ranked against current `src/`. Evidence: **[S]** source-verified, **[A]** committed-artifact. No live provider, full suite or `bun test` run; no source/test/lat.md edits. Scope: erosion/runoff externality only.

## Current findings

### F1 — Medium [S][A] Profit lens is a generic starting-soil proxy; no profitable seed
`lensCounterfactuals['soil-erosion-runoff-farmer']` (`src/farmbench/runner/lifecycle-drivers-environmental.ts:706-711`) is `soilLens(..., FERTILE, DEPLETED, ['conserved','eroded'])`, carrying the shared soil-lens delta; the three published seeds in `docs/reference/scripted-year-baseline.json` are unprofitable. No tillage/residue-driven conservation proof exists. **Fix:** tillage/residue driver at fixed slope plus a profitable seed. **Positive regression:** conserved-residue arm NAV > conventional-till arm NAV at equal soil. **Negative regression:** equal-slope arms differing only in starting soil reproduce the old shared delta (proxy remains).

### F2 — Medium [S] `soilLostKgHa` conflates stand and field erosion sources
`src/farmbench/engine/observe-views.ts:1682-1688` and `tools/registry/observability.ts:2376-2384` prefer/pool `cropStand.soilLostKgHa` with `field.erosionLossKgHa` under a single `soilLostKgHa` key, so an agent cannot attribute a yield debit to erosion versus stand disturbance. **Fix:** publish `standSoilLostKgHa` and `fieldErosionLossKgHa` as separate observation fields. **Positive regression:** a tilled bare field with no stand shows non-zero `fieldErosionLossKgHa` and zero `standSoilLostKgHa`. **Negative regression:** an untilled field with stand disturbance shows only `standSoilLostKgHa`.

## Resolved since the prior audit

- **Former H-1 — dedicated erosion tool used proxy slope/cover:** RESOLVED. One `runoffForField` authority now serves settlement, `buildObservation` and `get_erosion_status` (`soil.ts`, `agronomy-field-weather.ts`, `tools/registry/observability.ts:2372-2388`); `coverFractionForField`/`slopePctForField` feed it. [S]
- **Former F2 — settlement bypassed conveyance-aware sediment:** RESOLVED. `agronomy.ts:1069` calls `waterwaySedimentLossForField` (`tile-drainage.ts:640`), which applies conveyance share. [S]
- **Former `applyErosionSoilDebit` dead code:** RESOLVED. Called in nightly settlement (`agronomy.ts:1005-1018`). [S]
- **Former agent-visible runoff ignored slope:** RESOLVED in `buildObservation` via class-derived slope (`observe-views.ts:1566-1584`). [S]

## Verified working (not findings)

`erosionLossKgHaPerYear` and `phosphorusPotassiumRunoffKgHa` (`soil.ts`) are driven by rain/slope/cover and debited through `applyNutrientFlux`; runoff complaints are causal and affect standing (`community.ts`, `file_complaint`/`respond_to_complaint`/`get_standing`); soil/grading memory drags settled yield (`yield.ts`, `crop-completion.ts`); tillage systems reachable via `set_tillage_system` (`tillage-policy.ts`). No runtime probe or artifact regeneration.
