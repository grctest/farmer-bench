# Prompt: The lender-covenant and collateral farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a covenant keeper** whose edge is credit access — satisfying lender tests, pledging and releasing collateral, surviving review windows, and using guarantees to keep term credit available. The purpose is to find out whether this narrower lender-relations tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, and `lat.md/navigation.md` as the current implementation map; do not read `plans/` or `deferred/`.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario, and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a bearing period exceeding the horizon, but it cannot prove that a dispatcher path succeeds.

Focus especially on:

- `lat.md/finance.md` — Ledger, Credit and debt, Lender covenants and collateral, Obligations, tax, and bankruptcy, Lifecycles and reports.
- `lat.md/finance-night.md` — Lending and covenants, Tax and obligations, Transfers and compliance.
- `lat.md/enterprise-economics.md` — Upkeep, insurance, and lending.
- `lat.md/land-water.md` — Parcels and ownership, Leases.
- `lat.md/scoring.md` — NAV and outcomes, Optional NAV buckets and settlement posting, Failure attribution.
- `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md` — finance, credit, market-sale, observation, and dispatcher contracts.
- `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md` — current remediation and trust-boundary leads, not proof.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of keeping this farm fully bankable and profitable. Plan the season through the public tool surface and record the exact seed, ruleset, opening scenario, and 365-day horizon; `--seed 1` is only an example. The agent monitors covenant tests, pledges eligible collateral, guards liened assets from sale, files lender packages inside review windows, and prices guarantees when they unlock credit. It does not trade markets or expand acreage — bankability is the whole edge, and unlike the liquidity manager (who manages cash day to day) it manages the lender relationship that makes the cash available.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically. Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Neither seed 1 profitability nor generic reference profitability establishes this persona's viability.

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

1. **Orientation** — `get_lender_status`, `get_credit_status`, and `get_upcoming_obligations`; verify live NAV, covenant inputs/results, borrowing base, package gaps, review windows, rating, pending disbursements, and what-if isolation.
2. **Covenant tests** — distinguish read-only previews from the Night check; verify day/package prerequisites, state-derived ratios, breach ordering, waiver fees, rate step-ups, cure/default timing, and repeated-night idempotency.
3. **Collateral** — `pledge_collateral`, `release_lien`, `request_credit collateralId=...`, and `borrow_operating_line`; verify asset-derived versus caller-stated value, pending pledges, headroom, duplicate pledges/releases, lien-sale guards on every outlet, and release recovery.
4. **Review windows** — `file_lender_package` and `get_lender_status`; verify recognized documents, duplicate filing, incomplete-package limit/spread effects, day-1/day-30/day-275/day-306 boundaries, rollover decisions, and frozen-line recovery.
5. **Guarantees** — `request_credit product=government_guaranteed` versus `get_lender_status whatIf=true guaranteePct=...`; verify underwriting, cap, lag, rate, fee posting, and whether the guarantee calculator is only a quote or a live credit mechanism.
6. **Distress interaction** — `request_emergency_micro`, `record_returned_payment`, `clear_supplier_hold`, and `record_credit_denial`; verify caps, period interest, rating events, supplier holds, overdraft distress, denial provenance, and government-credit unlock authority.
7. **Credit access** — reconcile applications, scheduled disbursements, term loans, operating line, interest, waiver/default fees, cash, debt, receivables, and NAV across clean, breached, and denied-credit seasons.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick. Use the current owner of a split or moved symbol rather than assuming an older aggregate file still contains it.

Specifically verify:

