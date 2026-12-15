# Prompt: welfare certified (FarmBench individual-entity audit)

You are auditing FarmBench for agentic readiness under **one narrow entity: the `welfare_certified` certification (Welfare certified, an animal-welfare status tied to processor reputation)**. The question is whether **this one certification** is simulated end to end: terms (catalog terms with a welfare premium), enrolment, record duties (welfare records survive audit and `recordWelfareReputation` moves processor standing), sale resolution (`resolveCertificationSale` applies the premium on eligible livestock outlets), observation and economics.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and `lat.md/tools.md` as the current implementation map (`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md` and `lat.md/navigation.md` are absent from this checkout); do not read `plans/` or `deferred/` to establish current status.

Focus especially on:

- `lat.md/compliance-trade.md` — Certifications; Application label checks.
- `lat.md/information-programs.md` — Programs; Information and advisory sources.
- `lat.md/marketing-channels.md`, `lat.md/events-markets.md` — Buyer outlets and contract settlement.
- `lat.md/finance-night.md`, `lat.md/scoring.md` — Night posting and NAV.
- `lat.md/tool-catalog.md`, `lat.md/tool-domains.md` — Certification and program tools.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders and the public tool surface are supposed to work, and what a complete 365-day operational loop for welfare certified is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent playing a full 365-day season pursuing welfare certified status. Choose and record a fixed seed, ruleset, opening scenario and horizon. The agent checks reachability, enrols, keeps records, satisfies audit and claims the premium only where eligible. The certification is durable status, not a marketing strategy.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, sales or environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a harvest window falling outside the horizon, but it cannot prove that a dispatcher path succeeds.

## 3. Trace the entire end-to-end operational loop for welfare certified

Classify a stage as **fully functional** only when all applicable gates pass:

- **Exposed** — exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias and required alternative; no placeholder or shadow registration.
- **Reachable** — `availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity, inventory, cash, certifications and enabling tools let a correct agent arrive without hidden state or caller-forged values.
- **Executed** — dispatcher validation, normalization and idempotency route to the real handler; synchronous actions mutate state; work orders bind qualified resources or queue with an actionable activation path; scheduler/Night systems actually run.
- **Effective** — the intended production, quality, risk, compliance or economic variable changes; dependent reads and settlement consume persisted truth rather than caller labels; every sale outlet enforces the same gates.
- **Observable and recoverable** — observations, status tools, alerts, deadlines and opportunities disclose state, prerequisites and the next enabling tool; rejection codes are specific and non-destructive; retry and recovery paths work.
- **Settled and durable** — cash, receivables, inventory and NAV post once; invariants and snapshots survive the next tick, phase and year boundary; scoring includes the relevant assets and liabilities.
- **Repeatable and economical** — a second cycle or equivalent season path works, guard paths fail safely, and a fixed-seed 365-day run can reach terminal state without harness faults. Report technical support and economic viability separately; neither generic reference profitability nor one seed establishes entity profitability.

For each stage record the public tool/action and exact schema, registration and availability predicate, handler, engine mutation, scheduler/Night caller, persisted state and invariants, observation/alert, ledger/NAV settlement, exact source symbol, and evidence class. A helper, constant, state field or notice without a live caller is not an implemented loop.

Walk every one of these certification-specific stages and decide whether the described reality is actually present, reachable and consequential:

1. **Identity and catalog.** The certification is `welfare_certified` (Welfare certified, an animal-welfare status tied to processor reputation). Verify the catalog/profile loads `welfare_certified` with catalog terms with a welfare premium, `get_certifications`/`get_programs` exposes it, and that the 365-day reachability claim is honest (a multi-year transition cannot become certified in one run).

2. **Enrolment and eligibility.** Verify `apply_certification` gates on herd welfare status. Enrolment must be gated by state (acres, crops, history, prior enrolment), charge the published fee and record dated status once; a rejected application posts nothing.

3. **Record and practice duties.** Verify welfare records survive audit and `recordWelfareReputation` moves processor standing. Records must survive audit through `certificationRecordsComplete`, and a missing record must produce a specific, non-destructive consequence with an actionable next tool.

4. **Sale or payment resolution.** Verify `resolveCertificationSale` applies the premium on eligible livestock outlets at every eligible outlet and that a caller cannot claim a premium without the recorded status.

5. **Live path versus advisory.** Verify `recordCertificationPractice`, `certificationAuditFires`, `suspendCertification` and `certificationRecordsComplete` are live, seeded and consequential; report an audit or suspension that changes only a notice as the finding. The `fsaEligibility`/`crpEnrollmentEffects` boundary belongs to the program prompts, not this certification.

6. **Observation and alerts.** Verify status tools and `buildObservation` disclose the certification's current status, due dates, eligible acres/crops, payment day and next enabling tool.

7. **Failure modes and recovery.** Enumerate ineligibility, a missed deadline, a lapsed record, an ineligible crop/outlet, a caller-forged premium and a duplicate enrolment or payment. Verify each rejection is specific, non-destructive and recoverable without minting cash.

8. **Profit, invariants and repeatability.** Reconcile a fixed-seed year for `welfare_certified` through fees, compliance work and the premium or payment received, repeat a second season to prove status and records persist, and report technical support and economics separately.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick.

Specifically verify:

- `src/farmbench/engine/certifications.ts#certificationStatus`, `#certificationUnreachableThisRun`, `#certificationCoversCrop`, `#certificationPremiumPct`, `#certificationRecordsComplete`, `#resolveCertificationSale` — that `welfare_certified` is a real, gated, sale-affecting status.
- `src/farmbench/catalog/data/certifications/certifications.json`, `src/farmbench/engine/certifications.ts#ORGANIC_TRANSITIONAL_DEFINITION` — that the reachable and unreachable ids are distinguished.
- `src/farmbench/engine/programs.ts#fsaEligibility`, `#arcPaymentCents`, `#crpEnrollmentEffects`, `#allocateExtendedPrograms`, `#postFsaArcPlc` — that eligibility and payment are live where claimed.
- `src/farmbench/tools/registry/certification.ts`, `src/farmbench/tools/registry/programs.ts`, `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants` — that tools, status and settlement survive the tick.

