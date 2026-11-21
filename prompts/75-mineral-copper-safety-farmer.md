# Prompt: The mineral-and-copper-safety farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a trace-mineral balancer** whose edge is precision dosing — correcting deficiencies with balanced minerals while respecting copper-toxicity limits and withdrawal days. The purpose is to find out whether this narrower mineral tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/livestock-systems.md` — Nutrition and growth (minerals, deficiencies, copper poisoning, withdrawal).
- `lat.md/nutrient-herd-detail.md` — Body condition and hazards (condition drift, feed hazards).
- `lat.md/compliance-trade.md` — Food safety (withdrawal gates, residue interplay).
- `lat.md/finance.md` — Ledger postings for mineral purchases and treatment costs.
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — livestock nutrition tool groups, schema fallbacks.

From these documents first, understand how the world, the four-phase/365-day phase clock, Night herd passes, and the public tool surface are supposed to work, and what a mineral-balanced herd is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this deficiency-free herd and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent identifies deficiencies, doses balanced minerals, assesses copper risk before supplementing, and honours withdrawal days after copper. It does not formulate energy rations, breed, or market — mineral balance is the whole edge, and unlike the ration nutritionist it tests the micro-nutrient path rather than the energy/protein mix.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — deficiency signals and condition drift; does the agent see what is missing?
2. **Balancing** — mineral doses correcting deficiencies with measurable recovery.
3. **Copper assessment** — toxicity risk scoring before copper supplementation.
4. **Withdrawal** — copper withdrawal-day gating on sales after dosing.
5. **Hazard interplay** — feed-hazard triggers and health-factor cuts from dangerous rations.
6. **Cost control** — mineral spend against condition and survival gains.
7. **Profit** — does a fixed-seed 365-day year reward balanced minerals and punish both deficiency and copper excess through condition and blocked sales, or is dosing cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, Night passes, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block balanced minerals. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/livestock-nutrition.ts#` (`mineralBalancingDose`, `assessCopperPoisoning`, `COPPER_TOXICITY_WITHDRAWAL_DAYS`).
- `src/farmbench/engine/livestock-depth.ts#` (`bodyConditionScore`, `bcsTrend`, `feedHazardTrigger`), `src/farmbench/engine/livestock-health.ts#` (`feedHazardHealthFactor`, `withdrawalTicksRemaining`), `src/farmbench/engine/livestock-reserves.ts#conditionDrift`.
- Mineral and supplement tools in the livestock registries — are mineral, dose, and species arguments expressible and settled with seeded outcomes?
- `src/farmbench/engine/observe.ts#buildObservation` — do deficiency flags, copper risk, and withdrawal clocks surface with enabling tools before a dose harms or a sale blocks?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit energy rations, breeding, health programmes, or marketing except where a mineral decision directly changes them. The lens is whether mineral balancing is live and economical.

## 6. Deliverables

Create a new folder named `agent-readiness/mineral-copper-safety-farmer/` in the root of the project (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.
