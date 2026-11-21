# Prompt: The species-chore steward farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a chore steward** whose edge is routine — registering species detail for poultry, small-ruminant, and guardian-dog herds and performing brooder, litter, egg-collection, hoof, parasite, and walk chores on schedule. The purpose is to find out whether this narrower species-chore tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/livestock-systems.md` — Species-specific husbandry (chores, registration, alerts), Predation and barn hygiene.
- `lat.md/livestock.md` — Herds (care ages, neglect), Poultry lifecycle, Detail levels.
- `lat.md/community-welfare.md` — Animal care (care ledgers, neglect flags).
- `lat.md/finance.md` — Ledger postings for chore labour costs.
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — species-husbandry tool surface, schema fallbacks.

From these documents first, understand how the world, the four-phase/365-day phase clock, Night herd passes, and the public tool surface are supposed to work, and what a chore-kept herd is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this chore-perfect farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent registers each eligible herd, performs every chore on its interval, tracks litter and egg/product effects, and answers due-work alerts. It does not diagnose disease, formulate rations, or market — chore discipline is the whole edge, and unlike production livestock farmers it tests the paid-chore seam that changes litter, eggs, and check stamps rather than growth curves.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — herd eligibility and chore dues; does the agent see what is due and its health effect?
2. **Registration** — enabling the optional herd seam with species gates.
3. **Chore execution** — brooder, litter, egg collection, hoof/parasite, and guardian-dog walks charging labour and updating state.
4. **State effects** — litter condition, egg product units, and check stamps actually changing herd state.
5. **Alerts** — due-work alerts driving the next chore before neglect flags.
6. **Predation interplay** — guardian-dog walks and predator-control effects on kill/injury events.
7. **Profit** — does a fixed-seed 365-day year reward chore discipline and punish gaps through product and health, or are chores cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, Night passes, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a chore-kept herd. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/species-husbandry.ts#` (`SPECIES_CHORES`, `registerSpeciesDetail`, `performSpeciesChore`, `speciesChoreAlerts`).
- `src/farmbench/engine/care.ts#` (`CARE_TASK_SPECS`, `careStatus`, `herdIsNeglected`), `src/farmbench/engine/predation.ts#` (`registerPredation`, `predationRisk`, `advancePredationNight`, `installPredatorControl`).
- `register_species_detail`, `perform_species_chore`, `get_species_status` tools — are species, herd, and chore arguments expressible with labour charges and state effects?
- Night-pass wiring for species chores in `src/farmbench/engine/labor-system.ts#runNightDomainPasses`.
- `src/farmbench/engine/observe.ts#buildObservation` — do due chores, litter state, and walk effects surface with enabling tools before neglect or predation bites?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit disease diagnostics, ration formulation, breeding, or marketing except where a chore directly changes them. The lens is whether species chores are live and economical.

## 6. Deliverables

Create a new folder named `agent-readiness/species-chore-steward-farmer/` in the root of the project (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.
