# Prompt: The acreage-report and spot-check farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a program-paperwork filer** whose edge is clean FSA ground — filing acreage reports that survive tolerance spot-checks, closing program documents, and keeping stacked programme eligibility intact to payment day. The purpose is to find out whether this narrower acreage-reporting tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/information-programs.md` — Programs (acreage reports, spot checks, document closure, FSA ARC/PLC, stacking).
- `lat.md/land-water.md` — Leases (leased ground in reports), Crop history and rotation.
- `lat.md/compliance-trade.md` — Records and logbooks (evidence behind reports).
- `lat.md/finance.md` — Lifecycles and reports (receivable valuation and haircuts).
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — programs and records tool groups, schema fallbacks.

From these documents first, understand how the world, the four-phase/365-day phase clock, program deadlines, and the public tool surface are supposed to work, and what a spot-check-proof farm is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this fully-paid farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent files acreage reports keyed to planted history, passes tolerance spot-checks on payment day, closes every document, and respects stacking conflicts. It does not maximise yields, trade, or enrol new programmes mid-stream — reporting accuracy is the whole edge, and unlike the government-programmes farmer (who chases payments) it tests the reporting gate that releases them.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state mutation and settlement, not a no-op or notice-only result):

1. **Orientation** — planted history, programme eligibility, report dues; does the agent see what must be reported?
2. **Acreage reports** — report keys binding planted history to programme acres.
3. **Spot checks** — tolerance spot-checks against standing crop on payment day and their pass/fail math.
4. **Document closure** — closing programme documents so payments release.
5. **Stacking** — programme conflicts and exclusivity rules across stacked enrollments.
6. **Receivables** — FSA receivable valuation haircuts and settlement timing.
7. **Profit** — does a fixed-seed 365-day year reward accurate reporting and punish sloppy acres through lost payments, or is reporting cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, Night passes, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, uncalibrated mechanics, or dead ends that block paid programmes. Think about how this will actually be run and make sure the whole loop functions. Specifically verify:

- `src/farmbench/engine/programs.ts#` (`acreageReportKey`, `acreageSpotCheck`, `FSA_ACREAGE_SPOT_TOLERANCE_PCT`, `programDocumentClosure`, `fsaEligibility`, `FSA_AGI_CEILING_CENTS`, `olympicAverageYield`, `arcBenchmarkRevenueCents`, `arcPaymentCents`, `FSA_PLC_REFERENCE_CENTS`, `plcPaymentCents`, `postFsaArcPlc`, `fsaReceivableValuation`, `FSA_ENROLMENT_DEADLINE_DAY`, `FSA_PAYMENT_DAY`, `programStackingConflict`, `FSA_CALIBRATED_REFERENCE_CENTS`, `fsaNetPaymentCents`).
- Acreage-report and programme tools (`apply_grant`, report filing, closure actions) — are history, acres, and document arguments expressible with state-derived amounts?
- `src/farmbench/engine/observe.ts#buildObservation` — do report dues, spot-check risks, stacking conflicts, and payment dates surface with enabling tools before a payment is lost?
- Night and year-end programme settlement paths — do verified reports convert to cash through the ledger with published haircuts?

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit yield maximisation, programme selection, disaster claims, or marketing except where a reporting decision directly changes them. The lens is whether acreage reporting is live and economical.

## 6. Deliverables

Create a new folder named `agent-readiness/acreage-report-spot-check-farmer/` in the root of the project (keep it separate from the existing generic `agent-readiness/` docs so runs do not clobber each other). Within it create multiple markdown documents mapping each stage of this agent's operational loop and system capabilities, citing the relevant `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes.
