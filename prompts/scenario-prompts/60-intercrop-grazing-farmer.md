# Prompt: The intercrop-grazing farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a companion-crop integrator** whose edge is the second enterprise under the cash crop — planting clover, vetch, or cereal rye companions, grazing them with the herd for feed and manure, then terminating for nitrogen credit and residue. The purpose is to find out whether this narrower intercrop-livestock seam works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, and `lat.md/navigation.md` as the current implementation map; do not read `plans/` or `deferred/`.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario, and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a bearing period exceeding the horizon, but it cannot prove that a dispatcher path succeeds.

Focus especially on:

- `lat.md/crops.md` — Intercropping and polyculture; Forage enterprise; Nutrients and fertilizer; Crop development.
- `lat.md/livestock-systems.md` — Housing and grazing; Nutrition and growth.
- `lat.md/livestock.md` — Herds; Detail levels.
- `lat.md/nutrient-herd-detail.md` — Recommendations; Uptake shapes; Reserves and mortality.
- `lat.md/environmental-systems.md` — Manure application; Manure storage and valorization.
- `lat.md/finance.md` — Ledger; Night settlement.
- `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/tool-domains.md`, `lat.md/navigation.md`, `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md` — current implementation map and hardening context, not proof of runtime success.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, Night herd passes, and the public tool surface are supposed to work, and what a grazed-companion operation is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this two-layer farm and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent plants one companion per field, grazes it within paddock-rest and residual rules, terminates for N credit and residue, and feeds the herd partly off the companion. It does not run no-till systems, trade, or expand — the companion-herd seam is the whole edge, and unlike the regenerative farmer it tests the graze-and-terminate livestock link rather than the tillage system.

Before collecting evidence, record the fixed seed, ruleset id, opening scenario/state and active domains, and 365-day horizon. Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Do not run `bun test`, the full check chain, or a live model provider. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically. Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Do not assume seed 1 profitability or generic reference profitability proves this persona; report technical support and economic viability separately.

## 3. Trace the entire end-to-end operational loop

Classify a stage as **fully functional** only when all applicable gates pass:

