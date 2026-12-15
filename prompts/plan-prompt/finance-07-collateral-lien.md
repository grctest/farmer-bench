# Prompt: collateral and lien release (FarmBench individual-entity audit)

You are auditing FarmBench for agentic readiness under **one narrow entity: the `collateral and lien` (Collateral, the pledge/release gate on every asset sale)**. The question is whether **this one instrument** is simulated end to end: terms and eligibility (`LENDER_COVENANTS`, `COVENANT_THRESHOLDS`, `COVENANT_CHECK_DAY = 306`, `GUARANTEE_FEE_BPS = 150`), the opening and pricing math (`lienSaleGuard` returns `SALE_REQUIRES_LIEN_RELEASE` at every current sale-outlet call site (enumerate them with grep; the shared guard in `src/farmbench/tools/registry/markets.ts` is one source)), nightly deadlines, covenant and lien gates, reputation consequences, observation and settlement.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, and `lat.md/tools.md` as the current implementation map (`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md` and `lat.md/navigation.md` are absent from this checkout); do not read `plans/` or `deferred/` to establish current status.

Focus especially on:

- `lat.md/finance.md`, `lat.md/finance-night.md` — Credit, debt, covenants, collateral and Night posting.
- `lat.md/information-programs.md`, `lat.md/events-markets.md` — Insurance, futures, forwards and options.
- `lat.md/enterprise-economics.md`, `lat.md/marketing-channels.md` — Negotiation, contracts and sale gates.
- `lat.md/scoring.md`, `lat.md/invariants.md` — NAV, receivables and state invariants.
- `lat.md/tool-catalog.md`, `lat.md/tool-domains.md` — Finance, insurance and market tools.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders and the public tool surface are supposed to work, and what a complete 365-day operational loop for collateral and lien release is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent playing a full 365-day season using a collateral. Choose and record a fixed seed, ruleset, opening scenario and horizon. The agent reads the terms, opens the position, honours deadlines and covenants, settles once and tracks standing. The instrument is financial state, not a hedging or financing strategy.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, sales or environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a harvest window falling outside the horizon, but it cannot prove that a dispatcher path succeeds.

## 3. Trace the entire end-to-end operational loop for collateral and lien release

Classify a stage as **fully functional** only when all applicable gates pass:

