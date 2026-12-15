# Prompt: The farm lender (FarmBench individual-entity audit)

You are auditing FarmBench for agentic readiness under **one narrow entity: the `farm_lender` credit relationship**. This is not the whole finance system, a credit-application persona, a generic banking simulation, or a whole-farm solvency review. The question is whether this **one counterparty** is simulated end to end: the split between the named lenders in `lenders.json` and the real behavior in `src/farmbench/engine/lender.ts`, the day 1–30 review window and day 275 operating-line due date and day 306 covenant check, the six-document package and seven covenants, the incomplete-package and breach penalties, the pledge/lien release sale gate, guarantee pricing, the exposure thresholds, the four standing bands and the seven credit tools. Everything about the lender relationship that a benchmark farmer would need to reason about is in scope; everything else is out of scope except where credit directly depends on it.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md` and the `lat.md/lat.md` index as the current implementation map (`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md` and `lat.md/navigation.md` are absent from this checkout); do not read `plans/` or `deferred/` to establish current status.

Focus especially on:

- `lat.md/finance.md`, `lat.md/finance-night.md` — credit packages, covenants, guarantees, liens, ledger and Night settlement.
- `lat.md/enterprise-economics.md` — working capital, D/NAV, current ratio, capex cap and NAV effects.
- `lat.md/catalog-loaders.md`, `lat.md/catalog.md` — the `lenders.json` stub versus code-driven lender state.
- `lat.md/compliance-trade.md`, `lat.md/invariants.md` — lien release gates, stands and state validity.
- `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/tool-plumbing.md` — the credit tools, schemas, availability and fallbacks.
- `lat.md/scheduler.md`, `lat.md/scoring.md` — review/covenant windows and what scoring counts.
- `lat.md/providers.md` — counterparty standing and reputation bands.

From these documents first, understand how the credit surface, the four-phase/365-day clock, review and covenant windows and the public tool schemas are supposed to work, and what a complete lender engagement is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls and dealing with the lender: request credit, file a six-document package inside the review window, watch covenants at the day 306 check, manage pledges and lien releases, and handle denial, returned payment and supplier holds. Choose and record a fixed seed, ruleset, opening scenario and horizon; do not assume seed 1 profitability or generic reference profitability proves this counterparty works. The agent reads its working capital, D/NAV and current ratio, decides whether the package is complete or accepts the 80% limit and +1 pt spread, watches the day 275 due and day 306 check, and reconciles fees, waiver charges and guarantee pricing against cash and NAV. It does not run a bank; it buys credit and checks that the terms and gates are real.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, sales or environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a harvest window falling outside the horizon, but it cannot prove that a dispatcher path succeeds.

## 3. Trace the entire end-to-end operational loop for the farm lender

Classify a stage as **fully functional** only when all applicable gates pass:

- **Exposed** — exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias and required alternative; no placeholder or shadow registration.
- **Reachable** — `availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity, inventory, cash, certifications and enabling tools let a correct agent arrive without hidden state or caller-forged values.
- **Executed** — dispatcher validation, normalization and idempotency route to the real handler; synchronous actions mutate state; work orders bind qualified resources or queue with an actionable activation path; scheduler/Night systems actually run.
- **Effective** — the intended production, quality, risk, compliance or economic variable changes; dependent reads and settlement consume persisted truth rather than caller labels; every sale outlet enforces the same gates.
- **Observable and recoverable** — observations, status tools, alerts, deadlines and opportunities disclose state, prerequisites and the next enabling tool; rejection codes are specific and non-destructive; retry and recovery paths work.
- **Settled and durable** — cash, receivables, inventory and NAV post once; invariants and snapshots survive the next tick, phase and year boundary; scoring includes the relevant assets and liabilities.
- **Repeatable and economical** — a second cycle or equivalent season path works, guard paths fail safely, and a fixed-seed 365-day run can reach terminal state without harness faults. Report technical support and economic viability separately; neither generic reference profitability nor one seed establishes entity profitability.

