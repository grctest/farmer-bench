# Prompt: The negotiated-sale-and-lease marketer farmer

You are auditing FarmBench for agentic readiness under **one narrow production strategy: the agent uses multi-round negotiation to set both crop-sale price and lease rent, rather than accepting posted bids**. No existing persona exercises the reservation-price, relationship and session-expiry rules across two domains.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, and `lat.md/tools.md` as the current implementation map (`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, and `lat.md/navigation.md` are absent from this checkout); do not read `plans/` or `deferred/` to establish current status.

Focus especially on:

- `lat.md/enterprise-economics.md#Options and negotiation` — sessions, reservation and bands.
- `lat.md/tool-domains.md#Negotiation session redaction` — what the agent may see.
- `lat.md/land-water.md#Leases` — negotiated rent and notices.
- `lat.md/marketing-channels.md#Direct channels` — sale paths that consume a negotiated price.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders and the public tool surface are supposed to work, and what this narrow strategy is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this narrow strategy profitably. Choose and record a fixed seed, ruleset, opening scenario and horizon; do not assume seed 1 profitability or generic reference profitability proves the strategy works.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility, but cannot prove that a dispatcher path succeeds.

## 3. Trace the entire end-to-end operational loop

Classify a stage as **fully functional** only when all applicable gates pass:

- **Exposed** — exactly one registry entry; correct phase and domain; provider-visible; exported schema admits every handler action, argument, alias and required alternative; no placeholder or shadow registration.
- **Reachable** — `availableToolsForState`, active-domain and opening-state prerequisites, phase locks, capacity, inventory, cash, certifications and enabling tools let a correct agent arrive without hidden state or caller-forged values.
- **Executed** — dispatcher validation, normalization and idempotency route to the real handler; synchronous actions mutate state; work orders bind qualified resources or queue with an actionable activation path; scheduler and Night systems actually run.
- **Effective** — the intended production, quality, risk, compliance or economic variable changes; dependent reads and settlement consume persisted truth rather than caller labels; every sale outlet enforces the same gates.
- **Observable and recoverable** — observations, status tools, alerts, deadlines and opportunities disclose state, prerequisites and the next enabling tool; rejection codes are specific and non-destructive; retry and recovery paths work.
- **Settled and durable** — cash, receivables, inventory and NAV post once; invariants and snapshots survive the next tick, phase and year boundary; scoring includes the relevant assets and liabilities.
- **Repeatable and economical** — a second cycle or equivalent season path works, guard paths fail safely, and a fixed-seed 365-day run can reach terminal state without harness faults. Report technical support and economic viability separately.

For each stage record the public tool or action and exact schema, registration and availability predicate, handler, engine mutation, scheduler or Night caller, persisted state and invariants, observation or alert, ledger or NAV settlement, exact source symbol, and evidence class. A helper, constant, state field or notice without a live caller is not an implemented loop.

Walk every stage and decide whether the described reality is actually present, reachable and consequential:

1. **Session opening** — the agent opens a buyer and a landlord session with a seeded reservation that is hidden from the prompt.
2. **Counterquotes** — `submitNegotiationOffer` returns bounded counterquotes from state and relationship, not a caller-chosen price.
3. **Relationship** — `negotiationRelationshipFactor` changes terms from persisted standing and remembers a concession across rounds.
4. **Acceptance** — an agreed price settles the crop sale once; a negotiated rent binds the lease with notices and a unique id.
5. **Expiry** — an expired session cannot renew a lease or set a price from a stale quote, and a fresh session is the enabling tool.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler to engine mutation to scheduler/Night to observation to ledger/scoring to invariants. Search for callers of every named helper. Specifically verify:

- `src/farmbench/engine/negotiation.ts#submitNegotiationOffer`, `src/farmbench/engine/negotiation.ts#seededReservationPriceCents`, `src/farmbench/engine/negotiation.ts#negotiationRelationshipFactor`, `src/farmbench/tools/registry/advanced-systems.ts#negotiationToolEntries` — that sessions are live and redacted.
- `src/farmbench/tools/registry/leases.ts`, `src/farmbench/engine/market-system.ts`, `src/farmbench/engine/scoring.ts#computeNav` — that negotiated price and rent reach one settlement each.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit unrelated tech trees except where this strategy directly depends on them. Hired labour and contractors are capacity inputs, not management simulations.

## 6. Deliverables

Write results to `prompt_results/agent-readiness-v6/negotiated-sale-and-lease-marketer-farmer/` under `prompt_results/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical, High, Medium or Low with an exact file/symbol fix and a proposed positive and negative regression scenario per finding. Do not modify source, tests, catalogs, configuration or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/relevant symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/credit.ts#lenderStandingTermFactor`.
Changed files: `src/farmbench/engine/reputation.ts`, `src/farmbench/engine/credit.ts`, `src/farmbench/engine/market-system.ts`, `src/farmbench/engine/finance-system.ts`.
Resolved since audit: reservation redaction centralized in `publicNegotiationSessions`, Night expiry sweep wired (`expireNegotiationSessions` at financial-lifecycle.ts:215), caller-forged fair price/standing/price/reserve ignored, and F108-01 resolved (conceded rounds update `relationshipScore`/`relationshipFactor`).
Evidence: resolved items were checked against current `src/farmbench`; the dated audit's line numbers are leads only.
Re-audit guard: do not re-report the resolved items as open, and confirm the still-open item at its current symbol owner.
Still open: (High) NEG-01 - lease negotiation cannot be opened (`catalogSubjectMarkCents` has no `lease` branch), so negotiated rent never binds; (Low) NEG-02 - accepted sessions never go stale before settlement.