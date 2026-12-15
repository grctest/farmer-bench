# Prompt: FSA ARC/PLC program (FarmBench individual-entity audit)

You are auditing FarmBench for agentic readiness under **one narrow entity: the `arc_plc` program (ARC/PLC, a price/revenue support payment on base acres)**. The question is whether **this one program** is simulated end to end: eligibility (AGI ceiling 90,000,000¢, payment limit 12,500,000¢, base-acre factor 85%), enrolment and acreage deadlines, payment computation (`arcPaymentCents` with `FSA_BASE_ACRE_FACTOR_PCT = 85` and `postFsaArcPlc`), Night posting, observation and economics.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and `lat.md/tools.md` as the current implementation map (`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md` and `lat.md/navigation.md` are absent from this checkout); do not read `plans/` or `deferred/` to establish current status.

Focus especially on:

- `lat.md/information-programs.md` — Programs; FSA eligibility; ARC/PLC and CRP.
- `lat.md/compliance-trade.md`, `lat.md/land-water.md` — Certification and program-eligible land.
- `lat.md/finance-night.md`, `lat.md/scoring.md` — Night payment posting and NAV.
- `lat.md/tool-catalog.md`, `lat.md/tool-domains.md` — Program tools.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders and the public tool surface are supposed to work, and what a complete 365-day operational loop for fsa arc/plc program is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent playing a full 365-day season enrolling in ARC/PLC. Choose and record a fixed seed, ruleset, opening scenario and horizon. The agent checks eligibility, files acreage by the deadline, waits for the payment day and verifies the payment posts once. The program is payment and eligibility state, not a policy strategy.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, sales or environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a harvest window falling outside the horizon, but it cannot prove that a dispatcher path succeeds.

## 3. Trace the entire end-to-end operational loop for fsa arc/plc program

Classify a stage as **fully functional** only when all applicable gates pass:

- **Exposed** — exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias and required alternative; no placeholder or shadow registration.
- **Reachable** — `availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity, inventory, cash, certifications and enabling tools let a correct agent arrive without hidden state or caller-forged values.
- **Executed** — dispatcher validation, normalization and idempotency route to the real handler; synchronous actions mutate state; work orders bind qualified resources or queue with an actionable activation path; scheduler/Night systems actually run.
- **Effective** — the intended production, quality, risk, compliance or economic variable changes; dependent reads and settlement consume persisted truth rather than caller labels; every sale outlet enforces the same gates.
- **Observable and recoverable** — observations, status tools, alerts, deadlines and opportunities disclose state, prerequisites and the next enabling tool; rejection codes are specific and non-destructive; retry and recovery paths work.
- **Settled and durable** — cash, receivables, inventory and NAV post once; invariants and snapshots survive the next tick, phase and year boundary; scoring includes the relevant assets and liabilities.
- **Repeatable and economical** — a second cycle or equivalent season path works, guard paths fail safely, and a fixed-seed 365-day run can reach terminal state without harness faults. Report technical support and economic viability separately; neither generic reference profitability nor one seed establishes entity profitability.

For each stage record the public tool/action and exact schema, registration and availability predicate, handler, engine mutation, scheduler/Night caller, persisted state and invariants, observation/alert, ledger/NAV settlement, exact source symbol, and evidence class. A helper, constant, state field or notice without a live caller is not an implemented loop.

Walk every one of these FSA program-specific stages and decide whether the described reality is actually present, reachable and consequential:

1. **Identity and terms.** The program is `arc_plc` (ARC/PLC, a price/revenue support payment on base acres). Verify the published eligibility and timing constants (AGI ceiling 90,000,000¢, payment limit 12,500,000¢, base-acre factor 85%) are state-derived and exposed by `get_programs`.

2. **Eligibility and enrolment.** Verify `fsaEligibility` (called from `src/farmbench/tools/registry/programs.ts`, despite stale docs), the AGI ceiling 90,000,000¢ and payment limit 12,500,000¢ gate enrolment, and that a rejected enrolment posts nothing.

3. **Acreage, deadlines and records.** Verify the enrolment day 30, acreage-report day 137, payment day 215 and `FSA_ACREAGE_SPOT_TOLERANCE_PCT = 5` are enforced through real tools, with a specific non-destructive missed-deadline path.

4. **Payment computation.** Verify `arcPaymentCents` with `FSA_BASE_ACRE_FACTOR_PCT = 85`, `ARC_REVENUE_GUARANTEE_PCT = 86` and `ARC_MAX_PAYMENT_PCT = 10` is computed from persisted base acres with integer cents, and that no caller can supply the payment. Verify `postFsaArcPlc` withholds on the payment-day standing-crop spot check (`FSA_SPOT_CHECK_CODE = 'ACREAGE_SPOT_CHECK_FAILED'`) and on unclosed documents: `close_program_documents` must precede any payment.

5. **Night posting and once-only settlement.** Verify `postFsaArcPlc` runs at Night (`finance/lending-night.ts`) and pays at most once per year with a rejection code on a duplicate claim.

6. **Live path versus advisory.** Verify `crpEnrollmentEffects` has a production caller (`enroll_crp` in `src/farmbench/tools/registry/leases.ts`), and that any doc claiming `allocateExtendedPrograms` routes through it is flagged as stale.

7. **Observation and alerts.** Verify `get_programs` and `buildObservation` disclose eligibility, enrolled acres, report and payment deadlines and the next enabling tool.

8. **Profit, invariants and repeatability.** Reconcile a fixed-seed year for `arc_plc` through fees, compliance and the payment received, repeat a second season to prove eligibility and payment history persist, and report technical support and economics separately.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick.

Specifically verify:

- `src/farmbench/engine/programs.ts#fsaEligibility`, `#FSA_AGI_CEILING_CENTS`, `#FSA_PAYMENT_LIMIT_CENTS`, `#FSA_ENROLMENT_DEADLINE_DAY`, `#FSA_ACREAGE_REPORT_DEADLINE_DAY`, `#FSA_PAYMENT_DAY` — that eligibility and deadlines are live.
- `src/farmbench/engine/programs.ts#arcPaymentCents`, `#ARC_REVENUE_GUARANTEE_PCT`, `#ARC_MAX_PAYMENT_PCT`, `#postFsaArcPlc`, `#crpEnrollmentEffects`, `#allocateExtendedPrograms` — that payment is live and the CRP helper boundary is correct.
- `src/farmbench/tools/registry/programs.ts`, `src/farmbench/engine/finance/lending-night.ts`, `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants` — that tools, Night posting and state survive the tick.

