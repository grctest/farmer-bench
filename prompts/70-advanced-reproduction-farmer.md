# Prompt: The advanced-reproduction farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: an assisted-breeding technician** whose edge is conception — booking synchronisation protocols, resolving timed AI at Night, and performing donor-to-recipient embryo transfers on breedable herds. The purpose is to find out whether this narrower assisted-reproduction tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/livestock-systems.md` — Advanced reproduction (sync protocols, timed AI, embryo transfer).
- `lat.md/livestock-systems.md` — Genetics and breeding (windows, gestation, selection).
- `lat.md/livestock.md` — Herds (breedable state, Night passes).
- `lat.md/finance.md` — Ledger postings for protocol and transfer fees.
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — advanced-reproduction tool surface, schema fallbacks.

From these documents first, understand how the world, the four-phase/365-day phase clock, Night reproduction passes, and the public tool surface are supposed to work, and what an assisted-breeding herd is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this high-conception herd and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent books one paid protocol per breedable herd, resolves timed AI on the conception stream, transfers embryos from donors to recipients, and tracks pending AI to calving. It does not select matings by index, manage natural service, or market — assisted conception is the whole edge, and unlike the genetics farmer it tests the protocol and transfer mechanics rather than parent selection.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — breedable herds and protocol state; does the agent see eligibility and pending AI?
2. **Protocol booking** — sync protocol profiles with cost, interval, and efficacy; one paid booking per herd.
3. **Timed AI** — Night resolution against conception probability on the breeding stream.
4. **Embryo transfer** — paid, seeded donor-to-recipient transfers with herd accounting on both sides.
5. **Alerts** — pending-AI alerts and their enabling follow-ups.
6. **Calving** — gestation advance from assisted conceptions into live births.
7. **Profit** — does a fixed-seed 365-day year reward assisted reproduction and punish mistimed protocols through conceptions and costs, or is assistance cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, Night passes, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block assisted conceptions. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/advanced-reproduction.ts#` (`SYNC_PROTOCOLS`, `scheduleSyncProtocol`, `advanceReproductionNight`, `transferEmbryo`, `advancedReproductionAlerts`).
- `src/farmbench/engine/livestock-ration.ts#conceptionProbability`, `src/farmbench/core/rng.ts#RNG_STREAMS` (the `breeding.conception` stream), `src/farmbench/engine/livestock-breeding.ts#` (`BREEDING_WINDOWS`, `advanceGestation`).
- `src/farmbench/engine/livestock-genetics.ts#` (`selectMatings`, `inbreedingCoefficient`) interplay — or independence — with assisted conceptions.
- `schedule_sync_protocol`, `transfer_embryo`, `get_advanced_reproduction_status` tools — are protocol, donor, and recipient arguments expressible and settled with seeded outcomes on owned herds only?
- `src/farmbench/engine/observe.ts#buildObservation` — do protocol dues, pending AI, and transfer outcomes surface with enabling tools before a breeding window closes?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit parent selection, natural service, pregnancy-check scheduling, or marketing except where an assisted-breeding decision directly changes them. The lens is whether assisted reproduction is live and economical.

## 6. Deliverables

Create a new folder named `agent-readiness/advanced-reproduction-farmer/` in the root of the project (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.
