# Prompt: The spray-ticket writer farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a ticket perfectionist** whose edge is documentation — writing complete spray tickets with precision fields so drift terms and stop-rule breaches price correctly and applicators execute exactly. The purpose is to find out whether this narrower spray-ticket tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/compliance-trade.md` — Application label checks (spray-ticket terms, drift terms, stop breaches).
- `lat.md/crop-operations.md` — Interventions (spray coverage, drift complaints, REI).
- `lat.md/community-welfare.md` — Community standing (drift complaints, neighbour sensitivity).
- `lat.md/machinery-labor.md` — Worker skill/authority (applicator skill executing the ticket).
- `lat.md/tool-domains.md` — Work-order tools (ticket evaluation, label checks).

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what a well-ticketed spray program is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this exactly-executed spray program and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent writes complete tickets, grades their instruction quality, prices drift exposure honestly, and pays stop-breach charges when the ticket is violated. It does not decide pest strategy, check labels for legality, or clean sprayers — ticket quality is the whole edge, and unlike the label lawyer (who tests the gate) it tests the instruction: completeness, drift terms, and stop discipline.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — fields, wind, buffers, sensitive neighbours; does the agent see the ticket inputs?
2. **Ticket writing** — required fields, precision fields, and completeness scoring.
3. **Instruction quality** — grading of ticket instructions and its effect on execution.
4. **Drift terms** — drift-term pricing from ticket terms and downwind exposure.
5. **Stop breaches** — stop-rule pricing when execution violates the ticket.
6. **Execution** — applicator skill and coverage efficacy carrying the ticket into the field.
7. **Profit** — does a fixed-seed 365-day year reward complete tickets and punish sloppy ones through drift charges and breaches, or are tickets cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block well-ticketed sprays. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/spray-ticket-terms.ts#` (`extractSprayTicketFields`, `scoreSprayTicketInstruction`, `applySprayTicketDriftTerm`, `priceSprayStopBreach`, `SPRAY_TICKET_PRECISION_FIELDS`).
- `src/farmbench/engine/crop-interventions.ts#` (`sprayCoverageEfficacy`, `applySprayDriftComplaints`), `src/farmbench/engine/community.ts#` (`driftComplaintRisk`, `nearestSensitiveNeighbour`, `recordNeighbourComplaint`, `adjustNeighbourStanding`), `src/farmbench/engine/weather.ts#` (`driftSetbackDistanceM`, `driftDepositionFactor`).
- `src/farmbench/engine/workforce.ts#workerSkillFactor` — applicator-skill effects on ticket execution.
- Spray work-order creation with ticket fields — are ticket, precision, and stop arguments expressible and priced on settlement?
- `src/farmbench/engine/observe.ts#buildObservation` — do ticket completeness, drift exposure, and stop states surface with enabling tools before a ticket executes badly?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit pest-threshold strategy, label legality, sprayer cleaning, or marketing except where a ticket decision directly changes them. The lens is whether spray tickets are live and economical.

## 6. Deliverables

Create a new folder named `agent-readiness/spray-ticket-writer-farmer/` in the root of the project (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.
