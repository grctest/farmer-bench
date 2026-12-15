# Prompt: the collateral-lien-rating-solvency seam (three-entity interaction) (FarmBench individual-entity audit)

You are auditing FarmBench for agentic readiness under **one narrow seam: a pledged asset blocks every sale, a default rating event changes borrowing capacity, and an overdraft distress path decides solvency**. Existing instrument prompts cover pieces, but none prove the single pledge authority binds sale, rating and credit at once.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and `lat.md/tools.md` as the current implementation map (`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md` and `lat.md/navigation.md` are absent from this checkout); do not read `plans/` or `deferred/` to establish current status.

Focus especially on:

- `lat.md/finance.md#Credit and debt` — borrowing base and rating events.
- `lat.md/finance.md#Lender covenants and collateral` — pledge and lien gates.
- `lat.md/enterprise-economics.md#Upkeep, insurance, and lending` — standing and default consequences.
- `lat.md/scoring.md` — solvency and NAV basis.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders and the public tool surface are supposed to work, and what a complete audit of this one seam is supposed to prove.

## 2. Adopt the persona

Adopt the perspective of an AI agent auditing one narrow FarmBench seam through the public tool surface. Choose and record a fixed seed, ruleset, opening scenario and horizon; do not assume seed 1 profitability or generic reference profitability proves the seam works.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, sales or environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility, but cannot prove that a dispatcher path succeeds.

## 3. Trace the entire end-to-end operational loop for this seam

Classify a stage as **fully functional** only when all applicable gates pass:

- **Exposed** — pledge, sale, rating and credit tools are provider-visible with complete schemas.
- **Reachable** — a real asset, a loan and the documented consent make the pledge available.
- **Executed** — the pledge is recorded once and every current sale outlet calls the same guard.
- **Effective** — a pledged asset cannot be sold without release, and a default rating really reduces borrowing capacity.
- **Observable and recoverable** — pledge id, rating and next enabling tool are disclosed; a blocked sale rejects specifically.
- **Settled and durable** — rating events and distress effects post once and survive the tick and year boundary.
- **Repeatable and economical** — a second season cannot reuse a stale pledge or compound a default twice.

For each stage record the public tool, handler, mutation, Night caller, observation, ledger effect, exact source symbol and evidence class. A helper without a live caller is not an implemented seam.

Walk every one of these seam-specific stages and decide whether the described reality is actually present, reachable and consequential:

1. **Pledge authority** — `pledgedCollateralValueCents` values only real pledged assets from state, never a caller value.
2. **Sale gate** — `lienSaleGuard` returns the release requirement at every asset sale outlet, including aliases.
3. **Rating event** — `applyCreditRatingEvent` changes standing and future eligibility from persisted defaults.
4. **Borrowing base** — the rating and pledge together size new credit; a downgrade cannot be ignored by a later draw.
5. **Solvency** — `applyOverdraftDistress` and the NAV basis agree on a single terminal outcome with no free cash.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow schemas and availability, then trace handler → engine mutation → Night settlement → observation → ledger/scoring → invariants. Specifically verify:

- `src/farmbench/engine/lender.ts#lienSaleGuard`, `src/farmbench/engine/credit.ts#pledgedCollateralValueCents`, `src/farmbench/engine/credit.ts#applyCreditRatingEvent` — that pledge, value and rating are live.
- `src/farmbench/engine/credit.ts#applyOverdraftDistress`, `src/farmbench/engine/scoring.ts#computeNav`, `src/farmbench/tools/registry/finance-credit.ts` — that distress and tools agree.

## 5. Scope guardrails

Keep scope focused on this seam and the credit instruments it serves. Do not audit unrelated enterprises except where a sale or rating directly depends on them. Hired labour and contractors are capacity inputs, not management simulations. If a leg is memo-only, finding and documenting that gap is the point of the audit.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/entity-readiness/seams/collateral-lien-rating-solvency/` under `prompt_results/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical, High, Medium or Low with an exact file/symbol fix and a proposed positive and negative regression scenario per finding. Do not modify source, tests, catalogs, configuration or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/renamed symbols: `src/farmbench/engine/credit.ts#lenderStandingTermFactor`, `src/farmbench/engine/reputation.ts#regulatorStandingView`, `src/farmbench/engine/lender.ts#hasWarehouseReceipt`.
Changed files: `src/farmbench/engine/market-system.ts`, `src/farmbench/engine/insurance-engine.ts`, `src/farmbench/engine/lender.ts`, `src/farmbench/engine/credit.ts`, `src/farmbench/engine/events.ts`, `src/farmbench/engine/strip-trials.ts`, `src/farmbench/engine/crop-zones.ts`.
Resolved in current source (do not re-report as open):
- Audit resolved items hold: pledge value is asset-derived and caller collateral values are ignored; `lienSaleGuard` guards the grain/equipment spot, contract, perennial and machinery outlets.
- `lenderStandingTermFactor` and `hasWarehouseReceipt` are the live standing/receipt authorities on credit and sale paths.
- Distress fee postings are balanced; no cash mint at source level.
Remaining caveats: F1 (`deliver_to_coop` and `donate` dispose of pledged lots without `lienSaleGuard`), F2 (operating-line draws ignore the credit rating) and F3 (`lenderStandingBand` gives C/D the same terms as A/B) were still open in the matching audit; re-verify.
