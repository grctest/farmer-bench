# Prompt: lacewing release (FarmBench individual-entity audit)

You are auditing FarmBench for agentic readiness under **one narrow entity: the `lacewing` beneficial release (Lacewing, 0.3 efficacy, 2,200¢, 35 days, targeting soybean_aphid and corn_rootworm)**. The question is whether **this one biological control** is simulated end to end: its profile and price, the release action and cap, the live suppression seam against soybean_aphid and corn_rootworm, expiry, observation and the economics of the release.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and `lat.md/tools.md` as the current implementation map (`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md` and `lat.md/navigation.md` are absent from this checkout); do not read `plans/` or `deferred/` to establish current status.

Focus especially on:

- `lat.md/precision-agronomy.md` — Beneficial insects; Pest pressure.
- `lat.md/crops.md`, `lat.md/weather.md` — Yield, release timing and weather.
- `lat.md/enterprise-economics.md`, `lat.md/finance-night.md`, `lat.md/scoring.md` — Release cost and settlement.
- `lat.md/tool-catalog.md`, `lat.md/tool-domains.md` — Exposed scouting and release tools.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders and the public tool surface are supposed to work, and what a complete 365-day operational loop for lacewing release is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent playing a full 365-day season choosing a Lacewing release instead of a spray. Choose and record a fixed seed, ruleset, opening scenario and horizon. The agent prices the release, checks the target pest and window, applies it and verifies the harvested quality responds. The beneficial is priced biological state, not an IPM strategy.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, sales or environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a harvest window falling outside the horizon, but it cannot prove that a dispatcher path succeeds.

## 3. Trace the entire end-to-end operational loop for lacewing release

Classify a stage as **fully functional** only when all applicable gates pass:

- **Exposed** — exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias and required alternative; no placeholder or shadow registration.
- **Reachable** — `availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity, inventory, cash, certifications and enabling tools let a correct agent arrive without hidden state or caller-forged values.
- **Executed** — dispatcher validation, normalization and idempotency route to the real handler; synchronous actions mutate state; work orders bind qualified resources or queue with an actionable activation path; scheduler/Night systems actually run.
- **Effective** — the intended production, quality, risk, compliance or economic variable changes; dependent reads and settlement consume persisted truth rather than caller labels; every sale outlet enforces the same gates.
- **Observable and recoverable** — observations, status tools, alerts, deadlines and opportunities disclose state, prerequisites and the next enabling tool; rejection codes are specific and non-destructive; retry and recovery paths work.
- **Settled and durable** — cash, receivables, inventory and NAV post once; invariants and snapshots survive the next tick, phase and year boundary; scoring includes the relevant assets and liabilities.
- **Repeatable and economical** — a second cycle or equivalent season path works, guard paths fail safely, and a fixed-seed 365-day run can reach terminal state without harness faults. Report technical support and economic viability separately; neither generic reference profitability nor one seed establishes entity profitability.

For each stage record the public tool/action and exact schema, registration and availability predicate, handler, engine mutation, scheduler/Night caller, persisted state and invariants, observation/alert, ledger/NAV settlement, exact source symbol, and evidence class. A helper, constant, state field or notice without a live caller is not an implemented loop.

Walk every one of these beneficial release-specific stages and decide whether the described reality is actually present, reachable and consequential:

1. **Identity and profile.** The beneficial is `lacewing` (Lacewing, 0.3 efficacy, 2,200¢ release, 35-day persistence, targets soybean_aphid and corn_rootworm). Verify `BENEFICIAL_PROFILES` loads `lacewing`, `MAX_BENEFICIAL_RELEASES_PER_FIELD = 6`, `MIN_SUPPRESSION = 0.4` and that `scout_field`/scouting expose the profile from state.

2. **Release action and cost.** Verify the release tool charges the per-acre band (2,200¢ × field acres) and decrements a matching persisted input lot when one is available, writes a dated release with its target pest and 35-day window, enforces the six-release cap, and that a rejected release posts no cash or inventory.

3. **Suppression math and the live seam.** Verify `beneficialSuppression` is defined in `src/farmbench/engine/beneficials.ts` and reaches settlement through `src/farmbench/engine/beneficials.ts#cropRelevantBeneficialSuppression` and `src/farmbench/engine/agronomy.ts#fieldPestSuppression` into `fieldPestQuality`; `beneficialFieldFactor` is the scouting/release-view read, so do not credit it as the settlement path. Check the release's provisional efficacy band from `BENEFICIAL_PROFILES` and require its provenance to be visible.

