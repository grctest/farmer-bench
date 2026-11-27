# Stage 2 — Yield and protein setup

The agent needs a season outlook: how much grain the field can make and whether its N plan lands protein in the malting band. `yieldPotential` remains deliberately yield-only; quality enters yield through a separate helper, and the N→protein relationship is published by a live read-only guidance tool.

## What works

- `yieldPotential` (`src/farmbench/engine/yield.ts:14-21`) multiplies catalog max yield × soil-class × planting fitness × seed quality × population; it is wired into harvest settlement through `biologicalYield` (`yield.ts:24-27`), and `crop-completion.ts:1132-1135` records `yieldPotentialPerAcre` and `biologicalYieldPerAcre` on the lot's harvest report. [[lat.md/crops#Yield and harvest]]
- `get_malting_n_guidance` (`tools/registry/observability.ts:849-890`) calls the real `barleyProteinPctFromNitrogen` (`crop-nutrients.ts:105`) for an 11-point response surface, scans rates 0–400 lb/ac for the 9–12.5% band, derives soil N from field state (`kgHaToLbAc`) and reads germination from a real seed-lot record. It is read-only and phase `*`.
- The underlying response surface is a live engine function, not a published-but-uncalled helper (four production callers, see README cross-cutting facts).

## What is broken or missing for an AI agent

- `yieldPotential` itself is not quality-calibrated: the malting premium comes from a separate value factor (`crop-quality.ts:690-701`) whose accepted branch saturates at ~1.08 for every in-band protein, so there is no within-band yield/price gradient for the agent to optimise (F-04). [[lat.md/crops#Yield and harvest]]
- The guidance tool omits the realized harvest test-weight band (`grainTestWeightBand`) and the cash consequence of slipping outside the band; the agent must infer price from separate reads.
- The response surface is provisional (`crop-nutrients.ts:100-104` comment) with no calibration band asserted by validity gates for barley protein.

## How to fix

Add `expectedPriceCentsPerBu` to the guidance payload by combining `grainTestWeightBand` and `maltingBarleyQuality` with `GRADE_DISCOUNTS`/`MALTING_PREMIUM_CENTS_PER_BU`; calibrate a within-band factor instead of a flat 1.08 cap and add a validity band for barley protein.

## Evidence

- `src/farmbench/engine/yield.ts:14-27` (`yieldPotential`, `biologicalYield`), `crop-completion.ts:1132-1135` (harvest report wiring).
- `src/farmbench/tools/registry/observability.ts:875` → `src/farmbench/engine/crop-nutrients.ts:105` (live guidance call chain).
- `src/farmbench/engine/crop-quality.ts:690-701` (malting value-factor cap).
- No runtime probe (F-09). [[lat.md/nutrient-herd-detail#Uptake shapes]]
