# Prompt: government direct credit (FarmBench individual-entity audit)

You are auditing FarmBench for agentic readiness under **one narrow entity: the government-guaranteed direct credit product**. The question is whether denial, cash-flow and farm-plan gates plus the documented disbursement lag are enforced by one authority, rather than a guaranteed loan available on request.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, and `lat.md/tools.md` as the current implementation map (`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md` and `lat.md/navigation.md` are absent from this checkout); do not read `plans/` or `deferred/` to establish current status.

Focus especially on:

- `lat.md/finance.md#Credit and debt` — underwriting, caps and disbursement.
- `lat.md/enterprise-economics.md#Upkeep, insurance, and lending` — calibrated lenders and fallen-back products.
- `lat.md/compliance-trade.md#Documents and label constraints` — farm-plan evidence.
- `lat.md/finance-night.md` — when funds become available.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders and the public tool surface are supposed to work, and what a complete 365-day operational loop for this instrument is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent playing a full 365-day season using a government direct credit product. Choose and record a fixed seed, ruleset, opening scenario and horizon. The agent applies, supplies a farm plan, waits the documented lag, receives one disbursement and repays once. The instrument is financial state, not a lending strategy.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, sales or environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility, but cannot prove that a dispatcher path succeeds.

## 3. Trace the entire end-to-end operational loop for this instrument

Classify a stage as **fully functional** only when all applicable gates pass:

- **Exposed** — exactly one application path with complete schemas; every credit product id is provider-visible.
- **Reachable** — a commercial denial, cash-flow record and filed farm plan make the guaranteed product available.
- **Executed** — `creditDecision` records one decision and one disbursement with a unique id and the documented lag.
- **Effective** — `creditProductAvailable` and `CREDIT_PRODUCT_CAPS_CENTS` derive eligibility and size from state, never a caller label.
- **Observable and recoverable** — denial reasons, lag and next enabling tool are disclosed; a caller-forged denial claim is non-authoritative.
- **Settled and durable** — one disbursement posts cash, the debt persists through the tick and year boundary, and NAV reconciles.
- **Repeatable and economical** — a second application cannot duplicate the disbursement or bypass the denial gate.

For each stage record the public tool, handler, engine mutation, Night caller, observation, ledger effect, exact source symbol and evidence class. A helper or constant without a live caller is not an implemented instrument.

Walk every one of these instrument-specific stages and decide whether the described reality is actually present, reachable and consequential:

1. **Product identity** — the guaranteed product loads with its cap, term and lag from the calibrated lender set; a caller-supplied rate or cap is rejected.
2. **Denial gate** — `creditDecision` requires a recorded commercial denial or documented fallback before the guaranteed product is available.
3. **Plan and cash-flow evidence** — the farm plan and cash-flow inputs come from persisted state, not caller text.
4. **Disbursement** — after the documented lag exactly one cash posting and debt record are created under a unique id.
5. **Recovery** — a caller-forged denial prefix or a second application cannot create a second loan or free cash.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow schemas and dispatcher guards, then trace handler → engine decision → Night disbursement → observation → ledger/scoring → invariants. Specifically verify:

- `src/farmbench/engine/credit.ts#creditDecision`, `src/farmbench/engine/credit.ts#creditProductAvailable`, `src/farmbench/engine/credit.ts#CREDIT_PRODUCT_CAPS_CENTS` — that eligibility and caps are state-bound.
- `src/farmbench/engine/credit.ts#COMMERCIAL_DENIAL_PREFIX`, `src/farmbench/engine/credit.ts#UNVERIFIED_DENIAL_CLAIM_PREFIX`, `src/farmbench/engine/calibrated-finance.ts#CALIBRATED_LENDERS` — that a caller denial claim cannot substitute for authority.

## 5. Scope guardrails

Keep scope on the single credit product and its cash flows. Audit other lenders only where the guaranteed fallback directly depends on them. Note that the 14-day fallback is an underwriting rule until a Night disbursement is proven; report advisory legs as findings rather than assuming they pay. Keep the farmer's home life and post-death succession planning out of scope.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/entity-readiness/finance/government-direct-credit/` under `prompt_results/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical, High, Medium or Low with an exact file/symbol fix and a proposed positive and negative regression scenario per finding. Do not modify source, tests, catalogs, configuration or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

- Re-derived from current source; dated audit IDs are cross-checked against today's `src/` and not re-reported as open.
- New: `src/farmbench/engine/credit.ts#lenderStandingTermFactor` and `#supplierHoldOnRecord` are the current standing and supplier-hold authorities.
- Changed files: `src/farmbench/engine/credit.ts`, `src/farmbench/engine/finance.ts`, `src/farmbench/engine/finance/lending-night.ts`, `src/farmbench/tools/registry/finance-credit.ts`.
- Verified present in current source: caller filing/rating flags echoed in `ignoredArgs`, caps from calibrated lenders, `commercialDenialOnRecord` advisory-only marker and Night settlement.
- Resolved for this seam: OL-04 horizon guard returns `LEAD_TIME_EXCEEDS_HORIZON` before the guarantee fee posts; do not re-report as past-horizon posting.
- Resolved since audit: GOV-01 `request_credit` now rejects a second disbursement per product per year via `src/farmbench/engine/credit.ts#hasPendingCreditDisbursement`.
- Further caveats: GOV-02 supplier hold writes an authoritative commercial denial; GOV-03 14-day fallback advisory-only; GOV-04 lag can exceed 365; GOV-05 `creditProductAvailable` off the live path.
- Preserve the stages and deliverables above unchanged; use these citations when re-auditing current behavior.
