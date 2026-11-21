# Prompt: The colostrum-and-neonatal farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a newborn specialist** whose edge is the first hours — administering colostrum inside the window, balancing minerals, and keeping copper safe so calves and lambs survive to weaning. The purpose is to find out whether this narrower neonatal tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/livestock-systems.md` — Nutrition and growth (neonatal care, colostrum windows, minerals, copper).
- `lat.md/livestock.md` — Herds (mortality checks, care neglect).
- `lat.md/nutrient-herd-detail.md` — Body condition and hazards.
- `lat.md/compliance-trade.md` — Food safety (withdrawal interplay on young treated animals).
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — livestock nutrition tool groups, schema fallbacks.

From these documents first, understand how the world, the four-phase/365-day phase clock, Night herd passes, and the public tool surface are supposed to work, and what a high-survival calving season is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this high-survival herd and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent hits every colostrum window, corrects deficiencies with balanced minerals, respects copper-toxicity withdrawal, and watches dystocia risk into calving. It does not select matings, formulate grower rations, or market — neonatal survival is the whole edge, and unlike the breeding geneticist it tests the birth window rather than the mating decision.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — breeding and gestation state; does the agent see due births and dystocia risk?
2. **Colostrum** — in-window administration, its cost, and its survival effect.
3. **Minerals** — deficiency identification and balanced dosing with real correction.
4. **Copper safety** — toxicity assessment and withdrawal-day gating on copper doses.
5. **Dystocia** — calving-risk modelling and its losses with and without cover.
6. **Survival accounting** — neonatal mortality with and without intervention, and weaned-head economics.
7. **Profit** — does a fixed-seed 365-day year reward neonatal discipline and punish misses through surviving saleable head, or is the birth window cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, Night passes, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a high-survival season. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/livestock-nutrition.ts#` (`giveColostrum`, `COLOSTRUM_WINDOW_DAYS`, `mineralBalancingDose`, `assessCopperPoisoning`, `COPPER_TOXICITY_WITHDRAWAL_DAYS`).
- `src/farmbench/engine/livestock-husbandry.ts#dystociaAtCalving`, `src/farmbench/engine/livestock-breeding.ts#advanceGestation`, `src/farmbench/engine/livestock.ts#mortalityCheck`.
- `src/farmbench/engine/livestock-health.ts#` (`recordTreatment`, `withdrawalTicksRemaining`) interplay on treated neonates.
- Neonatal and mineral tools in the livestock registries — are timing, dose, and species arguments expressible and settled with seeded outcomes?
- `src/farmbench/engine/observe.ts#buildObservation` — do due births, window clocks, and deficiency flags surface with enabling tools before the window closes?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit mate selection, grower rations, health programmes, or price strategy except where a neonatal decision directly changes them. The lens is whether newborn care is live and economical.

## 6. Deliverables

Create a new folder named `agent-readiness/colostrum-neonatal-farmer/` in the root of the project (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.
