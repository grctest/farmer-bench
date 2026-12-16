# Findings and fixes - goose

## WLD-G1 - Stale sighting reads hidden pressure with an exact published factor (Medium)

- Evidence: `wildlifeFieldFactor` keeps using seeded hidden pressure after the latest observation is stale; the status surface publishes an exact `fieldDamageFactor` (source-verified).
- Fix: `src/farmbench/engine/wildlife.ts` status projection - publish a coarse band labelled `hidden-pressure` when the sighting is stale, exact only when fresh.
- Regression: positive - stale field shows a band + stale flag; negative - fresh sighting unchanged.

## WLD-G2 - Payback guard prices the 0.18 cap (Low)

- Fix: `installWildlifeControl` - price expected pressure from the seasonal band, not the cap.
- Regression: positive - low-pressure field refuses netting; negative - peak-season install passes.

## WLD-G3 - No careful-vs-control damage proof (High for evidence)

- Fix: paired stand test with netting vs none on the same seed; assert treated lot quality is higher and control unchanged; negative case asserts deer netting targets nothing for crows? (netting targets crow+goose, so use a rabbit target as the negative).
