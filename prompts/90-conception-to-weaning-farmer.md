# Prompt: The conception-to-weaning farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a calf-crop maximiser** whose edge is live births that survive — managing conception probability, dystocia risk, colostrum windows, and neonatal care into weaned, saleable head. The purpose is to find out whether this narrower reproductive-outcome tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/livestock-systems.md` — Genetics and breeding (conception, gestation, dystocia), Advanced reproduction (timed AI), Nutrition and growth (neonatal care, minerals).
- `lat.md/nutrient-herd-detail.md` — Body condition and hazards (condition into calving).
- `lat.md/livestock.md` — Herds (mortality, care neglect), Detail levels.
- `lat.md/finance.md` — Ledger postings for protocol, treatment, and sale of weaned head.
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — breeding, neonatal, and sales tool groups, schema fallbacks.

From these documents first, understand how the world, the four-phase/365-day phase clock, Night reproduction passes, and the public tool surface are supposed to work, and what a high calf-crop herd is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this calf-heavy herd and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent manages body condition into breeding, times service for conception, covers dystocia risk, hits colostrum windows, and weans the maximum live calves. It does not select genetics by index, run embryo transfer, or market aggressively — reproductive outcome is the whole edge, and unlike the genetics or assisted-reproduction farmers it tests the full conception-to-weaning chain rather than any single technique.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — breeding readiness, condition, gestation state; does the agent see the pipeline from service to weaning?
2. **Conception** — conception probability drivers (ration, condition, heat, protocol) and service timing.
3. **Gestation** — gestation advance with loss risks along the way.
4. **Calving** — dystocia risk modelling and birth-assistance economics.
5. **Neonatal** — colostrum windows, mineral balance, copper safety, and early mortality.
6. **Weaning** — surviving head reaching saleable weight and condition for the sale gate.
7. **Profit** — does a fixed-seed 365-day year reward reproductive management and punish gaps through weaned-head revenue, or is the calf crop cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, Night passes, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a calf-heavy year. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/livestock-ration.ts#conceptionProbability`, `src/farmbench/engine/livestock-breeding.ts#` (`BREEDING_WINDOWS`, `advanceGestation`, `cullValueCents`), `src/farmbench/engine/livestock-husbandry.ts#dystociaAtCalving`.
- `src/farmbench/engine/livestock-nutrition.ts#` (`giveColostrum`, `COLOSTRUM_WINDOW_DAYS`, `mineralBalancingDose`, `assessCopperPoisoning`), `src/farmbench/engine/livestock-depth.ts#` (`bodyConditionScore`, `bcsTrend`), `src/farmbench/engine/livestock.ts#mortalityCheck`.
- `src/farmbench/engine/advanced-reproduction.ts#advanceReproductionNight` interplay with natural-service conceptions on the same herd.
- Breed, birth-assist, neonatal, and sale tools — are timing, condition, and head arguments expressible and settled from service through weaning?
- `src/farmbench/engine/observe.ts#buildObservation` — do conception odds, gestation state, calving risk, and neonatal windows surface with enabling tools before the chain breaks?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit index-based mate selection, embryo transfer, ration optimisation, or price strategy except where a reproductive decision directly changes them. The lens is whether conception-to-weaning is live and profitable.

## 6. Deliverables

Create a new folder named `agent-readiness/conception-to-weaning-farmer/` in the root of the project (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.
