# Prompt: The acreage-report and spot-check farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a program-paperwork filer** whose edge is clean FSA ground — filing acreage reports that survive tolerance spot-checks, closing program documents, and keeping stacked programme eligibility intact to payment day. The purpose is to find out whether this narrower acreage-reporting tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, and `lat.md/navigation.md` as the current implementation map; do not read `plans/` or `deferred/`.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario, and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a bearing period exceeding the horizon, but it cannot prove that a dispatcher path succeeds.

Focus especially on:

- `lat.md/information-programs.md` — Programs, Insurance, Insolvency and support.
- `lat.md/land-water.md` — Leases, Crop history and rotation, Parcels and ownership.
- `lat.md/compliance-trade.md` — Records and logbooks, Compliance filings.
- `lat.md/crops.md` — Crop development, Yield and harvest.
- `lat.md/finance.md`, `lat.md/finance-night.md` — Ledger, Night settlement, Lifecycles and reports, Transfers and compliance, Lending and covenants.
- `lat.md/scoring.md`, `lat.md/invariants.md` — NAV and outcomes, Rankability and validity gates, Invariant hub, Foundation and extra.
- `lat.md/tool-domains.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` — Registry groups, Schema fallbacks, Argument normalization, System tool groups.
- `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md` — Current implementation leads, never substitutes for source.

From these documents first, understand how the world, the four-phase/365-day phase clock, program deadlines, and the public tool surface are supposed to work, and what a spot-check-proof farm is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this fully-paid farm and turning a profit. Use a fixed recorded seed (for example `--seed 1`), the recorded ruleset and opening scenario, and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent files acreage reports keyed to planted history, passes tolerance spot-checks on payment day, closes every document, and respects stacking conflicts. It does not maximise yields, trade, or enrol new programmes mid-stream — reporting accuracy is the whole edge, and unlike the government-programmes farmer (who chases payments) it tests the reporting gate that releases them.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit; prior reports are leads only. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario, and 365-day horizon for every evidence item. A minimal fixed-seed public-dispatcher probe requires explicit operator authorization; otherwise mark runtime behavior as not re-probed. Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Neither seed 1 profitability nor generic reference profitability establishes this persona's profitability; report technical support and economic viability separately.

## 3. Trace the entire end-to-end operational loop

Classify a stage as **fully functional** only when all applicable gates pass:

