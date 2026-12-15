# Prompt: the futures-margin-night-call-to-solvency seam (three-entity interaction) (FarmBench individual-entity audit)

You are auditing FarmBench for agentic readiness under **one narrow seam: a futures position is marked each Night, a maintenance floor triggers a margin call, and the resulting ledger asset and payable reach cash, credit and NAV exactly once**. Existing instrument prompts cover futures pricing, not the nightly call-to-solvency chain.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and `lat.md/tools.md` as the current implementation map (`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md` and `lat.md/navigation.md` are absent from this checkout); do not read `plans/` or `deferred/` to establish current status.

Focus especially on:

- `lat.md/finance.md#Night settlement` — mark-to-market and margin passes.
- `lat.md/finance.md#Credit and debt` — payables and solvency.
- `lat.md/enterprise-economics.md#Options and negotiation` — derivatives standing.
- `lat.md/scoring.md` — margin asset and NAV basis.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders and the public tool surface are supposed to work, and what a complete audit of this one seam is supposed to prove.

## 2. Adopt the persona

Adopt the perspective of an AI agent auditing one narrow FarmBench seam through the public tool surface. Choose and record a fixed seed, ruleset, opening scenario and horizon; do not assume seed 1 profitability or generic reference profitability proves the seam works.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, sales or environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility, but cannot prove that a dispatcher path succeeds.

## 3. Trace the entire end-to-end operational loop for this seam

Classify a stage as **fully functional** only when all applicable gates pass:

- **Exposed** — position open, mark read and margin top-up tools are provider-visible with complete schemas.
- **Reachable** — cash and an open position let the agent respond to a call in the required window.
- **Executed** — the Night pass marks once and writes a single settlement entry set.
- **Effective** — `futuresMaintenanceFloorCents` and `futuresSettlementEntries` derive the call from state and standing, never a caller amount.
- **Observable and recoverable** — margin level, call deadline and next enabling tool are disclosed; an unmet call rejects specifically.
- **Settled and durable** — the margin asset and payable post once and survive the tick and year boundary.
- **Repeatable and economical** — expiry and close cannot both settle the same position, and NAV counts the margin once.

For each stage record the public tool, handler, mutation, Night caller, observation, ledger effect, exact source symbol and evidence class. A helper without a live caller is not an implemented seam.

Walk every one of these seam-specific stages and decide whether the described reality is actually present, reachable and consequential:

1. **Position authority** — contracts, quantity and entry price come from state and catalog, never a caller price.
2. **Night mark** — the Night pass calls `futuresSettlementEntries` once per position with a deterministic mark.
3. **Floor** — `futuresMaintenanceFloorCents` applies the standing-aware floor and triggers a call only when equity is below it.
4. **Top-up** — a margin deposit posts one cash transfer and raises the recorded margin once; a duplicate deposit posts nothing.
5. **Solvency and NAV** — `futuresMarginAssetCents` is counted once in `computeNav`, and an unmet call reaches payables and credit without minting cash.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow schemas and availability, then trace handler → engine mutation → Night mark → observation → ledger/scoring → invariants. Specifically verify:

- `src/farmbench/engine/market-system.ts#futuresMaintenanceFloorCents`, `src/farmbench/engine/market-system.ts#futuresSettlementEntries`, `src/farmbench/engine/market-system.ts#futuresMarginAssetCents` — that mark, floor and asset are live.
- `src/farmbench/engine/scoring.ts#computeNav`, `src/farmbench/engine/finance/`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants` — that settlement and NAV agree.

## 5. Scope guardrails

Keep scope focused on this seam and the futures instruments it serves. Do not audit unrelated derivatives except where margin directly depends on them. Hired labour and contractors are capacity inputs, not management simulations. If a leg is advisory-only, finding and documenting that gap is the point of the audit.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/entity-readiness/seams/futures-margin-night-call-solvency/` under `prompt_results/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical, High, Medium or Low with an exact file/symbol fix and a proposed positive and negative regression scenario per finding. Do not modify source, tests, catalogs, configuration or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/renamed symbols: `src/farmbench/engine/market-system.ts#depositFuturesMargin`, `src/farmbench/engine/market-system.ts#FUTURES_MARGIN_ENABLING_TOOL`, `src/farmbench/engine/market-system.ts#FUTURES_MARGIN_CURE_DAYS`.
Changed files: `src/farmbench/engine/market-system.ts`, `src/farmbench/engine/insurance-engine.ts`, `src/farmbench/engine/lender.ts`, `src/farmbench/engine/credit.ts`, `src/farmbench/engine/events.ts`, `src/farmbench/engine/strip-trials.ts`, `src/farmbench/engine/crop-zones.ts`.
Resolved in current source (do not re-report as open):
- FMN-01 is resolved: `depositFuturesMargin` is exposed at `tools/registry/markets.ts:1355` with a published enabling tool and a three-day cure window.
- Audit resolved items hold: Night mark is once per position, `futuresMaintenanceFloorCents` is standing-aware, and balanced entries include an `accounts_payable` leg.
- `settleExpiredFutures` removes settled positions so close and expiry cannot double-pay.
Remaining caveats: F1 (the cure deadline is day-scoped and can cross the year boundary), F2 (the position readout computes a different floor from the enforced one and names the wrong enabling tool) and F3 (a margin call survives a market recovery) were still open in the matching audit; re-verify. No runtime probe was performed.