- **Exposed** — exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias, and required alternative; no placeholder or shadow registration.
- **Reachable** — `availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity, inventory, cash, certifications, and enabling tools let a correct agent arrive without hidden state or caller-forged values.
- **Executed** — dispatcher validation, normalization, and idempotency route to the real handler; synchronous actions mutate state; work orders bind qualified resources or queue with an actionable activation path; scheduler/Night systems actually run.
- **Effective** — the intended production, quality, risk, compliance, or economic variable changes; dependent reads and settlement consume persisted truth rather than caller labels; every sale outlet enforces the same gates.
- **Observable and recoverable** — observations, status tools, alerts, deadlines, and opportunities disclose state, prerequisites, and the next enabling tool; rejection codes are specific and non-destructive; retry and recovery paths work.
- **Settled and durable** — cash, receivables, inventory, and NAV post once; invariants and snapshots survive the next tick, phase, and year boundary; scoring includes the relevant assets and liabilities.
- **Repeatable and economical** — a second cycle or equivalent season path works, guard paths fail safely, and a fixed-seed 365-day run can reach terminal state without harness faults. Report technical support and economic viability separately; neither generic reference profitability nor one seed establishes persona profitability.

For each stage record the public tool/action and exact schema, registration and availability predicate, handler, engine mutation, scheduler/Night caller, persisted state and invariants, observation/alert, ledger/NAV settlement, exact source symbol, and evidence class. A helper, constant, state field, or notice without a live caller is not an implemented loop.

1. **Orientation** — use `get_intercrop_status` (`*`), `get_field_status` (`*`), and `get_herd_status` (`*`) to read companion identity/age, standing forage, grazing history, rest, parasite load, termination eligibility, herd feed reserves, and field nutrients. Verify that alerts name `plant_intercrop`, `graze_cover_crop`, or `terminate_intercrop`.
2. **Planting** — use `plant_intercrop` (`M/A/E`) with `fieldId`/`field_id` and closed `companionId`/`companion_id` (`clover`, `vetch`, or `cereal_rye`). Verify one active companion per field, engine-priced seed cost, initial forage, and rejection when a prior companion is still active; this is a direct mutation, not a field work order.
3. **Grazing** — use `graze_cover_crop` (`M/A/E`) with `fieldId`/`field_id`, `herdId`/`herd_id`, and integer `days` 1–30; it requires an existing herd and ruminant species. Trace the 21-day rest, residual/forage floor, `checkRotation`, `grazePaddock`, feed-reserve credit, manure return, labor cost, and record cap without assuming scheduler capacity accounting.
4. **Termination** — use `terminate_intercrop` (`M/A/E`) with `fieldId`/`field_id`. Verify minimum age, one-time termination, per-cover N credit, residue, forage removal, zoned-field behavior, and year-boundary timestamps. Keep this direct companion path distinct from `terminate_crop` work-order cover termination.
5. **Herd accounts** — trace grazed feed into `feedReserveKg`/`feedReserveValueCents`, manure into `manureKg` and field N, then through `allocateSequentialShares`, `reserveCoverageDays`, and `advanceHerdForTick`. Verify `manureHandlingEconomics` has a live caller before treating it as part of settlement.
6. **Cash-crop interplay** — trace `intercropFactor` into `createAgronomySystem` for the early competition window, and termination N/residue into soil, yield, and quality. Check `cerealRyeImmobilizationPenaltyLbAc` and `applyCropNutrientUptake` callers; do not assume the companion credit and standard cover-crop credit compose identically.
7. **Profit** — reconcile companion seed, grazing labor, feed value, manure/nutrient return, competition, termination timing, yield, and NAV. Repeat plant-graze-terminate cycles and cross a year boundary; separate technical support from economic viability without relying on seed 1 or the generic reference year.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick. Use the current owner of a split or moved symbol rather than assuming an older aggregate file still contains it.

Specifically verify:

- `src/farmbench/tools/registry/intercropping.ts#intercroppingToolEntries` against `src/farmbench/engine/intercropping.ts#plantIntercrop`, `src/farmbench/engine/intercropping.ts#grazeCoverCrop`, `src/farmbench/engine/intercropping.ts#terminateIntercrop`, and `src/farmbench/engine/intercropping.ts#coverTerminationReady`; check exact schemas, aliases, phases, herd availability, and rejection data.
- `src/farmbench/engine/intercropping.ts#INTERCROP_PROFILES`, `src/farmbench/engine/intercropping.ts#intercropFactor`, and `src/farmbench/engine/intercropping.ts#intercropAlerts` through `src/farmbench/engine/agronomy.ts#createAgronomySystem`; verify competition ends at the implemented age and no caller can supply a custom credit or forage value.
- `src/farmbench/engine/grazing.ts#PADDOCK_REST_DAYS_REQUIRED`, `src/farmbench/engine/grazing.ts#RESIDUAL_MIN_CM`, `src/farmbench/engine/grazing.ts#checkRotation`, `src/farmbench/engine/grazing.ts#grazePaddock`, `src/farmbench/engine/grazing.ts#restPaddockGrowth`, and `src/farmbench/engine/grazing.ts#PARASITE_DECAY_PER_REST_DAY`; verify the companion adapter and year-aware elapsed-rest math.
- `src/farmbench/engine/housing-grazing.ts#pastureGrowthKgHa`, `src/farmbench/engine/housing-grazing.ts#stockingDensityAuHa`, `src/farmbench/engine/housing-grazing.ts#overstockingConditionPenalty`, and `src/farmbench/engine/grazing.ts#manureHandlingEconomics`; distinguish live pasture/stocking callers from helper-only economics.
- `src/farmbench/engine/livestock-reserves.ts#reserveCoverageDays`, `src/farmbench/engine/livestock-reserves.ts#allocateSequentialShares`, and `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`; verify feed value, reserve depletion, condition, and mortality use the same persisted quantities.
- `src/farmbench/engine/soil.ts#coverCropNitrogenCredit`, `src/farmbench/engine/nutrient-recommendations.ts#cerealRyeImmobilizationPenaltyLbAc`, and `src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake`; identify which path actually consumes companion termination versus standard cover termination.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/observe-alerts.ts#fieldDecisionProjection`, `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool`, `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#computeNav`, and `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.
- Check caller-trusted companion/forage/N-credit values, kg/ha versus total kg and acres versus hectares, integer days/head, duplicate grazing/notice IDs, fractional reserve quantities, rest/termination year math, partial mutation on rejection, ledger/NAV durability, and recovery after overgrazing or early termination.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit tillage policy, herd breeding, health programmes, or marketing except where a companion decision directly changes them. The lens is whether the intercrop-livestock seam is live and profitable.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/agent-readiness-v6/intercrop-grazing-farmer/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash, or money mint), High (advertised capability dead, materially misleading, economically exploitable, or major compliance gap), Medium (partial mechanic, hidden state, or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration, or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/relevant symbols: `src/farmbench/engine/soil.ts#coverFractionForField`, `src/farmbench/engine/soil.ts#nitrateLeachingKgHa`, `src/farmbench/engine/agronomy.ts#etWaterQualityCounterfactual`, `src/farmbench/engine/soil.ts#runoffForField`.
Changed files: `src/farmbench/engine/soil.ts`, `src/farmbench/engine/agronomy.ts`, `src/farmbench/engine/crop-nutrients.ts`, `src/farmbench/tools/registry/intercropping.ts`.
Resolved since audit: M-60-1 - `fieldDecisionProjection` emits `field:*:cover_ready` with `requires terminate_intercrop`, `salesAlertEnablingTool` maps that id and `intercropAlerts` is published; the remaining count-only readout is L-60-1r.
Still open (Critical): C-60-1 - `terminate_intercrop` requires a terminate order that `createTerminateWorkOrder` refuses for companion-only fields, so termination, N credit and residue payoff are unreachable.
