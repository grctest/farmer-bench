# Prompt: The specialist-consultant second-opinion farmer

You are auditing FarmBench for agentic readiness under **one narrow production strategy: the agent routinely buys specialist consultations, resolves conflicting second opinions and routes decisions through contract-review and union-advice gates**. No existing persona exercises advice staleness and second-opinion resolution across domains.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, and `lat.md/tools.md` as the current implementation map (`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, and `lat.md/navigation.md` are absent from this checkout); do not read `plans/` or `deferred/` to establish current status.

Focus especially on:

- `lat.md/information-programs.md#Professional consultations` — fees, lags, accuracy and caps.
- `lat.md/information-programs.md#Advice and rumours` — confidence bands and conflicts.
- `lat.md/compliance-trade.md#Employment compliance and PPE` — union-advice payroll gate.
- `lat.md/marketing-channels.md#Specialty contracts` — contract-review block at sale.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders and the public tool surface are supposed to work, and what this narrow strategy is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this narrow strategy profitably. Choose and record a fixed seed, ruleset, opening scenario and horizon; do not assume seed 1 profitability or generic reference profitability proves the strategy works.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility, but cannot prove that a dispatcher path succeeds.

## 3. Trace the entire end-to-end operational loop

Classify a stage as **fully functional** only when all applicable gates pass:

- **Exposed** — consultation booking, reply read and second-opinion tools are provider-visible with complete schemas.
- **Reachable** — cash and a real question let the agent book any specialist through the public surface.
- **Executed** — `requestConsultation` charges a fee, grades the brief and sets a reply day on the isolated stream.
- **Effective** — `resolveSecondOpinion` composes bounded suggestions without disclosing hidden truth, and `contractReviewBlock` gates a sale.
- **Observable and recoverable** — reply freshness, confidence and next enabling tool are disclosed; a stale reply fails closed.
- **Settled and durable** — fees post once and the advice state survives the tick and year boundary.
- **Repeatable and economical** — per-specialist caps prevent free omniscience and a second season cannot reuse a stale answer.

For each stage record the public tool or action and exact schema, registration and availability predicate, handler, engine mutation, scheduler or Night caller, persisted state and invariants, observation or alert, ledger or NAV settlement, exact source symbol, and evidence class. A helper, constant, state field or notice without a live caller is not an implemented loop.

Walk every stage and decide whether the described reality is actually present, reachable and consequential:

1. **Booking** — each specialist has a published fee, lag and accuracy cap; a caller-forged fee or reply is rejected.
2. **Reply** — a bounded, confidence-scored suggestion arrives on the due day and never reveals hidden farm state.
3. **Second opinion** — `resolveSecondOpinion` reconciles two replies from persisted state rather than taking the caller's preferred answer.
4. **Sale gate** — `contractReviewBlock` blocks a sale until a fresh review exists, with a specific enabling tool.
5. **Payroll gate** — union advice gates wage setting from a freshness-checked reply, and a stale reply forces rebooking.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler to engine mutation to scheduler/Night to observation to ledger/scoring to invariants. Search for callers of every named helper. Specifically verify:

- `src/farmbench/engine/consultation.ts#requestConsultation`, `src/farmbench/engine/consultation.ts#resolveSecondOpinion`, `src/farmbench/engine/consultation.ts#contractReviewBlock`, `src/farmbench/tools/registry/consultation.ts#consultationToolEntries` — that buying and resolving advice are live.
- `src/farmbench/tools/registry/markets.ts`, `src/farmbench/engine/consultation.ts#unionRepLabourBlock`, `src/farmbench/engine/scoring.ts#computeNav` — that advice gates reach sale and payroll.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit unrelated tech trees except where this strategy directly depends on them. Hired labour and contractors are capacity inputs, not management simulations.

## 6. Deliverables

Write results to `prompt_results/agent-readiness-v6/specialist-consultant-second-opinion-farmer/` under `prompt_results/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical, High, Medium or Low with an exact file/symbol fix and a proposed positive and negative regression scenario per finding. Do not modify source, tests, catalogs, configuration or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/relevant symbols: `src/farmbench/engine/consultation.ts#ConsultDeliverableKind`, `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`.
Changed files: `src/farmbench/engine/consultation.ts`, `src/farmbench/engine/reputation.ts`, `src/farmbench/engine/markets.ts`, `src/farmbench/tools/registry/consultation.ts`.
Resolved since audit: single consultation registry entry with action/alias schemas, `contractReviewBlock`/`unionRepLabourBlock` consumed in live sale/payroll handlers, caller-forged fee/reply rejected, per-specialist caps plus brief grading live, and F111-02 resolved (`providerVisibleTools` now includes alias entries).
Evidence: resolved items were checked against current `src/farmbench`; the dated audit's line numbers are leads only.
Re-audit guard: do not re-report the resolved items as open, and confirm the still-open item at its current symbol owner.
Still open: (Medium) F111-01 - `resolveSecondOpinion` is gated to agronomist/crop and nutritionist/nutrition and can clear from a seeded bulletin without a second paid reply; (Medium) F111-04 - `contractReviewBlock` is missing from `sell_spot` and `settle_elevator`.