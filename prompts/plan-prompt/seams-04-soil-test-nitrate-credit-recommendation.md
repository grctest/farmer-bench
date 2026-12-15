# Prompt: the soil-test-to-nitrate-credit-to-recommendation seam (three-entity interaction) (FarmBench individual-entity audit)

You are auditing FarmBench for agentic readiness under **one narrow seam: a soil test's measured nitrate becomes a freshness-weighted credit, then an authoritative N recommendation, then a fertiliser application and finally crop quality**. No single-entity prompt can prove the same measured nitrogen is not counted three times.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and `lat.md/tools.md` as the current implementation map (`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md` and `lat.md/navigation.md` are absent from this checkout); do not read `plans/` or `deferred/` to establish current status.

Focus especially on:

- `lat.md/precision-agronomy.md#Soil testing` — composites, turnaround and nitrate credit.
- `lat.md/nutrient-herd-detail.md#Recommendations` — authoritative credited N rate.
- `lat.md/crops.md#Nutrients and fertilizer` — uptake and sufficiency.
- `lat.md/validity-evidence.md` — proxy evidence and one-shot credit rules.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders and the public tool surface are supposed to work, and what a complete audit of this one seam is supposed to prove.

## 2. Adopt the persona

Adopt the perspective of an AI agent auditing one narrow FarmBench seam through the public tool surface. Choose and record a fixed seed, ruleset, opening scenario and horizon; do not assume seed 1 profitability or generic reference profitability proves the seam works.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, sales or environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility, but cannot prove that a dispatcher path succeeds.

## 3. Trace the entire end-to-end operational loop for this seam

Classify a stage as **fully functional** only when all applicable gates pass:

- **Exposed** — the test request, result read and fertiliser action are provider-visible with complete schemas.
- **Reachable** — a real field, cash and a business-day turnaround let the agent obtain a result in time to act.
- **Executed** — the test writes one state-bound result and a work order binds the sampling labour.
- **Effective** — `soilTestNitrateCredit` weights freshness and composite scope, and the recommendation cannot inflate the credit.
- **Observable and recoverable** — credit, recommendation and enabling tool are disclosed; stale or missing results fail closed.
- **Settled and durable** — `settleSoilTestNitrateCredits` applies the credit once and survives the tick and year boundary.
- **Repeatable and economical** — a second test does not re-credit the same nitrate and the fertiliser expense posts once.

For each stage record the public tool, handler, mutation, Night caller, observation, ledger effect, exact source symbol and evidence class. A helper without a live caller is not an implemented seam.

Walk every one of these seam-specific stages and decide whether the described reality is actually present, reachable and consequential:

1. **Measurement authority** — the composite result comes from state and `soilTestNitrateCredit` weights freshness, not a caller-declared nitrate value.
2. **One-shot credit** — `settleSoilTestNitrateCredits` applies the credit once; a second settlement in the same season adds nothing.
3. **Recommendation authority** — `authoritativeCreditedNRecommendation` consumes the same credit, never a separate invented value.
4. **Application** — the fertiliser order debits inventory and cash once and `applyCropNutrientUptake` sees the credited pool.
5. **Quality and grade** — sufficiency and harvest grade reflect the net credited N, and a forged test cannot manufacture quality.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow schemas and availability, then trace handler → engine mutation → Night settlement → observation → yield/scoring → invariants. Specifically verify:

- `src/farmbench/engine/soil-test.ts#soilTestNitrateCredit`, `src/farmbench/engine/soil-test.ts#settleSoilTestNitrateCredits`, `src/farmbench/engine/nutrient-recommendations.ts#authoritativeCreditedNRecommendation` — that credit and recommendation share one authority.
- `src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake`, `src/farmbench/engine/yield.ts#biologicalYield` — that the net credit reaches quality and value.

## 5. Scope guardrails

Keep scope focused on this seam and the systems that make it work. Do not audit unrelated input products except where the recommendation directly depends on them. Hired labour and contractors are capacity inputs, not management simulations. If a leg is advisory-only, finding and documenting that gap is the point of the audit.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/entity-readiness/seams/soil-test-nitrate-credit-recommendation/` under `prompt_results/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical, High, Medium or Low with an exact file/symbol fix and a proposed positive and negative regression scenario per finding. Do not modify source, tests, catalogs, configuration or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/renamed symbols: `src/farmbench/engine/strip-trials.ts#stripTrialAlerts`, `src/farmbench/engine/strip-trials.ts#stripTrialYearReady`, `src/farmbench/engine/crop-zones.ts#zoneStandPlanterParity`.
Changed files: `src/farmbench/engine/market-system.ts`, `src/farmbench/engine/insurance-engine.ts`, `src/farmbench/engine/lender.ts`, `src/farmbench/engine/credit.ts`, `src/farmbench/engine/events.ts`, `src/farmbench/engine/strip-trials.ts`, `src/farmbench/engine/crop-zones.ts`.
Resolved in current source (do not re-report as open):
- Audit resolved items hold: `createSoilTestRecord` derives composites from `field.soil` with no caller nitrate input and freshness weighting is live.
- `stripTrialAlerts` publishes the Night-coupled cadence from `observe-alerts.ts:3006`.
- `zoneStandPlanterParity` is defined in `crop-zones.ts` but has no caller outside its module.
Remaining caveats: F1 (Night settlement writes the measured nitrate back into the sampled pool and the recommendation credits the same measurement) and F2 (freshness of the same test is computed differently by advice, order and settlement) were still open, with F3..F6 (optional sampling labour, ledger-bypassing cash update, wrong quality-consumer citation, latent second credit mutation) still open in the matching audit; re-verify. No runtime probe was performed.
