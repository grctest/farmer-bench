# Stage 6 — Night effect

Question: does `applyAutomationEffect` apply the effect exactly once per night?

## What works

- **source-verified** `executeAutomationAsset` (automation.ts:224-262) calls
  `applyAutomationEffect` exactly once per asset execution, and the Night loop executes each asset at most once (`wornAssets`).
- **source-verified** `applyAutomationEffect` (automation-effects.ts:1002-1048) dispatches to one real writer per `night_effect` kind and returns notes for the two notice-only kinds.
- **source-verified** the effect is applied before wear, and wear is charged only when `didWork` (effect changed state or a non-no-op note fired).

## Gaps

- `didWork` for the two notice-only assets is true whenever their advisory note fires (powered camera, generator with a carried outage) (automation.ts:236-252), so a notice-only effect still consumes one condition point per night. That makes those assets wear for advice that changes no state.
- The effect function is called on the asset even if a previous rule already applied the same effect through a different asset bound to the same enterprise (e.g. two feeders for one herd) - each asset is distinct, so that is arguably correct, but effects are not keyed by target.

## Fix

- Exclude `notice_only` kinds from the wear charge (or give them zero wear in the profile), and key the per-night set by `(kind, linkedId)` if one target should get one effect.
