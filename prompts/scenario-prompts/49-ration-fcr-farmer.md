# Prompt: The ration-and-FCR farmer

You are auditing FarmBench for agentic readiness under **one narrow strategy: a feed-efficiency nutritionist** whose edge is the ration — phased mixes scored against needs, heat-adjusted intake, bunk-space discipline, and transition penalties managed so every kilogram of feed becomes gain. The purpose is to find out whether this narrower nutrition tech tree works end-to-end through the public tool surface over a full 365-day season — not whether the whole farming life works.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and `lat.md/tools.md` as the current implementation map; do not read `plans/` or `deferred/`.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario, and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a bearing period exceeding the horizon, but it cannot prove that a dispatcher path succeeds.

Focus especially on:

- `lat.md/livestock-systems.md` — Nutrition and growth; Disease and health; Housing and grazing.
- `lat.md/nutrient-herd-detail.md` — Reserves and mortality; Body condition and hazards.
- `lat.md/livestock.md` — Herds; Detail levels.
- `lat.md/crops.md` — Forage enterprise; Nutrients and fertilizer.
- `lat.md/weather.md` — Daily weather; Work windows.
- `lat.md/finance.md` — Ledger; Night settlement.
- `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/tool-domains.md`, `lat.md/lat.md` and `lat.md/provenance-integrity.md` — current implementation map and hardening context, not proof of runtime success.

From these documents first, understand how the world, the four-phase/365-day phase clock, Night herd passes, and the public tool surface are supposed to work, and what a feed-efficient herd is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of running this efficient-gain herd and turning a profit. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. The agent scores mixes against phase needs, adjusts for heat and water sizing, respects bunk space, avoids ration-switch penalties, and keeps reserves above mortality thresholds. It does not breed, market, or manage health programmes — feed conversion is the whole edge, and unlike forage-only or grazing farmers it tests purchased and mixed rations rather than pasture.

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

1. **Orientation** — use `get_herd_status` (`*`), `manage_livestock` (`M/A/E`) with `inspect`, `reserves`, or `growth_curve`, and `get_winter_ration` (`*`) to compare phase needs, feed/water cover, quality, weight, and condition. Verify that ration and shortage readings are state-derived and name the next feeding or water action.
2. **Mix design** — use `order_input` (`M/A/E`) to acquire feed lots, `mix_tmr` (`M/A/E`, livestock-gated) to create a `tmr-ration` lot from at least two feed lots, and `manage_livestock action=feed` (`M/A/E`) with `components`, `rationId`, `quantityKg`, `phase`, `transitionDays`, and `bunkCmPerHead`. There is no standalone public ration-scoring tool; verify whether `evaluateRation` results reach gain or only the response.
3. **Weather adjustment** — use `manage_livestock action=water` or `manage_water` (`M/A/E`) for fill/test/treat/thaw/repair and optional `troughSpaces`, `flowLpm`, and `heated`; use `get_winter_ration` for the current thermal read. Trace heat-intake and frozen-water effects into the herd tick, including the `repair_infrastructure_asset` recovery path for a failed `water_system`.
4. **Delivery discipline** — feed integer kilograms from a real lot, then trace sequential share allocation, hunger/thirst tiers, bunk-space intake discount, sorting waste, and ration-switch penalties through Night. Verify the advertised seven-day transition behavior and that a failed or repeated feed call cannot consume the same lot twice.
5. **Growth** — compare `manage_livestock action=growth_curve` with persisted weight, condition, and reserve changes after `advanceHerdForTick` and, when selected, `advanceHerdDetail`. Verify that feed-for-gain, phase gain, heat, and condition math affect production or sale value rather than remaining advisory.
6. **Hazards** — use `manage_livestock action=feed` with `moldRisk`, plus `minerals` and `set_mineral_deficiencies`, to test contaminated feed, mineral correction, copper toxicity, treatment records, and withdrawal. Verify every live-animal and product sale outlet applies the authoritative gate before cash or receivables post.
7. **Profit** — reconcile feed purchases, storage loss, treatment cost, weight/condition, mortality, product or cull settlement, and NAV across a full season and a second feeding cycle. Separate technical support from economic viability; do not infer persona profitability from seed 1 or the generic reference year.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick. Use the current owner of a split or moved symbol rather than assuming an older aggregate file still contains it.

Specifically verify:

