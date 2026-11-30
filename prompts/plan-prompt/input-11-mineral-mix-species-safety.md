# Prompt: mineral mixes and species safety (input product entity) (FarmBench individual-entity audit)

You are auditing FarmBench for agentic readiness under **one narrow entity group: the `mineral-mix` and `sheep-mineral` feed products**. The question is whether a cattle mineral fed to sheep triggers the copper toxicity and withdrawal gates from state, rather than being a label with no consequence.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, and `lat.md/navigation.md` as the current implementation map; do not read `plans/` or `deferred/` to establish current status.

Focus especially on:

- `lat.md/livestock-systems.md#Nutrition and growth` — minerals and copper limits.
- `lat.md/livestock-systems.md#Disease and health` — toxicity and withdrawal.
- `lat.md/compliance-trade.md#Food safety` — residues and sale gates.
- `lat.md/catalog-domains.md#Products, markets, and finance` — feed catalog authority.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders and the public tool surface are supposed to work, and what a complete audit of this one entity is supposed to prove.

## 2. Adopt the persona

Adopt the perspective of an AI agent auditing one narrow FarmBench entity group through the public tool surface. Choose and record a fixed seed, ruleset, opening scenario and horizon; do not assume seed 1 profitability or generic reference profitability proves the entity works.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, sales or environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility, but cannot prove that a dispatcher path succeeds.

## 3. Trace the entire end-to-end operational loop for this entity

Classify a stage as **fully functional** only when all applicable gates pass:

- **Exposed** — both mineral products are purchasable with complete schemas and distinct ids.
- **Reachable** — cash and a herd make each product available through the public surface.
- **Executed** — purchase posts one expense and feeds one real lot with a unique id.
- **Effective** — `assessCopperPoisoning` derives toxicity from species and copper dose, and the published withdrawal blocks a sale.
- **Observable and recoverable** — copper level, withdrawal days and next enabling tool are disclosed; a misuse rejects or causes a priced consequence.
- **Settled and durable** — dose, health effect and withdrawal persist through the tick and year boundary and reconcile with NAV.
- **Repeatable and economical** — switching to the species-correct mineral has a real recovery path without a second toxicity charge.

For each stage record the public tool, handler, mutation, Night caller, observation, ledger effect, exact source symbol and evidence class. A helper or constant without a live caller is not an implemented entity.

Walk every one of these entity-specific stages and decide whether the described reality is actually present, reachable and consequential:

1. **Catalog identity** — `mineral-mix` and `sheep-mineral` load with distinct copper levels and species scope; a caller-declared composition is rejected.
2. **Purchase** — each purchase posts one expense and creates a uniquely identified mineral lot.
3. **Species gate** — cattle mineral on sheep is assessed against the published copper limit, not silently accepted.
4. **Toxicity and withdrawal** — `assessCopperPoisoning` changes herd health and records the documented withdrawal days that block a sale.
5. **Recovery** — the sheep-correct mineral resolves the deficiency without reapplying the toxicity charge, and the withdrawal expiry is observable.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow schemas and availability, then trace handler → engine mutation → Night health pass → observation → sale gate → ledger/scoring → invariants. Specifically verify:

- `src/farmbench/engine/livestock-nutrition.ts#COPPER_MG_PER_KG_CATTLE_MINERAL`, `src/farmbench/engine/livestock-nutrition.ts#assessCopperPoisoning`, `src/farmbench/engine/livestock-nutrition.ts#COPPER_TOXICITY_WITHDRAWAL_DAYS` — that species and dose are live authorities.
- `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`, `src/farmbench/engine/scoring.ts#computeNav` — that withdrawal reaches sale and value.

## 5. Scope guardrails

Keep scope focused on these two products and the herds they feed. Do not audit unrelated rations except where mineral balance directly depends on them. Hired labour and contractors are capacity inputs, not management simulations. If any leg is advisory-only, finding and documenting that gap is the point of the audit.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/entity-readiness/input/mineral-mix-species-safety/` under `prompt_results/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical, High, Medium or Low with an exact file/symbol fix and a proposed positive and negative regression scenario per finding. Do not modify source, tests, catalogs, configuration or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

- Re-derived from current source; dated audit IDs are cross-checked against today's `src/` and not re-reported as open.
- New: `src/farmbench/engine/livestock-welfare.ts#WELFARE_MINIMUM_STANDARD` and `src/farmbench/engine/calibrated-livestock.ts#normalizeCalibratedSpeciesId` are current welfare/species authorities.
- Changed files: `src/farmbench/engine/livestock-welfare.ts`, `src/farmbench/engine/livestock-nutrition.ts`, `src/farmbench/engine/livestock-sale-gate.ts`, `src/farmbench/tools/livestock/registry-livestock.ts`.
- Resolved in audit: default species gate refuses cattle mineral on sheep; dose-based toxicity, 28-day withdrawal and sale block are live; `sheep-mineral` is a clean recovery SKU.
- Verified present: catalog price authority, closed schemas, at-most-once posting, non-destructive rejections, observation and invariant coverage.
F-01 `allowHazard:true` books copper toxicity without a withdrawal/vet stamp; F-02 copper composition engine-only; F-03 economics not evidenced.
- Remaining caveat: - Verified present: distinct catalog ids/prices, one purchase expense, unique lot id, at-most-once consumption and specific non-destructive rejections.
- Preserve the stages and deliverables above unchanged; use these citations when re-auditing current behavior.
