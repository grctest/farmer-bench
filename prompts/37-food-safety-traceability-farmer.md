# Prompt: The food-safety and traceability farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a saleability guardian** whose edge is clean product — passing residue tests, respecting drug withdrawal periods, and keeping lot lineage complete so no animal or crop sale is ever blocked. The purpose is to find out whether this narrower food-safety tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/compliance-trade.md` — Food safety (residue tests, withdrawal, traceability), Chain audit and verification.
- `lat.md/livestock-systems.md` — Disease and health (treatment records, withdrawal gates, sale checks).
- `lat.md/livestock.md` — Apiary and dairy sale paths affected by grade and cold chain.
- `lat.md/marketing-channels.md` — Elevator inspection defect reveals; sale paths paying settled lot value.
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — livestock-health, sales, and verification tool groups, schema fallbacks.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what a saleability-guarded operation is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this never-blocked farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent records every treatment, waits out every withdrawal, keeps lot lineage from field or herd to buyer, and passes residue and inspection checks. It does not optimise rations, breed, or market aggressively — saleability is the whole edge, and unlike production-focused livestock farmers it tests the gates rather than the growth.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — treatment records, withdrawal clocks, lot lineage; does the agent see what is blocked and for how long?
2. **Treatment discipline** — recording treatments with dose discipline, withdrawal ticks remaining, matching-species withdrawal extension.
3. **Residue testing** — which products are tested, seeded outcomes, fines on failure.
4. **Traceability** — lot identity construction and lineage completeness from origin to sale.
5. **Sale gates** — withdrawal and quarantine gates on animal sales, inspection defect reveals on grain, failed-test consequences.
6. **Evidence** — chain-audit reports and verification checks sampling the agent's records.
7. **Profit** — does a fixed-seed 365-day year reward clean product and punish blocked sales and fines through cash, or are the gates cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a saleable year. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/food-safety.ts#` (`residueTestRequired`, `residueTestOutcome`, `herdWithdrawalActive`, `traceabilityComplete`, `matchingWithdrawalActive`, `traceabilityLotId`, `RESIDUE_TEST_FINE_CENTS`).
- `src/farmbench/engine/livestock-health.ts#` (`recordTreatment`, `checkLivestockSaleAllowed`, `withdrawalTicksRemaining`, `feedHazardHealthFactor`), `src/farmbench/engine/livestock-disease.ts#` (`herdQuarantined`, `vaccinateHerd`), `src/farmbench/engine/livestock-cohorts.ts#saleGateForHerd`.
- `src/farmbench/engine/elevator.ts#inspectionDefectReveal`, `src/farmbench/engine/livestock-processing.ts#` (withdrawal and quarantine gates on processing), `src/farmbench/engine/market-sale-paths.ts#qualityAdjustedPriceCents`.
- `src/farmbench/engine/chain-audit.ts#` (`chainAuditReport`, `recordChainAudit`), `src/farmbench/engine/verification.ts#` (`evaluateVerificationCheck`, `VERIFY_CHECK_OPERATIONS`), `src/farmbench/engine/lifecycle-chains.ts#` (`allDuties`, `chainTimeCostMinutes`).
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/input-schema-fallbacks.*` — do withdrawal clocks, test outcomes, and lineage gaps surface with enabling tools before a sale is blocked or fined?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit ration formulation, breeding, housing, or price strategy except where a saleability decision directly changes them. The lens is whether food-safety gates are live and economical.

## 6. Deliverables

Create a new folder named `agent-readiness/food-safety-traceability-farmer/` in the root of the project (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.
