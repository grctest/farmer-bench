# Prompt: crop protection products (FarmBench individual-entity audit)

You are auditing FarmBench for agentic readiness under **one narrow entity: `crop protection SKUs` (Crop protection, catalog price)**. The question is whether **this one input** is simulated end to end: catalog identity (`src/farmbench/catalog/data/products/crop_protection.json` supplies the SKUs), purchase and inventory, application mechanics (`applySprayWorkOrder` respects label, PHI/REI/buffer and `resistanceFactorAfterSpray` while debiting inventory), best and worst use, enterprise effect, observation and economics.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and `lat.md/tools.md` as the current implementation map (`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md` and `lat.md/navigation.md` are absent from this checkout); do not read `plans/` or `deferred/` to establish current status.

Focus especially on:

- `lat.md/crops.md` — Nutrients and fertilizer; Soil amendments and biologicals.
- `lat.md/catalog-domains.md`, `lat.md/enterprise-economics.md` — Product catalog, seed populations and varieties.
- `lat.md/land-water.md`, `lat.md/nutrient-herd-detail.md` — Soil state and nutrient uptake curves.
- `lat.md/finance-night.md`, `lat.md/scoring.md` — Purchase cost and NAV.
- `lat.md/tool-catalog.md`, `lat.md/tool-domains.md` — Input purchase and application tools.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders and the public tool surface are supposed to work, and what a complete 365-day operational loop for crop protection products is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent playing a full 365-day season buying and applying crop protection. Choose and record a fixed seed, ruleset, opening scenario and horizon. The agent checks inventory and price, applies it in the right window and rate, verifies the state change and measures the result. The input is priced inventory state, not a nutrient strategy.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, sales or environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a harvest window falling outside the horizon, but it cannot prove that a dispatcher path succeeds.

## 3. Trace the entire end-to-end operational loop for crop protection products

Classify a stage as **fully functional** only when all applicable gates pass:

