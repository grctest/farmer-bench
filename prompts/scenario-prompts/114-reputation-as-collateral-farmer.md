# Prompt: The reputation-as-collateral farmer

You are auditing FarmBench for agentic readiness under **one narrow production strategy: the agent deliberately builds counterparty reputation to earn better elevator terms, lower professional fees and fewer buyer-standing blocks across the season**. Existing personas treat standing as an output, not as the whole edge.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, and `lat.md/tools.md` as the current implementation map (`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, and `lat.md/navigation.md` are absent from this checkout); do not read `plans/` or `deferred/` to establish current status.

Focus especially on:

- `lat.md/community-welfare.md#Counterparty reputation` — score sources and multipliers.
- `lat.md/community-welfare.md#Community standing` — neighbour and buyer interaction.
- `lat.md/compliance-trade.md#Chain audit and verification` — audit evidence behind standing.
- `lat.md/marketing-channels.md#Elevator and freight` — terms and buyer bands.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders and the public tool surface are supposed to work, and what this narrow strategy is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this narrow strategy profitably. Choose and record a fixed seed, ruleset, opening scenario and horizon; do not assume seed 1 profitability or generic reference profitability proves the strategy works.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility, but cannot prove that a dispatcher path succeeds.

## 3. Trace the entire end-to-end operational loop

Classify a stage as **fully functional** only when all applicable gates pass:

- **Exposed** — standing tools are provider-visible across elevator, input, vet and contractor domains.
- **Reachable** — real, documented actions raise standing; a caller cannot self-attest a score.
- **Executed** — each action writes one standing record from state with a unique id.
- **Effective** — `counterpartyReputationMultipliers` changes price, terms and service fees, and `buyerStandingBlock` gates a sale.
- **Observable and recoverable** — score bands and next enabling tool are disclosed; a low score has a remediation path.
- **Settled and durable** — standing effects persist through the tick and year boundary and reconcile with NAV.
- **Repeatable and economical** — a default is remembered, and a second season starts from persisted standing.

For each stage record the public tool or action and exact schema, registration and availability predicate, handler, engine mutation, scheduler or Night caller, persisted state and invariants, observation or alert, ledger or NAV settlement, exact source symbol, and evidence class. A helper, constant, state field or notice without a live caller is not an implemented loop.

Walk every stage and decide whether the described reality is actually present, reachable and consequential:

1. **Score authority** — `counterpartyReputationMultipliers` derives every multiplier from persisted events, not a caller label.
2. **Elevator terms** — better standing really changes price or terms at the elevator outlet.
3. **Service fees** — vet, nutritionist and contractor fees fall with standing through the documented multiplier.
4. **Buyer block** — `buyerStandingBlock` refuses a sale at a suspended buyer and returns the enabling alternative.
5. **Default memory** — `recordDefaultReputation` remembers a default across seasons and cannot be cleared by a caller.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler to engine mutation to scheduler/Night to observation to ledger/scoring to invariants. Search for callers of every named helper. Specifically verify:

- `src/farmbench/engine/reputation.ts#counterpartyReputationMultipliers`, `src/farmbench/engine/buyer-standing.ts#buyerStandingBlock`, `src/farmbench/engine/buyer-standing.ts#regulatorComplianceFactor`, `src/farmbench/engine/reputation.ts#recordDefaultReputation` — that standing is live.
- `src/farmbench/tools/registry/community.ts`, `src/farmbench/engine/market-system.ts`, `src/farmbench/engine/scoring.ts#computeNav` — that it reaches price, fees and value.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit unrelated tech trees except where this strategy directly depends on them. Hired labour and contractors are capacity inputs, not management simulations.

## 6. Deliverables

Write results to `prompt_results/agent-readiness-v6/reputation-as-collateral-farmer/` under `prompt_results/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical, High, Medium or Low with an exact file/symbol fix and a proposed positive and negative regression scenario per finding. Do not modify source, tests, catalogs, configuration or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/relevant symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/reputation.ts#regulatorStandingView`.
Changed files: `src/farmbench/engine/reputation.ts`, `src/farmbench/engine/consultation.ts`, `src/farmbench/engine/credit.ts`, `src/farmbench/tools/registry/consultation.ts`.
Resolved since audit: No prior folder and no claim removed as resolved; `counterpartyReputationMultipliers`, `buyerStandingBlock`, `regulatorComplianceFactor` and `recordDefaultReputation` are live, and `regulatorStandingView` is published in `observe-views.ts`.
Evidence: resolved items were checked against current `src/farmbench`; the dated audit's line numbers are leads only.
Re-audit guard: do not re-report the resolved items as open, and confirm the still-open item at its current symbol owner.
Still open: (Medium) REP-01 - `requestConsultation` discounts only the vet fee; nutritionist/agronomist standing multipliers are published in status but never reduce cash; REP-02 - a score-band buyer blacklist has no remediation path.