# Findings and fixes - deer

## WLD-D1 - Stale sighting falls back to hidden pressure and publishes an exact damage factor (Medium)

- Evidence: `src/farmbench/engine/wildlife.ts#wildlifeFieldFactor` and the status/install surface keep using the seeded hidden pressure after observations are stale; the status publishes a precise `fieldDamageFactor` (source-verified).
- Impact: the agent can be shown a suspiciously exact number derived from hidden truth, which leaks the seeded draw.
- Fix: `src/farmbench/engine/wildlife.ts#wildlifeObservation`/status projection - round the published factor to a coarse band (as advice does) and label it `hidden-pressure` when the latest sighting is stale; keep the exact factor internal.
- Regression: positive - a stale field shows a coarse band with a stale flag; negative - a fresh sighting still shows its measured pressure.

## WLD-D2 - Payback guard prices the cap, not realized pressure (Low)

- Evidence: the guard prices `MAX_WILDLIFE_DAMAGE_SHARE` x exposure days (source-verified), which is an upper bound.
- Fix: `src/farmbench/engine/wildlife.ts#installWildlifeControl` - price expected pressure from the seasonal band midpoint, and label it an estimate.
- Regression: positive - a low-pressure field refuses an expensive fence; negative - peak-season installation still passes.

## WLD-D3 - No careful-vs-control damage proof (High for evidence)

- Fix: unit test with two identical corn stands, install a deer fence on one, run the same seed, assert the treated lot's quality/yield is higher and the control is unchanged.
- Regression: positive - fence reduces damage; negative - a netting control does nothing for deer (wrong target).
