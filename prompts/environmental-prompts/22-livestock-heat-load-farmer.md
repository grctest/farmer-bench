# Prompt: The livestock-heat-load farmer

You are auditing FarmBench for agentic readiness under **one narrow environmental lens: rising tMax and heat load** — the way climbing daily maximum temperatures cut intake, gains, milk and fertility, and how shade, cooling and shelter can mitigate the damage. The purpose is to find out whether this narrower heat-resilience tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/livestock-systems.md` — Nutrition and growth (heat intake factors, thermal bands, rations).
- `lat.md/nutrient-herd-detail.md` — Body condition and hazards (heat fertility, conception, condition drift).
- `lat.md/weather.md` — daily tMax and seasonal heat bands.
- `lat.md/environmental-systems.md` — Worker safety (shelter and shade structures).
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — shelter/cooling and ration tool groups, schema fallbacks.

From these documents first, understand how the world, the four-phase/365-day phase clock, Night herd passes, and the public tool surface are supposed to work, and what a heat-resilient herd is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this heat-resilient herd and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent reads daily tMax, applies heat intake factors to rations, deploys shelter and cooling to cut thermal load, and protects conception during hot spells while tracking gains and milk. It does not run breeding programmes, health campaigns, crop irrigation, or price strategy — heat mitigation is the whole edge.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — daily tMax, thermal bands, herd status, ration scores and shelter inventory; does the agent see heat pressure versus cooling capacity?
2. **Thermal band detection** — `thermalBandsForDay`, `heatIntakeFactor` band thresholds, and when tMax crosses into heat stress.
3. **Intake and ration response** — heat-adjusted intake cuts and the gain and milk math that follows from them.
4. **Shelter mitigation** — `shelterThermalRelief`, `mitigateThermalLoad`, and whether shade/cooling actions actually mutate herd state.
5. **Fertility** — `heatFertilityFactor`, `conceptionProbability`, and whether ambient heat reaches the nightly reproduction pass.
6. **Hazards** — condition drift and heat-hazard triggers, and whether warnings precede losses.
7. **Profit** — does a fixed-seed 365-day year reward heat mitigation and punish unmitigated heat through lost gains, milk and calves, or is cooling cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, Night passes, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a heat-resilient herd. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/livestock-ration.ts#` (`heatIntakeFactor`, `thermalBandsForDay`, `shelterThermalRelief`, `mitigateThermalLoad`, `heatFertilityFactor`, `conceptionProbability`).
- `src/farmbench/engine/livestock-tick.ts` — thermal wiring: does the nightly tick pass tMax into ration intake, gain, and mitigation, and actually apply them?
- `src/farmbench/engine/advanced-reproduction.ts#advanceReproductionNight` — check whether `tMaxC` (ambient heat) is passed into conception at all; a likely dead path.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — do tMax thermal bands, heat intake penalties and shelter/cooling tools surface with enabling tools before heat losses land?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit cold-winter rationing, newborn protection, pasture rotation, or marketing except where a heat decision directly changes them. The lens is whether heat-load mitigation is live and consequential.

## 6. Deliverables

Create a new folder named `prompt_results/agent-environmental-readiness-v2/livestock-heat-load-farmer/` under `prompt_results/` (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.

## Current implementation notes (post-remediation)

Symbols below were verified in current `src/`; changed files follow the remediation inventory.

- New or renamed symbols: `src/farmbench/engine/livestock-breeding.ts#thiConceptionPenalty`, `src/farmbench/engine/livestock-breeding.ts#gestationLossProbability`, `src/farmbench/engine/livestock-constants.ts#WELFARE_MINIMUM_STANDARD`.
- Relevant changed files: `src/farmbench/engine/livestock-breeding.ts`, `src/farmbench/engine/livestock-ration.ts`, `src/farmbench/engine/livestock-husbandry.ts`, `src/farmbench/engine/calibrated-livestock.ts`.
- Resolved since the matching audit: the breeding-tool weather item is resolved: tool and night path share regime-aware weather; the suspected dead reproduction path never reproduced.
- Remaining high-priority caveat: [High] unmanaged layer flocks pay the heat-intake penalty twice, and the heat-fertility authorities still disagree across reproduction paths.
- Matching audit re-read: `prompt_results/agent-environmental-readiness-v2/livestock-heat-load-farmer/findings-and-fixes.md`.
