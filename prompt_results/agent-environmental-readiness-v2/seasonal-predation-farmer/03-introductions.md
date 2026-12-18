# Stage 3 - Introductions

`predationIntroductionMultiplier`, disease and the fox_raid/wildlife event flags.

## What works (source-verified)

- `predationIntroductionMultiplier(herd)` is a real input to the Night disease
  hazard: worse bedding, more pests, uncollected carcasses and a poor disposal
  method raise it (`src/farmbench/engine/predation.ts` at ~1054-1073). The
  livestock tick multiplies it by the bounded neighbour pressure and passes it
  as `introductionMultiplier`
  (`src/farmbench/engine/livestock-tick.ts` at ~1150-1166), and
  `advanceHerdDisease` folds `max(1, multiplier)` into the annual risk before
  converting it to a daily hazard
  (`src/farmbench/engine/livestock-disease.ts` at ~288-295).
- Disposal method has both sides wired: it scales predation attractance
  (`DISPOSAL_METHODS[...].predationFactor` in `predationRisk`) and disease
  introduction (`diseaseFactor` in `predationIntroductionMultiplier`), and a
  disposal records the care duty that stops the compounding clock
  (`src/farmbench/engine/predation.ts` at ~746-779).
- `fox_raid` is read as a live event flag and takes real head from ranging
  layers/broilers unless the herd is predator-proofed
  (`src/farmbench/engine/livestock.ts` at ~404-413;
  `src/farmbench/engine/livestock-tick-helpers.ts#applyFoxRaid` at ~33-79).
  The taken head is written down through the herd book-value settlement.
- `wildlife` is a live event flag and cuts product units by 10% while active
  (`src/farmbench/engine/livestock.ts` at ~404-408;
  `src/farmbench/engine/livestock-tick-helpers.ts` at ~559, ~570, ~577).
- `livestock_disease` and `cooler_failure` event flags are read into the tick
  (`src/farmbench/engine/livestock.ts` at ~414-423).

## What is broken or missing for an AI agent

- **The fox-raid event bypasses the predation controls.** `applyFoxRaid` checks
  only `herd.predatorProofed`; it never reads `herd.predation.controls`,
  `assignedGuardianReduction` or `predationRisk`. A herd protected by electric
  fence, trap or guardian dog still takes the full 3% raid
  (`src/farmbench/engine/livestock-tick-helpers.ts` at ~43-63). The same herd
  can also lose head to the separate predation seam in the same Night
  (`src/farmbench/engine/labor-system.ts` at ~539). (Medium, `PF-7`.)
- **`predator_pressure` is a named predator hazard with no effect.** Its only
  source reference is an events-breadth magnitude row; no tick, risk or
  observation reads it (`src/farmbench/catalog/data/events/events.json`;
  `src/farmbench/engine/events-breadth.ts` at ~39). Notices for it point at
  `get_herd_status`.
  (Medium, `PF-8`.)
- **No breakdown explains the multiplier.** The agent sees one number with no
  split between bedding, pests, carcasses and disposal, so it cannot tell which
  remedy matters. (Low; carried from the previous audit.)
- **Housing does not change introduction pressure.** `advanceHerdDisease`
  applies `housingRisk` 0.4 for ranging vs 1 for confined, but the housing
  guide's `diseaseMortalityPerDay` rows are unconsumed (stage 4, `PF-6`).

## Fix

Route the fox-raid take through the predation authority (or apply the same
control/guardian reduction), and wire `predator_pressure` into the risk product
with a bounded band. Publish the introduction multiplier's components in the
herd risk card.

## Verdict

**Functional for disease introduction; the event-to-risk wiring is incomplete.**
