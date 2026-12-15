# Prompt: controlled drainage outlet (infrastructure asset entity) (FarmBench individual-entity audit)

You are auditing FarmBench for agentic readiness under **one narrow entity: the controlled drainage outlet and its blocked state**. The question is whether outlet actions change the drainage coefficient, trafficability and yield through one persisted field state, rather than appearing as a status flag nobody consumes.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and `lat.md/tools.md` as the current implementation map (`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md` and `lat.md/navigation.md` are absent from this checkout); do not read `plans/` or `deferred/` to establish current status.

Focus especially on:

- `lat.md/land-water.md#Drainage` — tiles, coefficients and outlets.
- `lat.md/land-water.md#Water operations` — outlet actions and herd water.
- `lat.md/crops.md#Soil` — trafficability and soil water.
- `lat.md/spatial-internals.md` — cell drainage modifiers.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders and the public tool surface are supposed to work, and what a complete audit of this one entity is supposed to prove.

## 2. Adopt the persona

Adopt the perspective of an AI agent auditing one narrow FarmBench entity through the public tool surface. Choose and record a fixed seed, ruleset, opening scenario and horizon; do not assume seed 1 profitability or generic reference profitability proves the entity works.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, sales or environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility, but cannot prove that a dispatcher path succeeds.

## 3. Trace the entire end-to-end operational loop for this entity

Classify a stage as **fully functional** only when all applicable gates pass:

- **Exposed** — exactly one outlet tool family with complete schemas and no shadow action.
- **Reachable** — a tile-drained field and the documented prerequisites let the agent set or block the outlet.
- **Executed** — `setDrainageOutlet` and `setDrainageBlocked` write one state-bound field record each.
- **Effective** — `controlledDrainageRetention` and `effectiveDrainageCoefficientMmPerDay` change soil water on the next tick.
- **Observable and recoverable** — outlet state, trafficability consequence and next enabling tool are disclosed; invalid blocks reject specifically.
- **Settled and durable** — the retained water changes work windows and yield once, surviving the tick and year boundary.
- **Repeatable and economical** — a second season can reset the outlet without duplicating effects or bypassing tile existence.

For each stage record the public tool, handler, mutation, Night caller, observation, ledger effect, exact source symbol and evidence class. A helper or constant without a live caller is not an implemented entity.

Walk every one of these entity-specific stages and decide whether the described reality is actually present, reachable and consequential:

1. **Identity and prerequisite** — the outlet action requires a real tile system; a caller-supplied field id or coefficient is rejected.
2. **Set outlet** — `setDrainageOutlet` records free or controlled mode once with a unique field binding.
3. **Block** — `setDrainageBlocked` fails cleanly until tile exists and then persists one blocked state.
4. **Physics** — `controlledDrainageRetention` and the tile coefficient change soil water and trafficability on the documented tick.
5. **Consequence** — the changed water state reaches a work window and a yield factor, not just a status readout.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow schemas and availability, then trace handler → engine mutation → tick → observation → yield and scoring → invariants. Specifically verify:

- `src/farmbench/engine/water-operations.ts#setDrainageOutlet`, `src/farmbench/engine/water-operations.ts#setDrainageBlocked`, `src/farmbench/engine/water-operations.ts#controlledDrainageRetention` — that the actions are live.
- `src/farmbench/engine/tile-drainage.ts#effectiveDrainageCoefficientMmPerDay`, `src/farmbench/engine/work-windows.ts`, `src/farmbench/engine/scoring.ts#computeNav` — that the physics reaches work and value.

## 5. Scope guardrails

Keep scope focused on this one asset and the field it serves. Do not audit unrelated irrigation or water rights except where the outlet directly depends on them. Hired labour and contractors are capacity inputs, not management simulations. If a leg is advisory-only, finding and documenting that gap is the point of the audit.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/entity-readiness/infra/controlled-drainage-outlet/` under `prompt_results/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical, High, Medium or Low with an exact file/symbol fix and a proposed positive and negative regression scenario per finding. Do not modify source, tests, catalogs, configuration or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

- Re-derived from current source; dated audit IDs are cross-checked against today's `src/` and not re-reported as open.
- New: `src/farmbench/engine/infrastructure-service.ts#fieldInfrastructureServiceFactor` and `src/farmbench/engine/calibrated-weather.ts#majorFloodTrafficabilityDays` are current field/trafficability authorities.
- Changed files: `src/farmbench/engine/water-operations.ts`, `src/farmbench/engine/water-rights.ts`, `src/farmbench/engine/infrastructure-service.ts`, `src/farmbench/tools/registry/water.ts`, `src/farmbench/tools/registry/infrastructure.ts`.
- Resolved since audit: F-D1 — `src/farmbench/tools/registry/infrastructure.ts` now projects `outletControl`, `outletBlocked`, `outletSetDay` and `retentionPct` from `controlledDrainageRetention`; observation also discloses mode/blocked.
- Verified present: effective mm/day, `infrastructureServiceFactor` and blowout probability from the drainage seam; the tool-layer double write is idempotent.
- Remaining caveat: F-D2 no fixed-seed controlled-vs-free outlet yield/work-window/leaching comparison; `src/farmbench/engine/infrastructure-service.ts#fieldInfrastructureServiceFactor` is the general derate authority.
- Preserve the stages and deliverables above unchanged; use these citations when re-auditing current behavior.