For each stage record the public tool/action and exact schema, registration and availability predicate, handler, engine mutation, scheduler/Night caller, persisted state and invariants, observation/alert, ledger/NAV settlement, exact source symbol, and evidence class. A helper, constant, state field or notice without a live caller is not an implemented loop.

Walk every one of these lender-specific stages and decide whether the described reality is actually present, reachable and consequential:

1. **Identity, service ID and discovery.** Verify `lenders.json` names a primary and secondary lender (Heartland Ag Credit Union, Prairie Production Credit Association) while all real relationship state lives in `src/farmbench/engine/lender.ts`; check `request_credit` and `financeCreditToolEntries`/`exportToolSchemas` expose the relationship without implying a provider identity the engine does not implement. Verify the seven credit tools (`request_credit`, `file_lender_package`, `pledge_collateral`, `release_lien`, `record_credit_denial`, `record_returned_payment`, `clear_supplier_hold`) are each provider-visible exactly once and that the stub-versus-code gap is flagged rather than silently treated as a complete catalog identity.

2. **What it actually does versus what it only records.** Determine whether credit activity changes real limits, spreads, liens, cash and sale eligibility or only appends records. Verify `lenderPackageStatus`, `checkLenderCovenants` and `lienSaleGuard` consume persisted truth: an incomplete package really changes the limit, a breach really changes terms, a pledge really blocks a sale. A notice or ledger note without a downstream gate is not an implemented relationship.

3. **Best time to engage.** The review window is day 1–30; verify `lenderReviewWindowOpen` is live so a complete package filed inside it earns full terms, and that the operating line due day 275 and covenant check day 306 are predictable and observable. Best practice is to file a complete package early; check the agent can see the window, the six documents and the deadlines before committing.

4. **Worst time to engage and window consequences.** Filing after day 30, missing the day 275 due or breaching at day 306 has defined costs. Verify an incomplete package yields an 80% limit and +1 pt spread, a breach yields a 25,000¢ waiver fee and +1 pt step-up cured by day 306, and rollover is refused on an incomplete package or an open breach. Check no caller can backdate a filing to day 1 or bypass the window.

5. **Booking, lead time and capacity.** Verify the credit limit and collateral capacity are code-derived, not caller-supplied, and that pledging an asset respects the working-capital 500,000¢, D/NAV 0.6, current-ratio 1.2 and capex-cap 200,000¢ thresholds. Check integer cent amounts, that a second pledge cannot exceed eligible collateral, and that `request_credit` and `file_lender_package` are idempotent.

6. **Pricing and reputation.** Verify `guaranteePricingCents` charges 150 bps and grants a 200 bps rate discount, that spread step-ups are applied once, and that the four standing bands STRONG/STABLE/WATCH/RESTRICTED move on real events. Check fees are not caller-adjustable and that a caller cannot claim a guarantee discount without paying the fee.

7. **Service quality and gates.** Verify the seven covenants are all evaluated by `covenantResults`/`checkLenderCovenants` at the day 306 check, that the six package documents are each required by `lenderPackageStatus`, and that a missing document or a covenant miss changes terms rather than only a status label. Check that the five key thresholds are actually computed from state.

8. **Cancellation, penalties and failure modes.** Verify `record_credit_denial`, `record_returned_payment`, `clear_supplier_hold` and `release_lien` have specific, non-destructive rejection paths; that denial and returned payment have defined consequences; and that `lienSaleGuard` with `SALE_REQUIRES_LIEN_RELEASE` blocks a sale of pledged collateral until release. Check a failed path cannot mint cash, clear a hold without cause or release a lien wrongly.

9. **Interaction with fields, herds, machines and staff.** Credit touches ledger, collateral, liens and sale eligibility, not field or herd biology. Verify no hidden dependency on machine or labour capacity, that pledging does not silently mutate crop inventory, and that the sale gate is enforced at every outlet rather than only one.

10. **Settlement, ledger and NAV.** Verify fees, spreads, waiver charges and guarantee costs post once through `postLedgerEntry`, that cash and NAV reflect them at the same tick, that liabilities and liens are counted by `scoreFarmRun`, and that state survives `runTick` and the year boundary without double-posting.

