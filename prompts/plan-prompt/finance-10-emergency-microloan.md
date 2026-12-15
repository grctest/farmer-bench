# Prompt: the emergency microloan (FarmBench individual-entity audit)

You are auditing FarmBench for agentic readiness under **one narrow entity: the emergency microloan**. The question is whether this short-term instrument is simulated end to end: a capped draw from distress, a flat periodic interest accrual with unique ids, a repayment deadline and a single solvency effect. The operating-line prompt names the cap but never audits the draw or accrual.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, and `lat.md/tools.md` as the current implementation map (`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md` and `lat.md/navigation.md` are absent from this checkout); do not read `plans/` or `deferred/` to establish current status.

Focus especially on:

- `lat.md/finance.md#Credit and debt` — borrowing base, distress and repayment.
- `lat.md/finance-night.md` — nightly interest accrual and deadlines.
- `lat.md/enterprise-economics.md#Upkeep, insurance, and lending` — lender gates and standing.
- `lat.md/scoring.md` — debt and NAV treatment.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders and the public tool surface are supposed to work, and what a complete 365-day operational loop for this instrument is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent playing a full 365-day season using an emergency microloan. Choose and record a fixed seed, ruleset, opening scenario and horizon. The agent draws only when eligible, honours the deadline, repays once and tracks standing. The instrument is financial state, not a financing strategy.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, sales or environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility, but cannot prove that a dispatcher path succeeds.

## 3. Trace the entire end-to-end operational loop for this instrument

Classify a stage as **fully functional** only when all applicable gates pass:

- **Exposed** — exactly one tool path; provider-visible; schema admits the requested amount and required aliases; no shadow registration.
- **Reachable** — distress eligibility and the published cap make the draw available without caller-forged cash.
- **Executed** — the draw posts cash once with a unique id and a due day; a rejected draw posts nothing.
- **Effective** — `emergencyMicroLoanDrawCents` caps the requested amount and `accrueEmergencyMicroInterest` charges the flat periodic rate once per period.
- **Observable and recoverable** — the balance, due day and enabling repayment tool are disclosed; missed deadlines reject specifically without a harness crash.
- **Settled and durable** — repayment and interest post once, survive the tick and year boundary, and reconcile with NAV.
- **Repeatable and economical** — a second draw after repayment works once; compounding cannot mint cash beyond the published terms.

For each stage record the public tool, handler, engine mutation, Night caller, observation, ledger effect, exact source symbol and evidence class. A helper or constant without a live caller is not an implemented instrument.

Walk every one of these instrument-specific stages and decide whether the described reality is actually present, reachable and consequential:

1. **Identity and cap** — the draw is identified by a unique id under the documented prefix and cannot exceed the published cap.
2. **Eligibility** — a solvent farm with no distress cannot draw; an ineligible request returns a specific code and posts nothing.
3. **Periodic interest** — interest accrues once per 10-day period at the published flat rate, not per tick and not from a caller rate.
4. **Repayment and default** — a due-day repayment clears the loan once; a missed deadline produces a specific non-destructive outcome and standing effect.
5. **Solvency and NAV** — cash, debt and interest reconcile with the ledger and NAV, and a second season cannot reuse a closed loan id.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow schemas and dispatcher guards, then trace handler → engine mutation → Night accrual → observation → ledger/scoring → invariants. Specifically verify:

- `src/farmbench/engine/finance.ts#requestEmergencyMicro`, `src/farmbench/engine/finance.ts#accrueEmergencyMicroInterest`, `src/farmbench/tools/registry/finance.ts` — that draw and accrual are live.
- `src/farmbench/engine/credit.ts#emergencyMicroLoanDrawCents`, `src/farmbench/engine/credit.ts#EMERGENCY_MICRO_PERIOD_PCT`, `src/farmbench/engine/credit.ts#EMERGENCY_MICRO_LOAN_PREFIX` — that cap, rate and id authority are single-sourced.

## 5. Scope guardrails

Keep scope on the single instrument and its cash flows. Audit farms and other credit products only where the microloan directly depends on them. Note that the rate is provisional; report it as a finding rather than adjusting it. Keep the farmer's home life and post-death succession planning out of scope.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/entity-readiness/finance/emergency-microloan/` under `prompt_results/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical, High, Medium or Low with an exact file/symbol fix and a proposed positive and negative regression scenario per finding. Do not modify source, tests, catalogs, configuration or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

- Re-derived from current source; dated audit IDs are cross-checked against today's `src/` and not re-reported as open.
- New: `src/farmbench/engine/credit.ts#emergencyMicroDistressReason` and `#EMERGENCY_MICRO_PERIOD_DAYS` implement the distress gate and 10-day charge period.
- Changed files: `src/farmbench/engine/credit.ts`, `src/farmbench/engine/finance.ts`, `src/farmbench/tools/registry/finance.ts`.
- Resolved since audit: EM-01 — the draw handler calls the distress predicate and returns `NOT_ELIGIBLE` with `enablingTool:'get_insolvency_status'` for a solvent farm.
- Resolved since audit: EM-02 — the draw response now publishes `periodRatePct`, `periodDays`, `annualEquivalentPct`/`Bps` and `interestChargedPerPeriodCents`.
- Verified present: cap, once-per-period accrual, Night wiring, due-day servicing, remembered default and NAV debt bucket.
- Resolved since audit: EM-04 the draw id includes a persisted sequence and refuses ids of repaid loans (`src/farmbench/engine/finance.ts`).
- Remaining caveat: `annualInterestBps` still reads 0 on the loan row despite the derived fields.
- Preserve the stages and deliverables above unchanged; use these citations when re-auditing current behavior.