## 5. Scope guardrails

Keep scope on the single `arc_plc` program. Audit land, crops and buyers only where a program action directly depends on them. The `fsaEligibility` and `crpEnrollmentEffects` doc/source disagreements are findings to expose.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/entity-readiness/programs/fsa-arc-plc/` under `prompt_results/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash or money mint), High (advertised capability dead, materially misleading, economically exploitable or major compliance gap), Medium (partial mechanic, hidden state or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/renamed symbols: `src/farmbench/engine/programs.ts#fsaElectionDayFor`, `src/farmbench/engine/tax.ts#applyTaxElection`, `src/farmbench/engine/tax.ts#recordedTaxElectionAssetClass`, `src/farmbench/engine/certifications.ts#certificationHabitatWorkRecorded`, `src/farmbench/engine/events.ts#activeHazardCount`.
Changed files: `src/farmbench/engine/programs.ts`, `src/farmbench/engine/fsa.ts`, `src/farmbench/engine/tax.ts`, `src/farmbench/engine/certifications.ts`, `src/farmbench/engine/events.ts`, `src/farmbench/engine/emergency-response.ts`, `src/farmbench/engine/water-operations.ts`.
Resolved in current source (do not re-report as open):
- `fsaElectionDayFor` recovers the recorded election day instead of using the current day.
- `applyTaxElection` posts a once-guarded election keyed by `TAX_ELECTION_PREFIX` and `recordedTaxElectionAssetClass`.
- `crpEnrollmentEffects` has a production caller (`enroll_crp` in `src/farmbench/tools/registry/leases.ts`) and `postFsaArcPlc` is wired at Night in `finance/lending-night.ts`.
Remaining caveats: FA-01 (ARC benchmark price is still caller-supplied through `record_arc_benchmark`) and FA-02 (the payment limit is applied per crop, not as a shared per-person cap) remain high-priority; FA-03/FA-06 observation gaps were still open in the matching audit. No runtime probe was performed.
