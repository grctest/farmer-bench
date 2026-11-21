# Prompt: The biosecurity and reportable-disease farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a disease-containment officer** whose edge is a clean, saleable herd — quarantining arrivals, vaccinating on schedule, certifying movements, freezing sales under standstill, reporting notifiable pathogens, and executing depopulation with indemnity when containment fails. The purpose is to find out whether this narrower biosecurity tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/livestock-systems.md` — Disease and health (pathogens, quarantine, vaccination, withdrawal, reportables), Movement/processing/reportables (certificates, standstill, depopulation), Predation and barn hygiene (introduction multipliers).
- `lat.md/livestock.md` — Herds (mortality, care neglect), Detail levels.
- `lat.md/compliance-trade.md` — Food safety (withdrawal gates), Chain audit and verification.
- `lat.md/finance.md` — Ledger postings for indemnity, treatment, and disposal costs.
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — livestock health and movement tool groups, schema fallbacks.

From these documents first, understand how the world, the four-phase/365-day phase clock, Night disease passes, and the public tool surface are supposed to work, and what a contained herd is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this outbreak-free farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent quarantines arrivals, vaccinates, certifies every movement, honours standstills, reports notifiable disease, and depopulates with indemnity only when ordered. It does not formulate rations, breed, or chase premiums — containment is the whole edge, and unlike the preventive-health farmer (who schedules routine care) it tests the outbreak path: gates, standstills, and indemnity.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — herd disease state, quarantine flags, standstill clocks; does the agent see what is contained?
2. **Prevention** — vaccination, barn-hygiene rounds, disposal-method effects on introduction risk.
3. **Arrival control** — quarantine on arrival, arrival standstills blocking quick resale, movement certificates gating moves.
4. **Outbreak** — pathogen advance, seeded infection pressure, reportable-pathogen identification and reporting.
5. **Standstill and sale gates** — movement blocks, sale-gate checks on cohorts and herds, withdrawal interplay.
6. **Depopulation** — standstill orders, depopulation plans, indemnity rates and their ledger settlement.
7. **Profit** — does a fixed-seed 365-day year reward containment and punish gaps through mortality, blocked sales, and indemnity math, or is biosecurity cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, Night passes, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a contained year. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/livestock-disease.ts#` (`HERD_PATHOGENS`, `advanceHerdDisease`, `vaccinateHerd`, `herdQuarantined`), `src/farmbench/engine/livestock-reportable.ts#` (`REPORTABLE_PATHOGENS`, `REPORTABLE_STANDSTILL_DAYS`, `orderStandstill`, `depopulationPlan`, `DEPOPULATION_INDEMNITY_RATE`).
- `src/farmbench/engine/livestock-movements.ts#` (`appendHerdMovement`, `HERD_MOVEMENT_CAP`, `issueMovementCertificate`), `src/farmbench/engine/livestock-cohorts.ts#` (`advanceAnimalsSeir`, `saleGateForHerd`), `src/farmbench/engine/livestock-husbandry.ts#` (`arrivalStandstill`, `disposalCompoundCharge`, `assessTreatmentPrecision`).
- `src/farmbench/engine/predation.ts#` (`predationIntroductionMultiplier`, `checkBarnHygiene`, `installPredatorControl`, `chooseDisposalMethod`), `src/farmbench/engine/livestock-health.ts#` (`checkLivestockSaleAllowed`, `withdrawalTicksRemaining`, `recordTreatment`).
- Movement, quarantine, and reportable tools in the livestock registries — are species, head, certificate, and standstill arguments expressible and enforced at sale?
- `src/farmbench/engine/observe.ts#buildObservation` — do quarantine flags, standstill clocks, and certificate blocks surface with enabling tools before an illegal move or sale?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit routine care schedules, ration formulation, breeding, or price strategy except where a containment decision directly changes them. The lens is whether biosecurity and outbreak handling are live and economical.

## 6. Deliverables

Create a new folder named `agent-readiness/biosecurity-disease-farmer/` in the root of the project (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.
