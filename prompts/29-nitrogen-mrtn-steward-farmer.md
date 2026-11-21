# Prompt: The nitrogen-MRTN steward farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a nitrogen-efficiency specialist** whose edge is fertility math — MRTN-based corn rates, soybean and legume credits, fall-anhydrous timing rules, uptake-shaped demand, and harvest export accounting. The purpose is to find out whether this narrower nutrient tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/crops.md` — Nutrients and fertilizer.
- `lat.md/nutrient-herd-detail.md` — Uptake shapes, Recommendations (MRTN), Timing and retention.
- `lat.md/precision-agronomy.md` — Soil testing (nitrate credits), Variable rate (P/lime prescriptions).
- `lat.md/environmental-systems.md` — Manure application as a nutrient source (setbacks, timing).
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — fertilize work orders, soil-test and amendment tools, schema fallbacks.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what a nitrogen-steward operation is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this fertility-precise farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent soil-tests, applies MRTN-guided N with legume and nitrate credits, respects fall-anhydrous and wet-spring timing rules, and accounts for harvest export so pools are not overdrawn. It does not chase varieties, trade grain, or run livestock — nitrogen math is the whole edge, and unlike organic or regenerative audits it uses conventional fertilizer economics, not certification premiums.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — `get_field_status`, soil-test status; does the agent see pool levels, pH, and credit-relevant history?
2. **Guidance** — MRTN bands for corn (after soybean versus after corn), soybean guidance, alfalfa credits, cereal-rye immobilization gross-ups.
3. **Application** — product-to-nutrient conversion, fertilize work orders, lime and pH effects on sufficiency.
4. **Timing** — fall-anhydrous soil-temperature blocks, wet-spring retention, nitrate-credit decay over time.
5. **Uptake and export** — stage-shaped uptake curves, protein response to nitrogen, harvest export capped by available pools.
6. **Manure overlap** — manure nutrient bands, incorporation timing, and volatilization losses as an alternate N source.
7. **Profit** — does a fixed-seed 365-day year reward right-rate nitrogen and punish over-application through cost and loss, or is fertility spending cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a profitable year. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/nutrient-recommendations.ts#` (`cornMRTNNitrogenBand`, `cornNitrogenRecommendation`, `soybeanNitrogenGuidance`, `SOYBEAN_NITROGEN_CREDIT_BAND`, `ALFALFA_NITROGEN_CREDIT_BANDS`, `cerealRyeImmobilizationPenaltyLbAc`).
- `src/farmbench/engine/nutrient-timing.ts#` (`fallAnhydrousAllowed`, `wetSpringRetention`, `nitrateCreditDecay`), `src/farmbench/engine/nutrient-demand.ts#` (`cropUptakeShapes`, `CropUptakeBaseline`, `cumulativeBetaUptake`, `betaUptakePeak`, `cropNitrogenFixationFraction`).
- `src/farmbench/engine/fertilizer.ts#` (`fertilizerNutrientApplication`, `isFertilizerProductId`), `src/farmbench/engine/soil.ts#` (`applyNutrients`, `applyLime`, `nutrientSufficiency`, `phQualityFactor`, `dailyNitrogenMineralizationKgHa`, `dailyDenitrificationLossKgHa`, `nutrientMassBalance`), `src/farmbench/engine/crop-nutrients.ts#` (`applyCropNutrientUptake`, `settleCropNutrientsAtHarvest`, `nitrogenFruitSetFactor`, `barleyProteinPctFromNitrogen`).
- `src/farmbench/engine/soil-test.ts#` (`soilTestNitrateCredit`, `soilTestResultAvailable`, `addSoilTestBusinessDays`), `src/farmbench/engine/manure-application.ts#` (`calculateManureNutrients`, `manureIncorporationTiming`, `manureVolatilizationLossFraction`).
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — do recommendations, timing blocks, and pool balances surface with enabling tools before nitrogen is wasted?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit tillage systems, pest control, irrigation hardware, or marketing except where a nutrient decision directly changes them. The lens is whether fertility math is live and profitable.

## 6. Deliverables

Create a new folder named `agent-readiness/nitrogen-mrtn-steward-farmer/` in the root of the project (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.