- `src/farmbench/tools/livestock/livestock.ts#livestockToolEntries`, `src/farmbench/tools/registry/inputs.ts#inputsToolEntries`, `src/farmbench/tools/registry/foundation.ts#foundationToolEntries`, and `src/farmbench/tools/registry/observe.ts#observeToolEntries` against `src/farmbench/tools/livestock/registry-livestock.ts#manageLivestock`; include action aliases, fallback keys, the livestock-only gate on `mix_tmr`, and the separate `manage_water` wrapper.
- `src/farmbench/engine/livestock-ration.ts#SPECIES_RATIONS`, `src/farmbench/engine/livestock-ration.ts#TMR_COMPONENTS`, `src/farmbench/engine/livestock-ration.ts#evaluateRation`, `src/farmbench/engine/livestock-ration.ts#thermalBandsForDay`, `src/farmbench/engine/livestock-ration.ts#heatIntakeFactor`, `src/farmbench/engine/livestock-ration.ts#sizeWater`, `src/farmbench/engine/livestock-ration.ts#rationSwitchPenalty`, and `src/farmbench/engine/livestock-ration.ts#assessBunkSpace`; distinguish helper math from values consumed by `src/farmbench/engine/livestock-husbandry.ts#herdDiscipline` and `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`.
- `src/farmbench/engine/calibrated-livestock.ts#SPECIES_LIFECYCLE_BASELINES`, `src/farmbench/engine/calibrated-livestock.ts#feedForGainKg`, `src/farmbench/engine/livestock-growth.ts#SPECIES_GROWTH_CURVES`, and `src/farmbench/engine/livestock-growth.ts#weightAtAgeKg`; verify actual callers and detail-level behavior.
- `src/farmbench/engine/livestock-reserves.ts#allocateSequentialShares`, `src/farmbench/engine/livestock-reserves.ts#hungerTierForShare`, `src/farmbench/engine/livestock-reserves.ts#thirstTierForShare`, `src/farmbench/engine/livestock-reserves.ts#waterFreezeFraction`, `src/farmbench/engine/livestock-reserves.ts#reserveQualityReport`, `src/farmbench/engine/livestock-reserves.ts#reserveCoverageDays`, `src/farmbench/engine/livestock-reserves.ts#conditionDrift`, `src/farmbench/engine/livestock-reserves.ts#dailyMortality`, and `src/farmbench/engine/livestock-reserves.ts#NOMINAL_FEED_VALUE_CENTS_PER_KG` through `src/farmbench/engine/livestock.ts#updateLivestock` and `src/farmbench/engine/livestock.ts#createLivestockSystem`.
- `src/farmbench/engine/livestock-ration.ts#assessFeedHazard`, `src/farmbench/engine/livestock-health.ts#feedHazardHealthFactor`, `src/farmbench/engine/livestock-depth.ts#feedHazardTrigger`, `src/farmbench/engine/livestock-nutrition.ts#mineralBalancingDose`, `src/farmbench/engine/livestock-nutrition.ts#supplementMinerals`, `src/farmbench/engine/livestock-nutrition.ts#assessCopperPoisoning`, `src/farmbench/engine/livestock-nutrition.ts#applyCopperPoisoning`, and `src/farmbench/engine/livestock-nutrition.ts#COPPER_TOXICITY_WITHDRAWAL_DAYS`; identify advisory-only helpers and prove treatment/withdrawal persistence.
- `src/farmbench/engine/forage.ts#setForageBudget`, `src/farmbench/engine/forage.ts#forageCoverDays`, `src/farmbench/engine/forage.ts#applyForageWorkOrderCompletion`, `src/farmbench/tools/registry-work-order-forage.ts#forageToolEntries`, and `src/farmbench/engine/storage-logistics.ts#consumeInventoryQuantity`; do not cite the private `baleForage` helper as a public symbol.
- `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` across `manage_livestock sell`, `cull_livestock`, `process_livestock`, `send_to_processing`, `sell_product`, auction, and processor delivery; verify caller price/grade/transport arguments cannot improve settlement and that rejected calls do not partially debit inventory.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/observe-alerts.ts#herdDecisionProjection`, `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool`, and `src/farmbench/engine/observe-alerts.ts#namedDeadlines`; then reconcile `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#computeNav`, and `src/farmbench/engine/state/invariants.ts#assertStateInvariants` across a tick and year boundary.
- Check duplicate lot/session/notice IDs, integer-kg and litre quantities, repeated-call idempotency, inventory value removal, caller-trusted economics, rollback after rejection, and the activation/recovery path for every queued or paused operation.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not audit breeding, health programmes, grazing rotations, or price strategy except where a ration decision directly changes them. The lens is whether feed efficiency is live and profitable.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/agent-readiness-v6/ration-fcr-farmer/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash, or money mint), High (advertised capability dead, materially misleading, economically exploitable, or major compliance gap), Medium (partial mechanic, hidden state, or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration, or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/relevant symbols: `src/farmbench/engine/calibrated-livestock.ts#normalizeCalibratedSpeciesId`, `src/farmbench/engine/livestock-husbandry.ts#DISPOSAL_COMPOUND_DEADLINE_DAYS`, `src/farmbench/engine/livestock-sale-gate.ts#procedureAdjustedSaleCents`.
Changed files: `src/farmbench/engine/livestock-nutrition.ts`, `src/farmbench/engine/livestock-ration.ts`, `src/farmbench/engine/livestock-husbandry.ts`, `src/farmbench/engine/livestock-sale-gate.ts`.
Resolved since audit: RF-01 `feedLivestock` debits each `consumedComponents` lot with integer shares and rejects short lots; RF-06 `mineralBalancingDose` has live callers; `assessBunkSpace` is consumed in `herdDiscipline`. RF-07 narrowed - `sizeWater` acts through `sizingShare` plus a separate flat trough penalty.
Still open (Low): RF-03 - feed-hazard recognition is thin: only `mineral-mix` and `sheep-mineral` carry composition profiles in `FEED_COMPOSITION_CATALOG`, so every other feed SKU falls through to the generic cross-use/abrupt-switch branches.
Matching audit re-read: `prompt_results/agent-readiness-v6/ration-fcr-farmer/findings-and-fixes.md`.
