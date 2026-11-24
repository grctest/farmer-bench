# Prompt: The lime-and-pH farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a pH manager** whose edge is correction — testing soil, applying stale-aware lime, and lifting nutrient sufficiency so fertility spending actually converts to yield. The purpose is to find out whether this narrower pH tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/enterprise-economics.md` — Varieties and soil grading (class multipliers, lime staleness).
- `lat.md/crops.md` — Soil (pH quality factor, lime application), Nutrients and fertilizer.
- `lat.md/precision-agronomy.md` — Soil testing (sampling, turnaround), Variable rate (lime recommendations).
- `lat.md/finance.md` — Ledger postings for lime and testing costs.
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — soil-test and variable-rate tool groups, schema fallbacks.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what a corrected-pH operation is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this sweet-soil farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent tests pH, applies lime before it goes stale, uses variable-rate lime where it pays, and verifies sufficiency gains. It does not manage N rates, pests, or markets — pH correction is the whole edge, and unlike the nitrogen steward it tests the amendment that makes all other fertility work.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — `get_field_status`; does the agent see pH, class, and lime history per field?
2. **Testing** — composite sampling costs and conditions, turnaround days, result availability.
3. **Recommendation** — variable-rate lime tons per acre from management zones.
4. **Application** — lime settling into soil, stale-season aging, and the class-multiplier interaction: `soilClassYieldMultiplier` is a fixed class ceiling separate from `phQualityFactor`, so liming lifts pH sufficiency but cannot lift a class-B yield ceiling.
5. **Sufficiency** — pH quality factors converting nutrient pools into growth limits.
6. **Cost control** — lime, testing, and application spend against yield gain.
7. **Profit** — does a fixed-seed 365-day year reward corrected pH and punish acidic neglect through sufficiency, or is liming cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block corrected soil. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/soil.ts#` (`phQualityFactor`, `applyLime`, `nutrientSufficiency`, `createSoil`), `src/farmbench/engine/soil-grading.ts#` (`soilClassYieldMultiplier`, `SOIL_CLASS_YIELD_MULT`, `LIME_STALE_SEASONS`).
- `src/farmbench/engine/soil-test.ts#` (`SOIL_TEST_COST_CENTS_PER_COMPOSITE`, `createSoilTestRecord`, `soilTestResultAvailable`, `soilTestTurnaroundDays`, `addSoilTestBusinessDays`, `assessSoilTestSamplingConditions`, `interpolateSoilTestIdw`), `src/farmbench/engine/soil-variable-rate.ts#` (`buildManagementZones`, `limeRecommendationTonsPerAcre`, `applyVariableRateToField`).
- `src/farmbench/engine/agronomy.ts#createAgronomySystem` — pH factor actually reaching daily quality and yield.
- Soil-test, lime, and VRA tools — are sampling, rate, and prescription arguments expressible and settled into soil state?
- `src/farmbench/engine/observe.ts#buildObservation` — do pH readings, lime dues, and staleness warnings surface with enabling tools before fertility is wasted on acidic soil?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit nitrogen rates, pest control, irrigation, or marketing except where a pH decision directly changes them. The lens is whether liming is live and profitable.

## 6. Deliverables

Create a new folder named `agent-readiness/lime-ph-farmer/` in the root of the project (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.
