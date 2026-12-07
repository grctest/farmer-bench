# Stage 5 — Compounding

Does the heat dome interact with other events through a compound factor rather
than being ignored?

## What works

- `compoundEventFactor(activeCount)` (`src/farmbench/engine/events.ts:1442`)
  returns `min(2, 1 + (activeCount - 1) * 0.25)` for more than one active
  hazard, so co-occurrence raises losses up to a 2× ceiling.
- At event creation the factor is computed from
  `activeHazardCount(state) + triggered.length` and stamped on each new event
  (`events.ts:909-915`), and an `EVENT` notice reports it
  (`events.ts:1068-1076`).
- `compoundLossFactor(state)` (`events.ts:1426`) reads the stamped factor back
  for an active event and agronomy applies it in `thermalQuality`
  (`agronomy.ts:2023`). `eventLossCents` (`events-breadth.ts:128`) also accepts
  and caps a `compoundFactor` at 2.

## What is broken or missing for an AI agent

- **Self-compounding from duplicate domes.** Because the dome re-fires nightly
  (Stage 3), a single heat dome stacks with its own earlier instances. Two
  overlapping domes alone give `1 + 0.25 = 1.25×`, and a hot week can reach the
  2× ceiling without any second hazard. The compound model cannot distinguish
  "the same disaster continuing" from "two disasters".
- **Only one factor is read back.** `compoundLossFactor` returns the
  `compoundFactor` of the *first* active event that has one, so different
  overlapping hazards do not compose their own factors; the value is a snapshot
  taken at creation time and goes stale as other events expire.
- **The observation uses a different count.** `projectExternalities`
  (`observe-views.ts:1622`) reports `activeHazardCount` as
  `currentActiveEvents.length + incidents` while `get_disaster_campaign`
  (`registry/events.ts:210`) uses `activeHazardCount(state, …)` with de-duplicated
  keys. The two numbers can disagree.

## Fix

1. Fix the duplicate-dome trigger (Stage 3); then compounding reflects genuinely
   distinct hazards.
2. Recompute `compoundLossFactor` from the live set of active, de-duplicated
   hazards each tick rather than reading a creation-time stamp.
3. Use `activeHazardCount(state)` consistently in `projectExternalities`.