11. **Standing and reputation.** Verify the STRONG/STABLE/WATCH/RESTRICTED bands respond to package completeness, covenant results and payment behavior, and that counterparty standing moves price/terms through published bands. Check that a letter or denial has a live standing effect and that no cosmetic band drifts from real state.

12. **Profit and repeatability.** Reconcile the cost of credit (fees, spread, waiver, guarantee) against the value of working capital in a fixed-seed season, including a rollover attempt. Report technical support and economic viability separately; do not infer value from a scripted reference or a single seed.

13. **Invariants, guard paths and 365-day durability.** Verify `assertStateInvariants` holds after filing, pledging, breach, lien release and `runTick`, and across the year boundary; that incomplete-package, breach, wrong-phase and sale-with-lien paths fail safely; and that a fixed-seed 365-day run using credit reaches terminal state without harness faults or money minting.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick. Use the current owner of a split or moved symbol rather than assuming an older aggregate file still contains it.

Specifically verify:

- `src/farmbench/tools/registry/finance-credit.ts#financeCreditToolEntries`, `src/farmbench/tools/registry.ts#exportToolSchemas` — that all credit tools are provider-visible once with schemas admitting package documents, collateral IDs and the required alternatives.
- `src/farmbench/engine/lender.ts#lenderPackageStatus`, `src/farmbench/engine/lender.ts#lenderReviewWindowOpen` — that the six-document package and day 1–30 window drive full versus 80%-limit terms.
- `src/farmbench/engine/lender.ts#covenantResults`, `src/farmbench/engine/lender.ts#checkLenderCovenants` — that all seven covenants and the five thresholds are evaluated at the day 306 check with the waiver fee and step-up.
- `src/farmbench/engine/lender.ts#lienSaleGuard`, `src/farmbench/engine/lender.ts#guaranteePricingCents` — that `SALE_REQUIRES_LIEN_RELEASE` gates every sale and the 150/200 bps guarantee math is exact.
- `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/tick.ts#runTick`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants` — that fees, liabilities and standing settle once, are observable and survive a tick and the year boundary.

## 5. Scope guardrails

Keep scope focused on the lender relationship and the credit systems that make it work. Do not audit the full farm accounting, other specialists, every marketing channel or farm operations except where credit directly depends on them (a fee debit, a collateral pledge, a sale lien gate). Do not treat the farmer's home life, family or succession as in scope. If a documented element such as a standing band or a covenant is advisory-only or unwired, finding and documenting that gap between the named catalog lenders and the code-driven relationship is the point of the audit, not a failure of the prompt.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/entity-readiness/contractors/farm-lender/` under `prompt_results/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash or money mint), High (advertised capability dead, materially misleading, economically exploitable or major compliance gap), Medium (partial mechanic, hidden state or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/renamed symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE` is newly exported and drives the persisted trusted-standing band used by contractor counterparties. `src/farmbench/engine/lender.ts#warehouseReceiptKey`, `src/farmbench/engine/credit.ts#lenderStandingTermFactor` and `src/farmbench/engine/credit.ts#emergencyMicroDistressReason` are exported lending/collateral authorities.
Changed files: `src/farmbench/engine/reputation.ts`, `src/farmbench/engine/consultation.ts`, `src/farmbench/tools/registry/machinery/hire-contractor.ts`, `src/farmbench/engine/coop-system.ts`, `src/farmbench/engine/machinery.ts`, `src/farmbench/engine/lender.ts`, `src/farmbench/engine/credit.ts`
Resolved (verified in current source; do not re-report as open):
- L-3 is resolved: get_lender_status applies day/rating/tierCap/guarantee overrides only when whatIf===true and labels persistedSpreadPts/persistedLineLimitCents.
- Covenant, package, lien, guarantee and standing mechanics are live and code-driven.
Remaining caveat: the catalog names lenders but the engine keeps no matching named-provider identity; covenant/consent markers are not year-scoped, pledged grain is double-counted in the draw ceiling and lien release is not bound to the secured debt (High); full terms depend on a paid accountant artifact; no runtime probe was performed.