- **Exposed** — exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias, and required alternative; no placeholder or shadow registration.
- **Reachable** — `availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity, inventory, cash, certifications, and enabling tools let a correct agent arrive without hidden state or caller-forged values.
- **Executed** — dispatcher validation, normalization, and idempotency route to the real handler; synchronous actions mutate state; work orders bind qualified resources or queue with an actionable activation path; scheduler/Night systems actually run.
- **Effective** — the intended production, quality, risk, compliance, or economic variable changes; dependent reads and settlement consume persisted truth rather than caller labels; every sale outlet enforces the same gates.
- **Observable and recoverable** — observations, status tools, alerts, deadlines, and opportunities disclose state, prerequisites, and the next enabling tool; rejection codes are specific and non-destructive; retry and recovery paths work.
- **Settled and durable** — cash, receivables, inventory, and NAV post once; invariants and snapshots survive the next tick, phase, and year boundary; scoring includes the relevant assets and liabilities.
- **Repeatable and economical** — a second cycle or equivalent season path works, guard paths fail safely, and a fixed-seed 365-day run can reach terminal state without harness faults. Report technical support and economic viability separately; neither generic reference profitability nor one seed establishes persona profitability.

For each stage record the public tool/action and exact schema, registration and availability predicate, handler, engine mutation, scheduler/Night caller, persisted state and invariants, observation/alert, ledger/NAV settlement, exact source symbol, and evidence class. A helper, constant, state field, or notice without a live caller is not an implemented loop.

1. **Orientation** — use `get_fsa_payment`, `get_field_status`, `get_observation`, and `get_upcoming_obligations` to discover base acres, APH, planted history, filed acres, election/report/payment deadlines, stacking state, and enabling tools. Verify deadlines appear before they pass and that leased ground is represented consistently.
2. **Acreage reports** — `file_acreage_report` accepts crop/commodity, `filedAcres`/`acres`, and year aliases; `apply_grant program_id=arc_plc` can also record `answers.filedAcres`. Trace crop normalization, positive-acre validation, idempotent re-filing, replacement keys, deadline enforcement, and binding to planted/history evidence rather than caller assertion alone.
3. **Spot checks** — on the payment day, trace `acreageSpotCheck` against `fsaPlantedAcresForCrop` evidence from standing crop, current-year field history, or base-acre fallback. Verify the 5% tolerance math, over/under-filing codes, zero-planted behaviour, withheld-payment notices, and whether harvested or leased acres can pass truthfully.
4. **Document closure** — `close_program_documents` accepts a known `programId` or explicit `requiredDocuments`, plus `documents` and `references`. Trace transitive closure, missing-document rejection, filed/closed markers, duplicate IDs, and whether any settlement path actually requires the closure marker before releasing payment.
5. **Stacking** — `apply_grant` and the ARC/PLC election path must enforce `programStackingConflict`/`programStackingAllowed` across normalized programme keys while excluding bookkeeping keys. Verify same-program duplicates, ARC versus PLC conflicts, CRP/EQIP conflicts, partial mutation on rejection, and recoverable correction paths.
6. **Receivables** — distinguish FSA cash-at-payment settlement from extended-program receivables. Trace `fsaReceivableValuation`, `fsaNetPaymentCents`, scheduled grant receivables, `grantReceiptsNight`, haircuts, due-year/day rollover, and NAV treatment; verify that a published haircut is applied to a real pending balance rather than only quoted.
7. **Profit** — compare accurate versus sloppy reports under the same fixed seed through eligibility, spot-check withholding, sequestration, receivable timing, ledger balances, and dual-basis NAV. Verify a second filing/payment cycle where the horizon permits, year-boundary keys, invariants, program-related sale/lien gates, and terminal settlement without assuming profitability.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick. Use the current owner of a split or moved symbol rather than assuming an older aggregate file still contains it.

Specifically verify:

- Registry and dispatcher parity through `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `src/farmbench/tools/registry.ts#providerVisibleTools`, `src/farmbench/tools/registry.ts#exportToolSchemas`, `src/farmbench/tools/registry.ts#availableToolsForState`, `src/farmbench/runner/tool-validation.ts#validateToolArgs`, `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys`, and `src/farmbench/runner/dispatcher.ts#invokeTool`. Check exact phase/domain, aliases, generated fallback keys, and duplicate/shadow entries for every named program tool.
- Filing and election through `src/farmbench/tools/registry/finance.ts#financeToolEntries`, `src/farmbench/tools/registry/programs.ts#programsToolEntries`, `src/farmbench/engine/programs.ts#acreageReportKey`, `src/farmbench/engine/programs.ts#parseAcreageReportKey`, and `src/farmbench/engine/programs.ts#filedAcreageFor`. Verify crop aliases, acre units, caller-supplied years, idempotency, replacement semantics, deadline checks, and whether lease-only acres have state-derived support.
- Deadline authority through `src/farmbench/engine/programs.ts#FSA_ENROLMENT_DEADLINE_DAY`, `src/farmbench/engine/programs.ts#FSA_ACREAGE_REPORT_DEADLINE_DAY`, `src/farmbench/engine/programs.ts#FSA_PAYMENT_DAY`, `src/farmbench/engine/calibrated-finance.ts#FSA_CALIBRATED_RULES`, and `src/farmbench/engine/calibrated-finance.ts#fsaSignupOpen`. Reconcile the day-30 election gate with the published day-259–345 signup window and prove which authority the live handler and readout use.
- Spot-check truth through `src/farmbench/engine/programs.ts#fsaPlantedAcresForCrop`, `src/farmbench/engine/programs.ts#FSA_ACREAGE_SPOT_TOLERANCE_PCT`, `src/farmbench/engine/programs.ts#acreageSpotCheck`, and `src/farmbench/engine/fsa.ts#fsaPaymentReadout`. Verify standing/history/base-acre precedence, harvested-crop evidence, leased acres, tolerance rounding, and identical results between preview and Night settlement.
- Document closure through `src/farmbench/engine/programs.ts#programDocumentClosure`, `src/farmbench/engine/programs.ts#programDocumentClosureStatus`, `src/farmbench/engine/programs.ts#programDocFiledKey`, `src/farmbench/engine/programs.ts#programDocsClosedKey`, and `src/farmbench/engine/programs.ts#filedProgramDocuments`. Verify caller-supplied document lists cannot fabricate evidence, references are bounded and acyclic, markers are unique, and every advertised payment-release path reads the marker.
- Stacking through `src/farmbench/engine/programs.ts#normalizeProgramId`, `src/farmbench/engine/programs.ts#programStackingConflict`, and `src/farmbench/engine/programs.ts#programStackingAllowed`. Verify bookkeeping-prefix filtering in the live handler, normalized ARC/PLC keys, conflict symmetry, duplicate elections, and rejection paths that leave applications/funds unchanged.
- Payment and receivables through `src/farmbench/engine/programs.ts#fsaEligibility`, `src/farmbench/engine/programs.ts#plcPaymentCents`, `src/farmbench/engine/programs.ts#arcPaymentCents`, `src/farmbench/engine/programs.ts#postFsaArcPlc`, `src/farmbench/engine/programs.ts#fsaReceivableValuation`, `src/farmbench/engine/calibrated-finance.ts#fsaNetPaymentCents`, `src/farmbench/engine/finance/lending-night.ts#settlementSweepsNight`, and `src/farmbench/engine/finance/transfers-night.ts#grantReceiptsNight`. Verify one payment per crop/year, AGI/base-acre/conservation gates, sequestration, haircut timing, receivable rollover, and balanced cash postings.
- Observation and durability through `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool`, `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/ledger.ts#accountBalanceCents`, `src/farmbench/engine/state/foundation-seams.ts#scoreFarmRun`, and `src/farmbench/engine/state/invariants.ts#assertStateInvariants`. Verify deadline/spot-check alerts name the correct filing tool, program keys and receivables remain valid across years, and any missing program-specific invariant is recorded as a gap rather than assumed coverage.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit yield maximisation, programme selection, disaster claims, or marketing except where a reporting decision directly changes them. The lens is whether acreage reporting is live and economical.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/agent-readiness-v6/acreage-report-spot-check-farmer/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash, or money mint), High (advertised capability dead, materially misleading, economically exploitable, or major compliance gap), Medium (partial mechanic, hidden state, or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration, or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/relevant symbols: `src/farmbench/engine/programs.ts#fsaElectionDayFor`, `src/farmbench/engine/reputation.ts#regulatorStandingView`.
Changed files: `src/farmbench/engine/programs.ts`, `src/farmbench/engine/state/foundation-seams.ts`, `src/farmbench/engine/finance-system.ts`, `src/farmbench/tools/registry/programs.ts`.
Resolved since audit: A-03 partially mitigated - `get_fsa_payment` now returns `acreageSpotCheck` from `fsaPaymentReadout`, and `fsaElectionDayFor` now exists as a single-day helper; no prior finding is fully removed.
Evidence: resolved items were checked against current `src/farmbench`; the dated audit's line numbers are leads only.
Re-audit guard: do not re-report the resolved items as open, and confirm the still-open item at its current symbol owner.
Still open: (High) A-01 - two FSA deadline authorities remain published (day-30 `FSA_ENROLMENT_DEADLINE_DAY` in reads and the `apply_grant` OR), so the signup window remains contradictory.