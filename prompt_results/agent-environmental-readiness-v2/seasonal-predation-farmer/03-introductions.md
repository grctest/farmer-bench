# Stage 3 - Introductions

`predationIntroductionMultiplier`, disease, and the fox_raid/wildlife event
flags.

## What works

- `predationIntroductionMultiplier` (`predation.ts:1056+`) derives a disease
  introduction multiplier from carcass attractant, disposal method, bedding and
  pest count, and `predationRiskView`/status expose the hygiene drivers.
- `createLivestockSystem` wires the event flags: `wildlife`, `fox_raid`,
  `livestock_disease` and `cooler_failure` are read with `isEventActive`
  (`livestock.ts:377-397`) and passed into the tick (`livestock.ts:526-553`).
- `applyFoxRaid` (`livestock-tick-helpers.ts:32-78`) is a real loss for ranging
  poultry without proofing, with `FOX_RAID`/`PREDATOR_PROOFED` notices, and the
  livestock tick writes the loss down through `herdValueAfterMortality`
  (`livestock.ts:554-570`).
- The catalog has real event probabilities for `wildlife` (0.12), `fox_raid`
  (0.06) and `livestock_disease` (0.05).

## What is broken or missing

1. **Hygiene credit for disease introduction is floored at 1.** The product
   `predationIntroductionMultiplier(herd) * neighbourIntroductionMultiplier(...)`
   is passed into `advanceHerdDisease` (`livestock-tick.ts:1110-1140`), which
   clamps with `Math.max(1, input.introductionMultiplier ?? 1)`
   (`livestock-disease.ts:294`). Clean bedding, zero pests, no carcasses and
   render disposal produce a multiplier below 1, but the clamp discards it:
   hygiene can only ever increase disease risk (up to 2x), never reduce it.
   Severity: Medium.
2. **The event flags are boolean windows, not pressure.** `fox_raid` is a
   1-tick event and applies only to range layers/broilers; `wildlife` has no
   herd-level effect in this path beyond the flag, so the agent cannot tell
   which herd is exposed.
3. **The introduction multiplier is not published per herd**, so the agent
   cannot see the number that the clamp is applied to.

## Fixes

- In `advanceHerdDisease`, clamp only the neighbour-pressure product at 1 and
  apply the hygiene multiplier in `[0.75, 2]` directly:
  `annualRisk * clamp(hygieneMultiplier, 0.75, 2)`.
- Publish the per-herd introduction multiplier and its components.
- Carry the wildlife event into a herd-level exposure (species/housing) rather
  than a farm-wide boolean.
