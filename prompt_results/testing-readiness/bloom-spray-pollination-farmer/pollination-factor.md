# Pollination factor — bloom-spray pollination farmer

## Verdict

**Guarded.** The yield effect requires real colonies present at bloom, not a contract flag.

## Design intent (lat.md)

`lat.md/crops.md#Planting timing and weather losses` defines bloom windows and pollination sensitivity; `lat.md/enterprise-economics.md#Apiary quality` ties pollination value to real colonies; prompt §3.3 requires the factor to be state-derived.

## Current-source verification

- **source-verified** `bees.ts:574-599` — `pollinationFactor` computes from colony state (population/health/presence) at bloom; `:667` `effectiveHives` caps the count used by the yield path.
- **source-verified** no contract flag or caller argument is consumed by the factor; the contract only governs fee settlement (`bees.ts:1487-1565`).
- **source-verified** `phenology.ts:804` reads a quality-supplied pollination factor, preserving a single value path.

## Observed state changes / rejection codes / score effects

- **source-verified:** zero live hives → factor at the unfilled baseline; live hives at bloom → scaled factor; a forged "pollinated" contract flag has no effect on yield.
- **Rejection codes:** none at factor computation. **Score effect:** yield/NAV follow real colonies only.

## Gap

No functional gap.

## Fix direction (prose only)

None required. Optional: publish the derived factor in the crop observation slice for agent visibility.

**Evidence: source-verified.**
