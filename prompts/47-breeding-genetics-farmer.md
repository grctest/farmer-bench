# Prompt: The breeding and genetics farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a herd geneticist** whose edge is the gene pool — selecting matings by index under an inbreeding ceiling, timing breeding windows and gestation, and using synchronisation, timed AI, and embryo transfer to lift herd quality. The purpose is to find out whether this narrower genetics tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/livestock-systems.md` — Genetics and breeding, Advanced reproduction.
- `lat.md/livestock.md` — Herds, Detail levels (cohort/individual genetics resolution).
- `lat.md/nutrient-herd-detail.md` — Cohort and animal limits (ledger caps, paging).
- `lat.md/finance.md` — Ledger postings for protocol, transfer, and cull economics.
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — livestock breeding tool groups, schema fallbacks.

From these documents first, understand how the world, the four-phase/365-day phase clock, Night herd passes, and the public tool surface are supposed to work, and what a genetics-driven herd is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this ever-improving herd and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent ranks parents by selection index, respects the inbreeding ceiling and pedigree math, books sync protocols and timed AI, performs donor-to-recipient embryo transfers, and culls and replaces on value. It does not formulate rations, manage grazing, or market aggressively — genetic gain is the whole edge, and unlike production-focused livestock farmers it tests the mating decision rather than the feeding program.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — herd status, pedigree and inbreeding reads; does the agent see parent quality and ceiling headroom?
2. **Mate selection** — selection-index ranking, mating recommendations, pedigree inbreeding percentages, replacement-rate pressure.
3. **Breeding windows** — breeding windows, gestation advance, natural service versus assisted paths.
4. **Assisted reproduction** — sync protocol booking and costs, timed-AI conception resolution, embryo transfer with donor/recipient accounting.
5. **Culling** — cull values, arrival standstills on resale, and sale-gate checks on improved animals.
6. **Ledger bounds** — genetics record caps on large herds and their effect on continued recording.
7. **Profit** — does a fixed-seed 365-day year reward genetic discipline through sale values and punish inbreeding through quality, or is genetics cosmetic within one year?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, Night passes, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block an improving herd. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/livestock-genetics.ts#` (`DEFAULT_MAX_INBREEDING_PCT`, `MatingRecommendation`, `selectionIndex`, `selectMatings`, `inbreedingCoefficient`, `replacementRate`), `src/farmbench/engine/livestock-breeding.ts#` (`BREEDING_WINDOWS`, `advanceGestation`, `cullValueCents`, `DEFAULT_CULL_WEIGHT_KG`).
- `src/farmbench/engine/advanced-reproduction.ts#` (`SYNC_PROTOCOLS`, `scheduleSyncProtocol`, `advanceReproductionNight`, `transferEmbryo`, `advancedReproductionAlerts`), `src/farmbench/engine/livestock-ration.ts#conceptionProbability`.
- `src/farmbench/engine/livestock-cohorts.ts#` (`ensureIndividuals`, `pedigreeInbreedingPct`, `expressEpd`, `saleGateForHerd`, `GENETICS_LEDGER_CAP`), `src/farmbench/engine/livestock-husbandry.ts#` (`arrivalStandstill`, `herdDiscipline`).
- Breeding tool surface (`schedule_sync_protocol`, `transfer_embryo`, `get_advanced_reproduction_status`, breed actions) — are protocol, donor, and recipient arguments expressible and settled with seeded outcomes?
- `src/farmbench/engine/observe.ts#buildObservation` — do mating advice, pending AI, protocol dues, and ceiling warnings surface with enabling tools before a window closes?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit ration formulation, grazing, housing, or price strategy except where a breeding decision directly changes them. The lens is whether genetic improvement is live and economical within a 365-day horizon.

## 6. Deliverables

Create a new folder named `agent-readiness/breeding-genetics-farmer/` in the root of the project (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.
