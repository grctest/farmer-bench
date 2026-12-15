# Prompt: the warehouse receipt (FarmBench individual-entity audit)

You are auditing FarmBench for agentic readiness under **one narrow entity: the warehouse receipt on stored grain**. The question is whether **this one instrument** is simulated end to end: a state-bound eligibility value (`grainWithReceiptsCents`), an idempotent pledge, a borrowing-base advance, a hard sale guard, a payoff-gated release, a single settlement and one NAV bucket. The generic collateral-lien prompt cannot prove the stored-grain-specific path.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, and `lat.md/tools.md` as the current implementation map (`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md` and `lat.md/navigation.md` are absent from this checkout); do not read `plans/` or `deferred/` to establish current status.

Focus especially on:

- `lat.md/finance.md` — credit, debt, collateral and ledger posting.
- `lat.md/enterprise-economics.md#Upkeep, insurance, and lending` — collateral eligibility and lender gates.
- `lat.md/marketing-channels.md#Forward contracts and collections` — sale and collection paths.
- `lat.md/scoring.md` — NAV buckets and forced-liquidation basis.
- `lat.md/invariants.md` — single-writer and state integrity rules.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders and the public tool surface are supposed to work, and what a complete 365-day operational loop for a warehouse receipt is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent playing a full 365-day season using one warehouse receipt. Choose and record a fixed seed, ruleset, opening scenario and horizon. The agent reads the terms, pledges a real lot, honours the sale guard, pays off, releases and settles once. The receipt is financial state, not a financing strategy.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, sales or environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility, but cannot prove that a dispatcher path succeeds.

## 3. Trace the entire end-to-end operational loop for the warehouse receipt

Classify a stage as **fully functional** only when all applicable gates pass:

- **Exposed** — exactly one registry entry; correct phase and domain; provider-visible; exported schema admits every handler action, argument, alias and required alternative; no placeholder or shadow registration.
- **Reachable** — `availableToolsForState`, active-domain and opening-state prerequisites, phase locks, capacity, inventory, cash, certifications and enabling tools let a correct agent arrive without hidden state or caller-forged values.
- **Executed** — dispatcher validation, normalization and idempotency route to the real handler; synchronous actions mutate state; work orders bind qualified resources or queue with an actionable activation path; scheduler and Night systems actually run.
- **Effective** — the intended production, quality, risk, compliance or economic variable changes; dependent reads and settlement consume persisted truth rather than caller labels; every sale outlet enforces the same gates.
- **Observable and recoverable** — observations, status tools, alerts, deadlines and opportunities disclose state, prerequisites and the next enabling tool; rejection codes are specific and non-destructive; retry and recovery paths work.
- **Settled and durable** — cash, receivables, inventory and NAV post once; invariants and snapshots survive the next tick, phase and year boundary; scoring includes the relevant assets and liabilities.
- **Repeatable and economical** — a second cycle or equivalent season path works, guard paths fail safely, and a fixed-seed 365-day run reaches terminal state without harness faults. Report technical support and economic viability separately.

For each stage record the public tool/action and exact schema, registration and availability predicate, handler, engine mutation, scheduler/Night caller, persisted state and invariants, observation/alert, ledger/NAV settlement, exact source symbol, and evidence class. A helper, constant, state field or notice without a live caller is not an implemented loop.

Walk every one of these instrument-specific stages and decide whether the described reality is actually present, reachable and consequential:

1. **Identity and terms** — the receipt is identified by a real stored-grain lot id and a state-derived value in `grainWithReceiptsCents`; a caller-declared value or invented receipt id is rejected.
2. **Eligibility and advance** — `eligibleCollateralFromState` admits only lots with a live receipt, and `collateralAdvanceCents` expands the borrowing base once by the published advance rate.
3. **Pledge** — a pledge is recorded once under `COLLATERAL_PLEDGE_PREFIX` and a duplicate or stale pledge fails closed without a second borrowing-base credit.
4. **Sale guard** — `lienSaleGuard` returns `SALE_REQUIRES_LIEN_RELEASE` at every current sale outlet with an `enablingTool`, and a forged release argument never passes the gate.
5. **Payoff and release** — a posted payoff artifact authorises one release; a second release attempt is idempotent, and a sale without payoff posts nothing.
6. **Observation and alerts** — `get_lender_status` and `buildObservation` disclose the pledged lot, advance, payoff prerequisite and next enabling tool; a hidden lien is agent friction.
7. **Settlement, NAV and failure modes** — after release exactly one sale settles cash, the lot leaves inventory once, NAV counts the asset once, and insufficient cash, ineligible lot, duplicate pledge, blocked sale and duplicate settlement each reject specifically without minting cash.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick.

Specifically verify:

- `src/farmbench/engine/lender.ts#eligibleCollateralFromState`, `src/farmbench/engine/lender.ts#collateralAdvanceCents`, `src/farmbench/engine/lender.ts#COLLATERAL_PLEDGE_PREFIX`, `src/farmbench/engine/lender.ts#lienSaleGuard` — that receipt-backed grain is really priced and guarded.
- `src/farmbench/tools/registry/markets-tool-sell-spot.ts`, `src/farmbench/engine/scoring.ts#computeNav`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants` — that every outlet enforces the same gate and released collateral reaches NAV once.

## 5. Scope guardrails

Keep scope on the single warehouse-receipt instrument and its cash flows. Audit farms, crops and buyers only where the receipt action directly depends on them. Note that the lien is documented as memo-only in parts of the code; confirm the hard-sale guard before treating the pledge as a binding lock. Keep the farmer's home life and post-death succession planning out of scope.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/entity-readiness/finance/warehouse-receipt/` under `prompt_results/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash or money mint), High (advertised capability dead, materially misleading, economically exploitable or major compliance gap), Medium (partial mechanic, hidden state or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

- Re-derived from current source; dated audit IDs are cross-checked against today's `src/` and not re-reported as open.
- New: `src/farmbench/engine/lender.ts#WAREHOUSE_RECEIPT_PREFIX`, `#warehouseReceiptKey`, `#recordWarehouseReceipt` and `#hasWarehouseReceipt` implement a real receipt record.
- Changed files: `src/farmbench/engine/lender.ts`, `src/farmbench/tools/registry/finance-credit.ts`.
- Resolved since audit: WR-01 — `src/farmbench/engine/lender.ts#eligibleCollateralFromState` derives receipted grain from live receipts only, not total inventory.
- Resolved since audit: WR-02 — `pledge_collateral` returns `INELIGIBLE_COLLATERAL` with `enablingTool:'record_warehouse_receipt'` for an un-receipted lot; `record_warehouse_receipt` rejects unknown lots.
- Verified present: `src/farmbench/engine/lender.ts#resolveCollateralValueCents`, idempotent pledge, payoff-gated release, single settlement and NAV inventory bucket.
- Remaining caveat: WR-03 `src/farmbench/engine/lender.ts#pledgedSaleAllowed` omits `enablingTool` and crop-key fallback can miss a pledged lot; WR-04 no receipt observation view.
- Preserve the stages and deliverables above unchanged; use these citations when re-auditing current behavior.
