# Findings and fixes - rabbit

## WLD-R1 - Stale sighting reads hidden pressure with an exact published factor (Medium)

- Evidence: hidden pressure stays authoritative once the seam exists; exact `fieldDamageFactor` published (source-verified).
- Fix: `src/farmbench/engine/wildlife.ts` - coarse band + `hidden-pressure` label when stale.
- Regression: positive - stale field shows a band; negative - fresh sighting unchanged.

## WLD-R2 - Payback guard prices the cap (Low)

- Fix: `installWildlifeControl` - expected seasonal pressure.
- Regression: positive - low-pressure field refuses repellent; negative - peak-season install passes.

## WLD-R3 - No careful-vs-control proof (High for evidence)

- Fix: paired alfalfa stand with repellent vs none; assert treated quality is higher; negative case asserts `rodent_control` does not target rabbits.