4. **Pest interaction.** Verify a live release against soybean_aphid and corn_rootworm actually reduces the relevant pest pressure and improves the harvested quality or yield, and that the effect survives a second field with no release as a control.

5. **Expiry and repeatability.** Verify the 35-day window expires deterministically, suppression is driven by the strongest active release and is floored (not capped) by `Math.max(MIN_SUPPRESSION, 1 − efficacy)` with `MIN_SUPPRESSION = 0.4`, and the release list persists across a tick and year boundary.

6. **Observation and alerts.** Verify scouting discloses active releases, target pests, days remaining and suppression, plus the next enabling tool; a hidden release is agent friction.

7. **Failure modes and recovery.** Enumerate the six-release cap, insufficient cash or inventory, an invalid target pest, an expired release and a duplicate release. Verify each rejection is specific, non-destructive and recoverable.

8. **Profit, invariants and repeatability.** Reconcile a fixed-seed year for `lacewing` through 2,200¢ release against the yield/grade saved on soybean_aphid and corn_rootworm, repeat a second season to prove persistence and `assertStateInvariants` holds, and report technical support and economics separately.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick.

Specifically verify:

- `src/farmbench/engine/beneficials.ts#BENEFICIAL_PROFILES`, `#MAX_BENEFICIAL_RELEASES_PER_FIELD`, `#MIN_SUPPRESSION`, `#beneficialSuppression` — that `lacewing` is a bounded, priced release.
- `src/farmbench/engine/beneficials.ts#cropRelevantBeneficialSuppression`, `src/farmbench/engine/agronomy.ts#fieldPestSuppression`, `src/farmbench/engine/beneficials.ts#beneficialFieldFactor` — that the live path reaches settlement and the scouting helper is advisory.
- `src/farmbench/tools/registry/field-work.ts`, `src/farmbench/engine/tick.ts#runTick`, `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants` — that tools, expiry and state survive the tick.

## 5. Scope guardrails

Keep scope on the single `lacewing` release and the pest it suppresses. Audit crops, sprayers and labour only where a release directly depends on them. The stale `beneficialFieldFactor` documentation is a finding to expose, not a reason to pass the loop.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/entity-readiness/beneficials/lacewing/` under `prompt_results/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash or money mint), High (advertised capability dead, materially misleading, economically exploitable or major compliance gap), Medium (partial mechanic, hidden state or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/renamed symbols: `src/farmbench/engine/beneficials.ts#MIN_SUPPRESSION` is now exported (0.4) and `src/farmbench/engine/beneficials.ts#beneficialProvenanceId` is live through `src/farmbench/tools/registry/field-work.ts#release_beneficials`; the handler now returns `releaseId`, `lotId` and `provenanceId`.
Changed files: `src/farmbench/engine/beneficials.ts`, `src/farmbench/engine/pests.ts`, `src/farmbench/engine/observe-alerts.ts`, `src/farmbench/tools/registry/field-work.ts`, `src/farmbench/tools/input-schema-fallbacks.ts`.
Resolved (verified in current source; do not re-report as open):
- The stale dead-settlement-path claim is resolved: `fieldPestSuppression` reaches `fieldPestQuality` through `cropRelevantBeneficialSuppression`; `beneficialFieldFactor` remains a view/scouting read.
- BEN-03 (private `MIN_SUPPRESSION`), BEN-07 (provenance never exposed) and BEN-09/BEN-10 (missing `releaseId`; duplicate release charged again) are resolved: the constant is exported, provenance and id are returned, and the handler rejects same-day duplicates.
- `lotId`/`lot_id` is now forwarded as `options` and admitted by the generated schema; suppression is floored by `Math.max(MIN_SUPPRESSION, 1 - efficacy)`.

Remaining caveat: the `beneficial:lacewing` product row now exists in `bee_supply.json`, so the lot path is reachable and `scout_field` publishes active releases; the per-acre band charged against a per-each input lot price, the year-boundary window clamp and the first-target-only suppression in the release view remain Low. No runtime probe was performed.