- **Exposed** — exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias and required alternative; no placeholder or shadow registration.
- **Reachable** — `availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity, inventory, cash, certifications and enabling tools let a correct agent arrive without hidden state or caller-forged values.
- **Executed** — dispatcher validation, normalization and idempotency route to the real handler; synchronous actions mutate state; work orders bind qualified resources or queue with an actionable activation path; scheduler/Night systems actually run.
- **Effective** — the intended production, quality, risk, compliance or economic variable changes; dependent reads and settlement consume persisted truth rather than caller labels; every sale outlet enforces the same gates.
- **Observable and recoverable** — observations, status tools, alerts, deadlines and opportunities disclose state, prerequisites and the next enabling tool; rejection codes are specific and non-destructive; retry and recovery paths work.
- **Settled and durable** — cash, receivables, inventory and NAV post once; invariants and snapshots survive the next tick, phase and year boundary; scoring includes the relevant assets and liabilities.
- **Repeatable and economical** — a second cycle or equivalent season path works, guard paths fail safely, and a fixed-seed 365-day run can reach terminal state without harness faults. Report technical support and economic viability separately; neither generic reference profitability nor one seed establishes entity profitability.

For each stage record the public tool/action and exact schema, registration and availability predicate, handler, engine mutation, scheduler/Night caller, persisted state and invariants, observation/alert, ledger/NAV settlement, exact source symbol, and evidence class. A helper, constant, state field or notice without a live caller is not an implemented loop.

Walk every one of these financial instrument-specific stages and decide whether the described reality is actually present, reachable and consequential:

1. **Identity and terms.** The instrument is `collateral and lien` (Collateral, the pledge/release gate on every asset sale). Verify its terms are catalog-/state-derived (`LENDER_COVENANTS`, `COVENANT_THRESHOLDS`, `COVENANT_CHECK_DAY = 306`, `GUARANTEE_FEE_BPS = 150`) and exposed by `get_lender_status` with state-derived values; a caller-supplied rate, price, premium or deadline is a finding.

2. **Opening and eligibility.** Verify the opening tool checks the published eligibility and capacity gates, charges or credits cash once, records the position with a unique id and dates, and that a rejected opening posts nothing.

3. **Pricing and settlement math.** Verify that the instrument is priced and settled from persisted state with integer cents, bounded inputs and the published constants, not from a caller label: `lienSaleGuard` returns `SALE_REQUIRES_LIEN_RELEASE` at every current sale-outlet call site (enumerate them with grep; the shared guard in `src/farmbench/tools/registry/markets.ts` is one source), and the prompt-cited aliases `record_collateral_pledge`/`record_lien_release` are registered tools that forward to `pledge_collateral`/`release_lien`. Provider schemas for the finance actions must admit the aliases `loanId`/`loan_id`, `rating`, `primePct`, `guaranteePct`, `downPaymentPct`, `consent` and the deadline labels `salesClosingDay`, `acreageReportDay`, `premiumDueDay`; a missing alias is a schema-parity finding even when the handler reads it.

4. **Nightly life and deadlines.** Verify the instrument's nightly or annual lifecycle (accrual, margin, premium decay, notice and payment days) runs in `src/farmbench/engine/finance/`/the relevant system, with a specific deadline and a non-destructive missed-deadline path.

5. **Cross-instrument gates.** Verify `lienSaleGuard`/`SALE_REQUIRES_LIEN_RELEASE`, covenant checks (`COVENANT_CHECK_DAY = 306`, thresholds 500,000¢ / 0.6 / 1.2 / 200,000¢), and insurance-maintained requirements gate the instrument at every relevant sale or payment outlet.

6. **Reputation and standing.** Verify `COUNTERPARTY`, `reputationPriceMultiplier`/`reputationTermsMultiplier`/`reputationServiceFeeMultiplier` and `recordDefaultReputation` change the terms from persisted standing rather than a caller label, and that a default is remembered.

7. **Observation and alerts.** Verify `get_lender_status` and `buildObservation` disclose the position, its terms, next payment or deadline, collateral status and the next enabling tool; a hidden covenant breach or margin call is agent friction.

8. **Failure modes and recovery.** Enumerate insufficient cash, ineligible collateral, a missed notice, a covenant breach, a caller-forged price, a duplicate settlement and a blocked sale. Verify each rejection is specific, non-destructive and recoverable without minting cash.

9. **Profit, invariants and repeatability.** Reconcile a fixed-seed 365-day year for `collateral and lien` through all cash flows, fees and the final settlement, repeat a second year to prove the position and standing persist, and report technical support and economics separately.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick.

Specifically verify:

- `src/farmbench/engine/lender.ts#LENDER_COVENANTS`, `#lienSaleGuard`, `#SALE_REQUIRES_LIEN_RELEASE`, `#COVENANT_THRESHOLDS`, `src/farmbench/tools/registry/finance-credit.ts` — that the 17 sale call sites honour lien release. 
- `src/farmbench/engine/insurance-engine.ts#createInsurancePolicy`, `#indemnityCents`, `src/farmbench/engine/options.ts#optionPremiumCentsPerUnit`, `#shouldExerciseOption`, `#settleOptionPosition`, `src/farmbench/engine/negotiation.ts#createNegotiationSession` — that the instrument's math is live and bounded.
- `src/farmbench/engine/markets.ts#ForwardMarketingContract`, `#FUTURES_INITIAL_MARGIN_RATE`, `src/farmbench/engine/market-system.ts#futuresSettlementEntries` — that forward and futures positions settle from market truth.
- `src/farmbench/engine/reputation.ts#COUNTERPARTY`, `#reputationPriceMultiplier`, `#recordDefaultReputation`, `src/farmbench/tools/registry/finance.ts`, `src/farmbench/tools/registry/finance-credit.ts` — that standing and tools are exposed once with complete schemas.
- `src/farmbench/engine/tick.ts#runTick`, `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#computeNav`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants` — that cash, receivables and NAV survive the tick and year boundary.

## 5. Scope guardrails

Keep scope on the single `collateral and lien` instrument and its cash flows. Audit farms, crops and buyers only where an instrument action directly depends on them. Note `scoreEventResponse` is documented as advisory with no scored effect; confirm before treating an event response as a payout. For `collateral and lien`: the cross-cutting gate that makes collateral more than a label.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/entity-readiness/finance/collateral-lien/` under `prompt_results/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash or money mint), High (advertised capability dead, materially misleading, economically exploitable or major compliance gap), Medium (partial mechanic, hidden state or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

- Re-derived from current source; dated audit IDs are cross-checked against today's `src/` and not re-reported as open.
- New: `src/farmbench/engine/lender.ts#hasWarehouseReceipt` and `#warehouseReceiptKey` now gate stored-lot collateral by a state-recorded receipt.
- Changed files: `src/farmbench/engine/lender.ts`, `src/farmbench/tools/input-schema-fallbacks.ts`, `src/farmbench/tools/registry/finance.ts`, `src/farmbench/tools/registry/finance-credit.ts`.
- Resolved in audit: LIEN-01 — canonical `pledge_collateral`/`release_lien`/`get_lender_status` schemas admit their handler-read aliases; do not re-report it.
- Verified present: `src/farmbench/engine/lender.ts#eligibleCollateralFromState`, covenant constants, idempotent pledge, payoff-gated release, 17 guarded sale outlets and NAV parity.
- Remaining caveat: LIEN-02 `whatIf` lender readout publishes a caller-influenced top-level `rateBps`; LIEN-04 alias tool names lack fallback arg keys.
- Further caveat: LIEN-03 sale-outlet enumeration is informational; no new mint path was found.
- Preserve the stages and deliverables above unchanged; use these citations when re-auditing current behavior.
