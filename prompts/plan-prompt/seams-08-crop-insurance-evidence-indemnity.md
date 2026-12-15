# Prompt: the crop-insurance-evidence-to-indemnity seam (three-entity interaction) (FarmBench individual-entity audit)

You are auditing FarmBench for agentic readiness under **one narrow seam: a policy and its APH become filed crop-loss evidence, then a claim-readiness decision, then exactly one indemnity or prevented-planting payment**. Existing sales and testing prompts cover insurance prices and double claims, but not the evidence-to-readiness-to-payout chain itself.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and `lat.md/tools.md` as the current implementation map (`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md` and `lat.md/navigation.md` are absent from this checkout); do not read `plans/` or `deferred/` to establish current status.

Focus especially on:

- `lat.md/enterprise-economics.md#Upkeep, insurance, and lending` — APH, coverage and indemnity.
- `lat.md/compliance-trade.md#Documents and label constraints` — filed claim documents.
- `lat.md/information-programs.md#Insurance` — claim notice and appeal.
- `lat.md/finance-night.md#Insurance and payroll` — day-365 posting.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders and the public tool surface are supposed to work, and what a complete audit of this one seam is supposed to prove.

## 2. Adopt the persona

Adopt the perspective of an AI agent auditing one narrow FarmBench seam through the public tool surface. Choose and record a fixed seed, ruleset, opening scenario and horizon; do not assume seed 1 profitability or generic reference profitability proves the seam works.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, sales or environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility, but cannot prove that a dispatcher path succeeds.

## 3. Trace the entire end-to-end operational loop for this seam

Classify a stage as **fully functional** only when all applicable gates pass:

- **Exposed** — policy, document-filing and claim tools are provider-visible with complete schemas.
- **Reachable** — an active policy and a qualifying loss make a claim available without caller-forged evidence.
- **Executed** — documents are filed under state-bound keys and a work order binds any required inspection.
- **Effective** — `cropClaimReadiness` and `claimDocumentsFiledForCrop` gate any indemnity from persisted evidence.
- **Observable and recoverable** — readiness, denial reason and next enabling tool are disclosed; a missing document rejects specifically.
- **Settled and durable** — `indemnityCents` posts one payment on the due day and survives the year boundary and NAV.
- **Repeatable and economical** — a second claim or a prevented-planting filing cannot double-pay the same loss.

For each stage record the public tool, handler, mutation, Night caller, observation, ledger effect, exact source symbol and evidence class. A helper without a live caller is not an implemented seam.

Walk every one of these seam-specific stages and decide whether the described reality is actually present, reachable and consequential:

1. **Policy authority** — APH, coverage and premium come from persisted policy state and catalog, never a caller label.
2. **Evidence** — `claimDocumentsFiledForCrop` reads filed documents; a hand-built flag cannot satisfy readiness.
3. **Readiness** — `cropClaimReadiness` decides whether an indemnity may be considered, with a specific denial when evidence is missing.
4. **Payment** — `indemnityCents` derives one amount from APH, coverage and harvest price and posts it once on the Night due date.
5. **Dedupe** — prevented-planting and crop-loss claims share one per-event key so the same acre-year cannot collect twice.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow schemas and availability, then trace handler → engine mutation → Night settlement → observation → ledger/scoring → invariants. Specifically verify:

- `src/farmbench/engine/insurance-engine.ts#cropClaimReadiness`, `src/farmbench/engine/insurance-engine.ts#claimDocumentsFiledForCrop`, `src/farmbench/engine/insurance-engine.ts#indemnityCents` — that evidence gates payment.
- `src/farmbench/engine/insurance-engine.ts#settleDuePreventedPlanting`, `src/farmbench/engine/finance/insurance-night.ts`, `src/farmbench/engine/scoring.ts#computeNav` — that both claim paths post once and reconcile.

## 5. Scope guardrails

Keep scope focused on this seam and the policies it serves. Do not audit unrelated programs except where recovery stacking directly depends on them. Hired labour and contractors are capacity inputs, not management simulations. If a leg is advisory-only, finding and documenting that gap is the point of the audit.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/entity-readiness/seams/crop-insurance-evidence-indemnity/` under `prompt_results/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical, High, Medium or Low with an exact file/symbol fix and a proposed positive and negative regression scenario per finding. Do not modify source, tests, catalogs, configuration or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/renamed symbols: `src/farmbench/engine/insurance-engine.ts#indemnityCentsFromPolicy`, `src/farmbench/engine/events.ts#compoundLossFactor`, `src/farmbench/engine/events.ts#activeHazardCount`.
Changed files: `src/farmbench/engine/market-system.ts`, `src/farmbench/engine/insurance-engine.ts`, `src/farmbench/engine/lender.ts`, `src/farmbench/engine/credit.ts`, `src/farmbench/engine/events.ts`, `src/farmbench/engine/strip-trials.ts`, `src/farmbench/engine/crop-zones.ts`.
Resolved in current source (do not re-report as open):
- CIE-03 is resolved: `indemnityCentsFromPolicy` computes the payout from policy/state at `insurance-engine.ts:370` and `finance/insurance-night.ts:268`.
- CIE-01/02 are resolved: the filing tool derives evidence from filed state and refuses `MISSING_DOCUMENT`; the invariant checks filed state.
- One indemnity posts on day 365 with `settledYear`/`settledCents` stamps.
Remaining caveats: F1 (prevented planting and crop loss share no claim identity, so PP acres stay in the indemnity base and the fraud test) and F2 (PP settlement does not re-check coverage-void or policy status) were still open in the matching audit; re-verify. No runtime probe was performed.