- **Exposed** — exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias and required alternative; no placeholder or shadow registration.
- **Reachable** — `availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity, inventory, cash, certifications and enabling tools let a correct agent arrive without hidden state or caller-forged values.
- **Executed** — dispatcher validation, normalization and idempotency route to the real handler; synchronous actions mutate state; work orders bind qualified resources or queue with an actionable activation path; scheduler/Night systems actually run.
- **Effective** — the intended production, quality, risk, compliance or economic variable changes; dependent reads and settlement consume persisted truth rather than caller labels; every sale outlet enforces the same gates.
- **Observable and recoverable** — observations, status tools, alerts, deadlines and opportunities disclose state, prerequisites and the next enabling tool; rejection codes are specific and non-destructive; retry and recovery paths work.
- **Settled and durable** — cash, receivables, inventory and NAV post once; invariants and snapshots survive the next tick, phase and year boundary; scoring includes the relevant assets and liabilities.
- **Repeatable and economical** — a second cycle or equivalent season path works, guard paths fail safely, and a fixed-seed 365-day run can reach terminal state without harness faults. Report technical support and economic viability separately; neither generic reference profitability nor one seed establishes entity profitability.

For each stage record the public tool/action and exact schema, registration and availability predicate, handler, engine mutation, scheduler/Night caller, persisted state and invariants, observation/alert, ledger/NAV settlement, exact source symbol, and evidence class. A helper, constant, state field or notice without a live caller is not an implemented loop.

Walk every one of these input product-specific stages and decide whether the described reality is actually present, reachable and consequential:

1. **Identity and catalog.** The input is `crop protection SKUs` (Crop protection, catalog price). Verify `src/farmbench/catalog/data/products/crop_protection.json` supplies the SKUs, and that the catalog or engine profile loads it with state-derived price, units and provenance; a caller-supplied price or quantity is a finding.

2. **Purchase and inventory.** Verify the purchase tool debits cash once, adds integer units to input inventory, enforces any lead time and that a rejected purchase posts nothing.

3. **Application mechanics.** Verify `applySprayWorkOrder` respects label, PHI/REI/buffer and `resistanceFactorAfterSpray` while debiting inventory. The application must change real soil, seed or crop state with the published rate and units, not just a notice.

4. **Best and worst use.** Verify good and bad use produce different outcomes: correct rate/timing/window improves the intended variable, while over-application, stale or out-of-window use produces the documented burn, leaching, carryover or waste penalty and is observable.

5. **Interaction with the enterprise.** Verify the input's effect reaches yield, quality or herd state at the right stage and that dependent reads consume persisted truth rather than the caller's claimed application.

6. **Observation and alerts.** Verify the status/scouting tools and `buildObservation` disclose inventory, rate, window and the next enabling tool; a hidden expiry or empty inventory is agent friction.

7. **Failure modes and recovery.** Enumerate insufficient inventory or cash, an out-of-window application, a wrong crop or unit, a caller-forged rate and a duplicate application. Verify each rejection is specific, non-destructive and recoverable.

8. **Profit, invariants and repeatability.** Reconcile a fixed-seed year for `crop protection SKUs` through purchase and application cost against the yield/quality gained, repeat a second season to prove state persistence and `assertStateInvariants` holds, and report technical support and economics separately.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick.

Specifically verify:

- `src/farmbench/catalog/products.ts#ProductCatalogSchema`, `#loadProductCatalog`, `src/farmbench/catalog/schemas.ts#CROP_IDS` — that `crop protection SKUs` is catalog-backed with validated price and units.
- `src/farmbench/engine/fertilizer.ts#isFertilizerProductId`, `#fertilizerNutrientApplication`, `src/farmbench/engine/soil.ts#applyNutrients`, `#applyLime`, `src/farmbench/engine/soil-amendments.ts#AMENDMENT_PROFILES`, `#applySoilAmendment` — that application changes persisted soil state.
- `src/farmbench/engine/varieties.ts#varietiesForCrop`, `#rankVarieties`, `src/farmbench/catalog/seed-populations.ts#seedRateSeedsPerAcre`, `#seedPopulationForCrop` — that seed and variety choices are distinct and reach population.
- `src/farmbench/engine/tick.ts#runTick`, `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants` — that inventory, cash and effect survive the tick.

## 5. Scope guardrails

Keep scope on the single `crop protection SKUs` input and the state it changes. Audit crops, soil, weather and labour only where an input action directly depends on them. For `crop protection SKUs`: a spray that only emits a notice is a core-loop finding.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/entity-readiness/inputs/crop-protection/` under `prompt_results/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash or money mint), High (advertised capability dead, materially misleading, economically exploitable or major compliance gap), Medium (partial mechanic, hidden state or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

- Re-derived from current source; dated audit IDs are cross-checked against today's `src/` and not re-reported as open.
- New: `src/farmbench/engine/application-constraints.ts#carryoverPlantBackDays`/`#carryoverPlantBackMet` and `src/farmbench/engine/community.ts#SPRAY_DRIFT_RISK_TOLERANCE` are live certification/drift authorities.
- Changed files: `src/farmbench/engine/application-constraints.ts`, `src/farmbench/engine/community.ts`, `src/farmbench/engine/pests.ts`, `src/farmbench/engine/sprayer-hygiene.ts`, `src/farmbench/engine/certifications.ts`.
- Resolved in audit: live handlers are `applySprayWorkOrder`, `createSprayWorkOrder` and `resistanceFactorAfterSpray` (single-sourced); spray residues survive settlement and inventory is debited.
- Verified present: catalog price authority, closed schemas, at-most-once posting, non-destructive rejections, observation and invariant coverage.
- Remaining caveat: PRO-1 `rate_l_ac` bypasses the label max-rate block and `LABEL_RATE_EXCEEDED` is unregistered; PRO-2 unregistered `INCOMPLETE_TICKET`; PRO-3 annual maximum rate never enforced; PRO-5 economics not evidenced; PRO-6 caller-overridable expiry.
- Preserve the stages and deliverables above unchanged; use these citations when re-auditing current behavior.
