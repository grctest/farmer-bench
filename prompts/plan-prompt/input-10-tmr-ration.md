# Prompt: total mixed ration (input product entity) (FarmBench individual-entity audit)

You are auditing FarmBench for agentic readiness under **one narrow entity: the `tmr-ration` purchased feed product**. The question is whether a bought mixed ration becomes a component-complete ration that actually drives gain and milk, rather than a purchase that only debits cash.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, and `lat.md/navigation.md` as the current implementation map; do not read `plans/` or `deferred/` to establish current status.

Focus especially on:

- `lat.md/livestock-systems.md#Nutrition and growth` — ration components, FCR and switch penalties.
- `lat.md/livestock.md#Dairy and processing` — milk response to feed.
- `lat.md/catalog-domains.md#Products, markets, and finance` — feed catalog authority.
- `lat.md/finance.md#Ledger` — feed expense posting.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders and the public tool surface are supposed to work, and what a complete audit of this one entity is supposed to prove.

## 2. Adopt the persona

Adopt the perspective of an AI agent auditing one narrow FarmBench entity through the public tool surface. Choose and record a fixed seed, ruleset, opening scenario and horizon; do not assume seed 1 profitability or generic reference profitability proves the entity works.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, sales or environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility, but cannot prove that a dispatcher path succeeds.

## 3. Trace the entire end-to-end operational loop for this entity

Classify a stage as **fully functional** only when all applicable gates pass:

- **Exposed** — exactly one catalog row and one purchase/feed action with complete schemas.
- **Reachable** — cash, a herd and the documented storage capacity make the purchase available.
- **Executed** — the purchase posts one expense and creates a real feed lot with a unique id.
- **Effective** — `evaluateRation` reads `TMR_COMPONENTS` and `SPECIES_RATIONS` to change gain or milk, never a caller-declared nutrition value.
- **Observable and recoverable** — component completeness, switch days and next enabling tool are disclosed; an incomplete ration rejects specifically.
- **Settled and durable** — feed is consumed once per ration, survives the tick and year boundary, and reconciles with NAV.
- **Repeatable and economical** — a second herd or season cannot reuse the same lot or avoid the documented switch penalty.

For each stage record the public tool, handler, mutation, Night caller, observation, ledger effect, exact source symbol and evidence class. A helper or constant without a live caller is not an implemented entity.

Walk every one of these entity-specific stages and decide whether the described reality is actually present, reachable and consequential:

1. **Catalog identity** — the `tmr-ration` row loads with price, components and species scope from catalog authority; a caller price is rejected.
2. **Purchase and lot** — the purchase posts one cash expense and creates a uniquely identified feed lot with the documented quantity.
3. **Component gate** — `evaluateRation` refuses a ration missing a published component and reports the specific deficiency.
4. **Growth or milk reach** — a complete ration changes `dailyGainCeilingKg` or milk components through the live species ration path, not just a notice.
5. **Switch discipline** — changing to or from the TMR incurs the published penalty on the documented transition days and cannot be evaded by relabelling.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow schemas and availability, then trace handler → engine mutation → Night feed pass → observation → ledger/gain → invariants. Specifically verify:

- `src/farmbench/engine/livestock-ration.ts#SPECIES_RATIONS`, `src/farmbench/engine/livestock-ration.ts#TMR_COMPONENTS`, `src/farmbench/engine/livestock-ration.ts#evaluateRation` — that the purchased ration is evaluated live.
- `src/farmbench/engine/livestock-growth.ts#dailyGainCeilingKg`, `src/farmbench/engine/dairy-operations.ts#deriveMilkComponents`, `src/farmbench/engine/scoring.ts#computeNav` — that nutrition reaches production and value.

## 5. Scope guardrails

Keep scope focused on this one input product and the herd it feeds. Do not audit unrelated feed products except where the ration directly depends on them. Hired labour and contractors are capacity inputs, not management simulations. If a nutrition leg is advisory-only, finding and documenting that gap is the point of the audit.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/entity-readiness/input/tmr-ration/` under `prompt_results/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical, High, Medium or Low with an exact file/symbol fix and a proposed positive and negative regression scenario per finding. Do not modify source, tests, catalogs, configuration or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

- Re-derived from current source; dated audit IDs are cross-checked against today's `src/` and not re-reported as open.
- New: `src/farmbench/engine/calibrated-livestock.ts#normalizeCalibratedSpeciesId` is the current species-identity authority for ration paths.
- Changed files: `src/farmbench/engine/livestock-ration.ts`, `src/farmbench/engine/livestock-nutrition.ts`, `src/farmbench/engine/dairy-operations.ts`, `src/farmbench/engine/livestock-tick.ts`.
- Resolved in audit: live component authority — `evaluateRation` is fed the persisted wagon-mix list; completeness scales gain/milk volume; 7-day switch penalty is stamp-based.
- Verified present: catalog price authority, closed schemas, at-most-once posting, non-destructive rejections, observation and invariant coverage.
F-01 incomplete ration is priced rather than hard-refused; F-02 label-only TMR counts as complete; F-03 milk fat/protein advisory-only; F-04 economics not evidenced.
- Remaining caveat: - Verified present: catalog price authority, unique feed lot id, at-most-once lot consumption, missing-component observation and invariant coverage.
- Preserve the stages and deliverables above unchanged; use these citations when re-auditing current behavior.
