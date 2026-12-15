# Prompt: The ecosystem program `eco-carbon-cover` (single-program entity audit) (FarmBench individual-entity audit)

You are auditing FarmBench for agentic readiness under **one narrow entity: the catalog program `eco-carbon-cover`**. The question is whether this single program enrolls eligible acres, verifies practice evidence, pays a state-derived credit and carries clawback and NAV correctly. FSA ARC/PLC, CRP, ecosystem-credit, disaster-aid and cost-share programs all have dedicated program prompts today.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and `lat.md/tools.md` as the current implementation map (`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md` and `lat.md/navigation.md` are absent from this checkout); do not read `plans/` or `deferred/` to establish current status.

Focus especially on:

- `lat.md/plan-prompts.md#Financial, input and certification entities` (absent from this checkout) — program and certification entity audit contract.
- `lat.md/agent-readiness.md#Certified and ecosystem-services farmer` (absent from this checkout) — the ecosystem-services production lens.
- `lat.md/marketing-channels.md#Ecosystem markets` — credit verification and permanence.
- `lat.md/entity-readiness-implementation.md#Finance, certification and program authority fixes` (absent from this checkout) — program authority fixes to re-verify.
- `lat.md/enterprise-economics.md#Ancillary income` — how the credit reaches income and NAV.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders and the public tool surface are supposed to work, and what a complete audit of this one entity is supposed to prove.

## 2. Adopt the persona

Adopt the perspective of an AI agent auditing one narrow FarmBench entity through the public tool surface. Choose and record a fixed seed, ruleset, opening scenario and horizon; do not assume seed 1 profitability or generic reference profitability proves the entity works.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, sales or environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility, but cannot prove that a dispatcher path succeeds.

## 3. Trace the entire end-to-end operational loop for this entity

Classify a stage as **fully functional** only when all applicable gates pass:

- **Exposed** — exactly one registry entry; correct phase and domain; provider-visible; exported schema admits every action, argument, alias and required alternative; no placeholder or shadow registration.
- **Reachable** — `availableToolsForState`, active-domain and opening-state prerequisites, phase locks, capacity, inventory, cash, certifications and enabling tools let a correct agent arrive without hidden state or caller-forged values.
- **Executed** — dispatcher validation, normalization and idempotency route to the real handler; synchronous actions mutate state; work orders bind qualified resources or queue with an actionable activation path; scheduler and Night systems actually run.
- **Effective** — the intended production, quality, risk, compliance or economic variable changes; dependent reads and settlement consume persisted truth rather than caller labels; every sale outlet enforces the same gates.
- **Observable and recoverable** — observations, status tools, alerts, deadlines and opportunities disclose state, prerequisites and the next enabling tool; rejection codes are specific and non-destructive; retry and recovery paths work.
- **Settled and durable** — cash, receivables, inventory and NAV post once; invariants and snapshots survive the next tick, phase and year boundary; scoring includes the relevant assets and liabilities.
- **Repeatable and economical** — a second cycle or equivalent season path works, guard paths fail safely, and a fixed-seed 365-day run reaches terminal state without harness faults. Report technical support and economic viability separately.

For each stage record the public tool or action and exact schema, registration and availability predicate, handler, engine mutation, scheduler or Night caller, persisted state and invariants, observation or alert, ledger and NAV settlement, exact source symbol, and evidence class. A helper, constant, state field or notice without a live caller is not an implemented loop.

Walk every one of these entity-specific stages and decide whether the described reality is actually present, reachable and consequential:

1. **Catalog identity** — the `eco-carbon-cover` terms load and `ecosystemPracticeEligible` accepts only the covered practice, rejecting a caller label.
2. **Enrollment** — `ecosystemEnrollmentRecordForSeason` persists one enrollment per field and season with published fee and short-term contract; duplicate or expired attempts fail safely.
3. **Evidence authority** — `verifyEcosystemCreditsFromState` reads persisted evidence and rejects hand-built `practiceVerified` or `loggedActions` flags.
4. **Payment** — `ecosystemCreditPaymentCents` pays once per acre-year with no caller price and a ledger entry surviving a tick.
5. **Clawback and NAV** — `ecosystemPermanenceClawback` debits a later reversal and credit value lands in NAV once with a visible verification deadline.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler to engine mutation to scheduler/Night to observation to ledger/scoring to invariants. Search for callers of every named helper. Specifically verify:

- `src/farmbench/engine/ecosystem-markets.ts#ecosystemPracticeEligible`, `src/farmbench/engine/ecosystem-markets.ts#ecosystemEnrollmentRecordForSeason` — that eligibility and enrollment are state-bound.
- `src/farmbench/engine/ecosystem-markets.ts#verifyEcosystemCreditsFromState`, `src/farmbench/engine/ecosystem-markets.ts#ecosystemCreditPaymentCents`, `src/farmbench/engine/ecosystem-markets.ts#ecosystemPermanenceClawback` — that evidence, payment and clawback are live.
- `src/farmbench/tools/registry/advanced-systems.ts#advancedSystemsToolEntries` — that enrollment tools are reachable.

## 5. Scope guardrails

Keep scope focused on this one entity and the systems that make it work. Do not audit unrelated enterprises except where this entity directly depends on them. Hired labour and contractors are capacity inputs here, not management simulations. If a mechanic is documented but advisory-only or unwired, finding and documenting that gap is the point of the audit.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/entity-readiness/programs/eco-carbon-cover/` under `prompt_results/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash or money mint), High (advertised capability dead, materially misleading, economically exploitable or major compliance gap), Medium (partial mechanic, hidden state or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/renamed symbols: `src/farmbench/engine/tax.ts#applyTaxElection`, `src/farmbench/engine/programs.ts#fsaElectionDayFor`, `src/farmbench/engine/certifications.ts#certificationHabitatWorkRecorded`, `src/farmbench/engine/events.ts#activeHazardCount`.
Changed files: `src/farmbench/engine/programs.ts`, `src/farmbench/engine/fsa.ts`, `src/farmbench/engine/tax.ts`, `src/farmbench/engine/certifications.ts`, `src/farmbench/engine/events.ts`, `src/farmbench/engine/emergency-response.ts`, `src/farmbench/engine/water-operations.ts`.
Resolved in current source (do not re-report as open):
- Recorded election days are recovered by `fsaElectionDayFor`, and `applyTaxElection` posts a once-guarded election keyed by `TAX_ELECTION_PREFIX`/`recordedTaxElectionAssetClass`.
- CRP/fsa resolved items hold: `crpEnrollmentEffects` has a production caller in `leases.ts` and Night cash posts under the calibrated band.
- Eco-program resolved items hold: `certificationHabitatWorkRecorded`/`certificationLowDriftTicketRecorded` bind habitat evidence to state; hand-built flags and caller prices are rejected.
Remaining caveats: EC-01 (the same acre-year can be paid twice through two records on one field) and EC-02..EC-09 (record-status gate, enrollment guards, caller-declared uncertainty, program enumeration, Night settlement window, NAV quirks) were still open in the matching audit; re-verify before closing. No runtime probe was performed.
