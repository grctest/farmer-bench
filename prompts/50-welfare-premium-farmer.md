# Prompt: The welfare-premium farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a welfare-certified seller** whose edge is the premium — meeting welfare standards, keeping stocking humane, transporting gently, and documenting husbandry so every sale earns the top band. The purpose is to find out whether this narrower welfare tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/livestock-systems.md` — Welfare and husbandry (bands, premiums, discipline, dystocia, shearing).
- `lat.md/community-welfare.md` — Animal care (care tasks, neglect), Housing and pasture (free-range versus confinement bands).
- `lat.md/livestock.md` — Herds (care ages, neglect flags).
- `lat.md/marketing-channels.md` — Sale paths paying settled lot value with premiums.
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — livestock care and sales tool groups, schema fallbacks.

From these documents first, understand how the world, the four-phase/365-day phase clock, Night herd passes, and the public tool surface are supposed to work, and what a welfare-certified herd is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this premium-earning herd and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent keeps care ledgers current, holds stocking inside humane bands, manages calving risk and routine procedures gently, and sells only when the welfare gate pays. It does not formulate rations, breed for index, or trade — welfare bands are the whole edge, and unlike production livestock farmers it tests the premium gate rather than the growth curve.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — welfare scores and bands, care ages, neglect flags; does the agent see where it stands against the premium floor?
2. **Care ledgers** — task specs and intervals, duty coverage, neglect detection and recovery.
3. **Housing and stocking** — housing-kind bands, capacity headroom, stocking-density pressure and its welfare cost.
4. **Husbandry** — discipline records, dystocia risk at calving, shearing relief, routine procedures done gently.
5. **Transport** — transport-welfare effects on the sale premium.
6. **Premium settlement** — welfare multipliers on sale paths, floor gating, and band movement with behaviour.
7. **Profit** — does a fixed-seed 365-day year reward welfare discipline and punish neglect through premiums and sale access, or is welfare cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, Night passes, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a premium year. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/livestock-welfare.ts#` (`welfareBand`, `welfarePremiumMultiplier`, `WELFARE_MINIMUM_STANDARD`, `welfareIndex`, `farmMeetsWelfareStandard`, `transportWelfare`).
- `src/farmbench/engine/care.ts#` (`CARE_TASK_SPECS`, `daysSinceFed`, `careStatus`, `careDutyCoverage`, `herdIsNeglected`), `src/farmbench/engine/livestock-husbandry.ts#` (`herdDiscipline`, `dystociaAtCalving`, `shearingYield`, `shearReliefActive`), `src/farmbench/engine/species-husbandry.ts#` (`SPECIES_CHORES`, `performSpeciesChore`).
- `src/farmbench/engine/housing.ts#` (`HOUSING_GUIDE_MATRIX`, `HOUSING_KINDS`, `HOUSING_FULL`, `checkHousingCapacity`), `src/farmbench/engine/housing-grazing.ts#` (`AU_PER_HEAD_BY_SPECIES`, `stockingDensityAuHa`, `overstockingConditionPenalty`, `overstockingMortalityUplift`, `grazingDaysAvailable`).
- Sale paths in `src/farmbench/engine/livestock-processing.ts#` and `src/farmbench/tools/livestock/registry-livestock-sales.ts#` — does the welfare premium actually reach cash on the live path?
- `src/farmbench/engine/observe.ts#buildObservation` — do welfare bands, neglect flags, and premium eligibility surface with enabling tools before a sale settles at the wrong price?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit ration formulation, breeding, disease treatment, or price timing except where a welfare decision directly changes them. The lens is whether welfare premiums are live and profitable.

## 6. Deliverables

Create a new folder named `agent-readiness/welfare-premium-farmer/` in the root of the project (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.
