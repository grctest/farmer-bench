# Prompt: The dead-stock and disposal farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a mortality manager** whose edge is prompt, legal disposal — choosing methods fast enough to beat compounding charges and pathogen risk while respecting severity-scaled deadlines. The purpose is to find out whether this narrower disposal tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/livestock-systems.md` — Welfare and husbandry (undisposed-stock compounding, disposal method, pathogen risk).
- `lat.md/environmental-systems.md` — Waste handling (dead-stock deadlines, spill response, inspection outcomes).
- `lat.md/livestock.md` — Herds (mortality checks producing the dead stock).
- `lat.md/finance.md` — Ledger postings for disposal charges, fines, and liability.
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — predation/disposal and waste tool groups, schema fallbacks.

From these documents first, understand how the world, the four-phase/365-day phase clock, Night disease and waste passes, and the public tool surface are supposed to work, and what a promptly-cleared farm is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this clean farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent disposes every mortality by the severity-scaled deadline, picks the method with the best cost-risk trade, and keeps inspectors satisfied. It does not prevent mortality, treat disease, or market — disposal discipline is the whole edge, and unlike health-focused farmers it tests what happens after death rather than before it.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — mortality events and undisposed stock; does the agent see the clock on every carcass?
2. **Deadlines** — severity-scaled disposal deadlines and the fines that accrue past them.
3. **Method choice** — disposal methods and their cost, pathogen, and disease-introduction trade-offs.
4. **Compounding** — nightly compounding charges toward the cap on undisposed stock.
5. **Pathogen risk** — outbreak risk from neglect and its disease-introduction multiplier.
6. **Inspection** — waste inspections sampling disposal compliance and their outcomes.
7. **Profit** — does a fixed-seed 365-day year reward prompt disposal and punish delay through charges, fines, and disease, or is disposal cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, Night passes, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block a cleared farm. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/livestock-husbandry.ts#` (`disposalCompoundCharge`, `DISPOSAL_COMPOUND_CAP_CENTS`, `DISPOSAL_COMPOUND_PATHOGEN`).
- `src/farmbench/engine/waste-system.ts#` (`deadStockDeadlineHours`, `noticeFineCents`, `wasteInspectionOutcome`, `WASTE_DUTY_REGULATIONS`, `wasteDutyCostCents`, `pollutionLiabilityCents`, `SPILL_RESPONSE_HOURS`).
- `src/farmbench/engine/predation.ts#` (`chooseDisposalMethod`, `predationIntroductionMultiplier`, `advancePredationNight` death-movement ledger), `src/farmbench/engine/livestock-disease.ts#advanceHerdDisease` (introduction path).
- Disposal tools (`manage_predation` disposal actions, waste duties) — are method and timing arguments expressible and settled with ledger postings?
- `src/farmbench/engine/observe.ts#buildObservation` — do undisposed stock, deadline clocks, and inspection outcomes surface with enabling tools before charges compound?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit mortality prevention, disease treatment, predator control, or marketing except where a disposal decision directly changes them. The lens is whether disposal discipline is live and economical.

## 6. Deliverables

Create a new folder named `agent-readiness/dead-stock-disposal-farmer/` in the root of the project (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.
