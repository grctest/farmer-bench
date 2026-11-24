# Prompt: The movement-certificate farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a compliant mover** whose edge is paperwork that moves — logging every herd movement, issuing certificates that unblock sales, and never tripping a standstill. The purpose is to find out whether this narrower movement tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/livestock-systems.md` — Movement, processing, and reportables (movement logs, certificates, caps, standstills).
- `lat.md/nutrient-herd-detail.md` — Cohort and animal limits (movement-record caps, paging).
- `lat.md/livestock.md` — Herds, Detail levels.
- `lat.md/compliance-trade.md` — Chain audit and verification (movement evidence).
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — livestock movement tool groups, schema fallbacks.

From these documents first, understand how the world, the four-phase/365-day phase clock, Night herd passes, and the public tool surface are supposed to work, and what a fully-documented mover is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this never-blocked herd and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent logs arrivals, departures, and pasture moves; issues certificates before sales; and respects caps and standstills. It does not breed, treat, or market — movement paperwork is the whole edge, and unlike the biosecurity farmer (who contains outbreaks) it tests the everyday movement log that keeps ordinary sales legal.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — movement history and certificate state; does the agent see what is documented?
2. **Logging** — appending movements with bounded history and record caps.
3. **Certificates** — issuance gating moves and sales under standstill and quarantine.
4. **Arrival discipline** — standstills on quick resale and their clocks.
5. **Verification** — movement records sampled by audits and checks.
6. **Sale interplay** — certificate blocks and releases on processing and auction paths.
7. **Profit** — does a fixed-seed 365-day year reward documented movement and punish gaps through blocked sales, or is the log cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, Night passes, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block legal movement. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/livestock-movements.ts#` (`appendHerdMovement`, `HERD_MOVEMENT_CAP`, `issueMovementCertificate`).
- `src/farmbench/engine/livestock-husbandry.ts#arrivalStandstill`, `src/farmbench/engine/livestock-cohorts.ts#` (`ANIMAL_PAGE_LIMIT`, `saleGateForHerd`), and `src/farmbench/engine/livestock-movements.ts#HERD_MOVEMENT_CAP` (the live cap used by `appendHerdMovement`; `MOVEMENT_RECORD_CAP` in `livestock-cohorts.ts` is a legacy constant with no callers).
- `src/farmbench/engine/livestock-reportable.ts#` (`REPORTABLE_STANDSTILL_DAYS`, `orderStandstill`) interplay with certificates.
- Movement tools in the livestock registries — are herd, head, origin, destination, and certificate arguments expressible and enforced at sale?
- `src/farmbench/engine/observe.ts#buildObservation` — do movement history, certificate state, and standstill clocks surface with enabling tools before a sale is blocked?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit disease response, breeding, feeding, or price strategy except where a movement decision directly changes them. The lens is whether movement documentation is live and economical.

## 6. Deliverables

Create a new folder named `agent-readiness/movement-certificate-farmer/` in the root of the project (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.