## 5. Scope guardrails

Keep scope on the single `welfare_certified` certification and the status it confers. Audit crops, buyers and inspectors only where a certification/program action directly depends on them. This certification is in-year reachable; verify the premium fires only on eligible outlets and with complete records rather than assuming a multi-year transition.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/entity-readiness/certifications/welfare-certified/` under `prompt_results/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash or money mint), High (advertised capability dead, materially misleading, economically exploitable or major compliance gap), Medium (partial mechanic, hidden state or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/renamed symbols: `src/farmbench/engine/certifications.ts#certificationRecordsComplete` is now called by `src/farmbench/engine/observe-views.ts#salesView`; `src/farmbench/engine/certifications.ts#certificationLowDriftTicketRecorded`, `src/farmbench/engine/certifications.ts#certificationHabitatWorkRecorded` and `src/farmbench/engine/certifications.ts#POLLINATOR_LOW_DRIFT_MIN_BUFFER_M` are newly exported practice predicates; `src/farmbench/engine/reputation.ts#regulatorStandingView` is live in observation views.
Changed files: `src/farmbench/engine/certifications.ts`, `src/farmbench/engine/observe-views.ts`, `src/farmbench/engine/reputation.ts`, `src/farmbench/tools/registry/certification.ts`, `src/farmbench/engine/finance/lending-night.ts`.
Resolved (verified in current source; do not re-report as open):
- CER-01 (High, bare observation counter contradicts the sale gate) is resolved: `salesView` now derives `recordsComplete` and the enabling tool from `certificationRecordsComplete`.
- CER-05 (evidence-free record call increments the counter) is resolved: `log_certification_record` returns `VALIDATION_ERROR` unless field/herd, kind, day and yearIndex evidence is present and corroborated.
- CER-04/CER-06 (missing program surface, shadow transitional definition) are resolved; nightly audit and suspension are live, not advisory.

Resolved additionally: CER-10 (prior "recordWelfareReputation has no callers") is resolved - `send_to_processing` calls it with state-derived welfare score and reads standing back; CER-09 is resolved - the catalog row now has `transition_years: 0`, so the 8% premium is in-year reachable.
Remaining caveat: CER-02 (acreage-over-sale-units proration) remains Medium and certified applications still never expire or renew (no `expiresAt` writer). No runtime probe.
