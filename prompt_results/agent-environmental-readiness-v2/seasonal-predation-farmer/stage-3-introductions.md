# Stage 3 — Introductions

Do `predationIntroductionMultiplier`, disease and the `fox_raid` / `wildlife` event flags actually reach the herd system?

## What works

- **Hygiene/carcasses raise disease introduction.** `predationIntroductionMultiplier(herd)` returns `1 + (90-bedding)/300 + pests*0.01 + uncollected*0.02`, times a disposal-method factor (`src/farmbench/engine/predation.ts#predationIntroductionMultiplier`). It is consumed in `src/farmbench/engine/livestock-tick.ts` as part of `introductionMultiplier: min(2, predationIntroductionMultiplier(herd) * neighbourIntroductionMultiplier(...))` passed to `advanceHerdDisease`, so dirty bedding and carcasses genuinely increase infection pressure on the Night tick.
- **`fox_raid` is wired.** `src/farmbench/engine/livestock.ts` reads `isEventActive(..., 'fox_raid', ...)` and passes `foxRaid` into `advanceHerdForTick`; `applyFoxRaid` (`src/farmbench/engine/livestock-tick-helpers.ts`) then takes a share of head from ranging, non-proofed layer/broiler flocks at night and emits `FOX_RAID` / `PREDATOR_PROOFED` notices.
- **`wildlife` is wired to product yield.** The `wildlife` event flag is passed into the tick and reduces product units by a 0.9 factor (`livestock-tick-helpers.ts`).

## What is broken or missing for an AI agent

- **Two parallel predation models.** The event-driven `fox_raid` path and the opt-in `predation` seam (`advancePredationNight`) are independent. A herd can be protected by the seam and still lose poultry to a fox raid (or vice versa). The agent has no way to know that installing `electric_fence` does not stop a `fox_raid` event; only `predatorProofed` / housing does. (Low.)
- **`fox_raid` only affects poultry on range.** Cattle, sheep, swine and confined poultry are untouched by the event, while the predation seam applies to any registered herd. Species coverage is inconsistent between the two models.
- **`wildlife` does not interact with predation or disease.** Despite the doc framing of "wildlife introductions", the flag only scales product yield; it does not raise predator risk or disease introduction.

## Key references

- `lat.md/events-markets.md#Events`, `lat.md/community-welfare.md`
- `src/farmbench/engine/livestock-tick.ts` (`introductionMultiplier`)
- `src/farmbench/engine/livestock-tick-helpers.ts#applyFoxRaid`
- `src/farmbench/engine/predation.ts#predationIntroductionMultiplier`
