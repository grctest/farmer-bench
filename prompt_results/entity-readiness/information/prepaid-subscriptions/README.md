# Prepaid information feeds — information-entity readiness audit

Prompt: `prompts/plan-prompt/sensor-06-prepaid-subscription-feeds.md`. This report is a source-first re-read of the **current** working tree at `/workspace/farmer-bench` (read 2026-12-18). Earlier reports in `prompt_results/entity-readiness/sensor/prepaid-subscription-feeds/` were used only as historical leads for finding IDs and probe ideas; no current status was inherited from them.

No test command, check chain, live model provider, or fixed-seed dispatcher probe was run (operator-forbidden). Runtime behaviour was **not re-probed**; every current claim is `source-verified` static evidence. Committed tool manifests are labelled `committed-artifact` (dated evidence).

## Verdict

| Axis | Verdict |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially functional** — all four feeds are a closed, state-bound catalog; purchase, dupe guard, coverage-scoped fidelity, fee waiver and lag reduction are live in `get_advice`. Gaps: vacuous `advisory_desk` waiver/lag, unreachable subscription cap, expired records never swept, and an observation headline that reports a combined rather than per-source multiplier. |
| Economic viability | **Not verifiable** — no authorized fixed-seed 365-day run. Source arithmetic gives prices 18,000–60,000c for a 365-day term and a full cash expense at purchase with no unexpired-value NAV asset (PS-05). |

A source-only audit can establish a defect or an impossibility; it cannot prove that a dispatcher path succeeds at runtime.

## Persona record

Fixed seed `3` (the committed counterfactual fallback seed), ruleset `standard` (difficulty `standard`, observability `full`), opening scenario `standard` (canonical opening; `starting_capital_cents: 10000000` in `src/farmbench/catalog/data/run-modes/modes.json`, so all four feeds are affordable), horizon 365 days / 1,460 phase ticks. This frame is recorded, not executed. No seed-1 or generic-reference profitability is assumed.

## Documents

- [stage-1-catalog-identity.md](stage-1-catalog-identity.md)
- [stage-2-purchase-and-term.md](stage-2-purchase-and-term.md)
- [stage-3-coverage-scoped-benefit.md](stage-3-coverage-scoped-benefit.md)
- [stage-4-lag-and-visit-cost.md](stage-4-lag-and-visit-cost.md)
- [stage-5-expiry-and-recurrence.md](stage-5-expiry-and-recurrence.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Finding summary

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 0 |
| Medium | 2 |
| Low | 4 |

Historical IDs preserved and re-derived from current source: `PS-01`…`PS-06`. The older `entity-readiness/sensor/prepaid-subscription-feeds` audit's `F-01` (prepaid expensed) and `F-02` (source-id-only coverage) are re-derived as PS-05 and a non-finding respectively — current source makes source-id coverage an explicit published catalog field, not a hidden generic flag.

## Resolved since prior audit

These items are **not** re-reported as open. They were checked against current source:

1. `pruneExpiredSubscriptions` (`info-subscriptions.ts#pruneExpiredSubscriptions`, :142) is now an explicit exported reader used by `subscribe` (`info-economy.ts:511`).
2. `hasActiveSubscription` (`info-subscriptions.ts#hasActiveSubscription`, :150) is the dedupe authority (`info-economy.ts:516`).
3. `publishedSensorNoiseMultiplier` (`info-sensors.ts#publishedSensorNoiseMultiplier`, :101) is the shared published band.
4. **Invariant not pinning catalog terms** (one of the six prior Low caveats) — RESOLVED: `invariants-community.ts#assertSubscriptions` now compares `kind`, `costCents`, `noiseMultiplier`, `lagReductionDays` and the full covered-source set to `subscriptionDefinition` (:328-339), and is wired into `invariants.ts#assertStateInvariants` (:196).
5. **Ignored `noiseMultiplier`** (prior Low caveat) — RESOLVED: `subscribe` explicitly refuses caller `noiseMultiplier`/`noise_multiplier` with `VALIDATION_ERROR` (`info-economy.ts:477-489`), and `noiseMultiplier` is absent from the committed `subscribe` provider schema (`docs/reference/tools/observe-6.json`, `committed-artifact`). `get_advice` uses a closed hand-written schema with `additionalProperties: false` (`info-advice.ts:247-271`).
6. Caller-declared feed id / coverage is rejected: the feed id resolves only through `subscriptionDefinition` (unknown → `UNKNOWN_ID`, `info-economy.ts:496-508`), and all term/coverage fields are handler-derived from the catalog record, not from call arguments.

Still open from the six prior Low caveats: **silent expiry transition** (PS-03), **dead `MAX_SUBSCRIPTIONS`** (PS-02), **vacuous `advisory_desk` fee waiver** (PS-01), and **off-by-one / unlabelled expiry publication** (PS-04). Additional current findings: PS-05 (prepaid asset) and PS-06 (combined-noise observation headline).

## Key source anchors

`src/farmbench/engine/info-subscriptions.ts#SUBSCRIPTION_CATALOG` · `#subscriptionDefinition` · `#createActiveSubscription` · `#activeSubscriptions` · `#pruneExpiredSubscriptions` · `#hasActiveSubscription` · `#subscriptionNoiseMultiplier` · `#advisedVisitCostCents` · `#advisedLagDays` · `#scoutingSubscriptionMultiplier` · `#coveredNoiseMultiplier` · `#adviceSubscriptionMultiplier` · `src/farmbench/engine/info-sensors.ts#publishedSensorNoiseMultiplier` · `src/farmbench/engine/info-state.ts#infoDate` · `#addInfoDays` · `#infoNotExpired` · `src/farmbench/engine/info-network.ts#PUBLISHED_ADVICE_SOURCES` · `#adviceObservation` · `src/farmbench/engine/state/invariants-community.ts#assertSubscriptions` · `src/farmbench/tools/registry/info-economy.ts#infoEconomyToolEntries` · `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries` · `src/farmbench/tools/registry/observe.ts#observeToolEntries` · `src/farmbench/engine/observe.ts#buildObservation` · `src/farmbench/tools/registry.ts#TOOL_REGISTRY` · `#providerVisibleTools` · `#availableToolsForState` · `#exportToolSchemas` · `src/farmbench/runner/tool-validation.ts#validateToolArgs` · `src/farmbench/runner/dispatcher.ts#invokeTool` · `src/farmbench/tools/registry/info-common.ts#payCash`.
