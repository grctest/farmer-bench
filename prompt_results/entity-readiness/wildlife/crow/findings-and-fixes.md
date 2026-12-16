# Findings and fixes - crow

## WLD-C1 - Stale sighting reads hidden pressure with an exact published factor (Medium)

- Evidence: hidden seeded pressure stays authoritative once the seam exists; the status publishes an exact `fieldDamageFactor` (source-verified).
- Fix: `src/farmbench/engine/wildlife.ts` - coarse band + `hidden-pressure` label when stale; exact only when fresh.
- Regression: positive - stale field shows a band; negative - fresh sighting unchanged.

## WLD-C2 - Payback guard prices the cap (Low)

- Fix: `installWildlifeControl` - use expected seasonal pressure.
- Regression: positive - low-pressure field refuses netting; negative - peak-season install passes.

## WLD-C3 - No careful-vs-control proof (High for evidence)

- Fix: paired sunflower/corn stand test with netting vs none; assert treated lot quality is higher; negative case uses deer as a non-target for netting.