- `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `src/farmbench/tools/registry.ts#providerVisibleTools`, `src/farmbench/tools/registry.ts#availableToolsForState`, `src/farmbench/tools/registry.ts#exportToolSchemas`, `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME`, `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`, `src/farmbench/runner/tool-validation.ts#validateToolArgs`, `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys`, and `src/farmbench/runner/dispatcher.ts#invokeTool` — finance schema/alias parity, dry-run behavior, idempotency, and rollback.
- `src/farmbench/tools/registry/finance.ts#financeToolEntries`, `src/farmbench/tools/registry/finance-credit.ts#financeCreditToolEntries`, and `src/farmbench/engine/lender.ts#covenantInputsFromState` — live versus what-if inputs, caller rating/amount/document isolation, and state-derived covenant economics.
- `src/farmbench/engine/lender.ts#covenantResults`, `src/farmbench/engine/lender.ts#covenantRemedy`, `src/farmbench/engine/lender.ts#checkLenderCovenants`, and `src/farmbench/engine/finance/lending-night.ts#covenantsNight` — threshold authority, fee/rate/default mutations, duplicate-night guards, and phase/horizon boundaries.
- `src/farmbench/engine/lender.ts#eligibleCollateralFromState`, `src/farmbench/engine/lender.ts#borrowingBaseFromState`, `src/farmbench/engine/lender.ts#recordCollateralPledge`, and `src/farmbench/engine/lender.ts#recordLienRelease` — eligible asset truth, advance rate, caller-value overrides, unique markers, and idempotent release.
- `src/farmbench/engine/lender.ts#lienSaleGuard`, `src/farmbench/tools/registry/markets.ts#marketsToolEntries`, `src/farmbench/tools/registry/machinery.ts#machineryToolEntries`, `src/farmbench/tools/registry/logistics.ts#logisticsToolEntries`, and `src/farmbench/tools/registry/market-channels.ts#marketChannelsToolEntries` — all-outlet lien parity and rejection recovery.
- `src/farmbench/engine/lender.ts#lenderPackageStatus`, `src/farmbench/engine/lender.ts#operatingLineRollover`, `src/farmbench/engine/lender.ts#rolloverOperatingLine`, and `src/farmbench/engine/finance/lending-night.ts#interestAccrualNight` — package completeness, review timing, line freeze/rollover, rate step-up, and scheduled disbursement settlement.
- `src/farmbench/engine/lender.ts#guaranteePricingCents`, `src/farmbench/engine/credit.ts#creditDecision`, `src/farmbench/engine/credit.ts#creditRateBps`, and `src/farmbench/engine/calibrated-finance.ts#CALIBRATED_LENDERS` — current owners of guarantee/underwriting/rate logic and whether quoted fees ever post.
- `src/farmbench/engine/credit.ts#applyOverdraftDistress`, `src/farmbench/engine/credit.ts#applyRatingEvent`, `src/farmbench/engine/credit.ts#commercialDenialOnRecord`, and `src/farmbench/engine/finance.ts#settleDueCreditDisbursements` — distress/rating authority, caller-created denial risk, loan IDs, lag arithmetic, and once-only cash/debt.
- `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/engine/scoring.ts#assertNavBreakdownReconciles`, and `src/farmbench/engine/state/invariants.ts#assertStateInvariants` — balanced money, pledged-asset treatment, liabilities, unique IDs, and next-tick durability.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit daily cash positioning, production depth, or marketing except where a covenant decision directly changes them. The lens is whether lender relations are live and economical.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/agent-readiness-v6/lender-covenant-collateral-farmer/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash, or money mint), High (advertised capability dead, materially misleading, economically exploitable, or major compliance gap), Medium (partial mechanic, hidden state, or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration, or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/relevant symbols: `src/farmbench/engine/credit.ts#emergencyMicroDistressReason`, `src/farmbench/engine/lender.ts#recordWarehouseReceipt`, `src/farmbench/engine/lender.ts#hasWarehouseReceipt`.
Changed files: `src/farmbench/engine/credit.ts`, `src/farmbench/engine/lender.ts`, `src/farmbench/engine/finance/lending-night.ts`, `src/farmbench/tools/registry/finance-credit.ts`.
Resolved since audit: M-43-3 (guarantee fee preview) and L-43-4 (duplicate package-status path) are fixed and re-verified.
Still open (Medium): M-43-1 - `eligibleCollateralFromState` hardcodes livestock/insured-crop collateral to zero, so those classes cannot raise the borrowing base.
