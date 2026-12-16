# Findings and fixes - vole

## WLD-V1 - Stale sighting reads hidden pressure with an exact published factor (Medium)

- Evidence: hidden pressure stays authoritative once the seam exists; exact `fieldDamageFactor` published (source-verified).
- Fix: `src/farmbench/engine/wildlife.ts` - coarse band + `hidden-pressure` label when stale.
- Regression: positive - stale field shows a band; negative - fresh sighting unchanged.

## WLD-V2 - Payback guard prices the cap (Low)

- Fix: `installWildlifeControl` - expected seasonal pressure instead of the 0.18 cap.
- Regression: positive - low-pressure field refuses baiting; negative - peak-season install passes.

## WLD-V3 - No careful-vs-control proof (High for evidence)

- Fix: paired alfalfa stand with rodent control vs none on the same seed; assert treated quality is higher; negative case asserts deer is not targeted by rodent control.
