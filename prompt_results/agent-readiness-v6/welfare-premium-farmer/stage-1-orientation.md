# Stage 1 — Orientation (welfare-premium)

**Stage verdict:** Fully functional.

**Scope:** `get_welfare_report`, `get_herd_status`, `manage_livestock action=inspect`; reading herd/farm scores, bands, premium multipliers, care ages, neglect, housing and transport readiness.

## Evidence chain

| Link | Current symbol / entry | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry/animal-care.ts#animalCareToolEntries` (`get_welfare_report` at 519), `src/farmbench/tools/registry/foundation.ts#foundationToolEntries`, `src/farmbench/tools/livestock/livestock.ts#livestockToolEntries` | source-verified | All provider-visible (`*` / M/A/E). |
| Provider schema / aliases | `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `#fallbackInputSchema` | source-verified | Read tools need no mutation keys. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified | Read-only action. |
| Handler | `src/farmbench/tools/registry/animal-care.ts` (519+), `src/farmbench/tools/livestock/registry-livestock.ts#manageLivestock` (99–147) | source-verified | Derives from state. |
| Engine mutation | `src/farmbench/engine/livestock-welfare.ts#herdWelfare` (84), `#farmWelfare` (200), `#welfareBand` (55), `#welfarePremiumMultiplier` (65) | source-verified | Score and premium derived from the same seam. |
| Scheduler / Night caller | `src/farmbench/engine/labor-system.ts#runNightDomainPasses` | source-verified | Care/housing state refreshed nightly. |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified | Care/housing fields bounded. |
| Observation | `src/farmbench/engine/observe.ts` (232–237), `src/farmbench/engine/observe-alerts.ts#herdDecisionProjection` (1364–1369) | source-verified | `welfare` publishes score, band, multiplier, eligibility. |
| Ledger / NAV / scoring | `src/farmbench/engine/scoring.ts#computeNav` | source-verified | Premium applied at sale, not at read. |

## Positive path

`herdDecisionProjection` (observe-alerts.ts:1364–1369) derives `welfare.score`, `welfareBand`, `welfarePremiumMultiplier` and `eligible` from the same `herdWelfare` seam used by the sale paths, so the observation and the buyer-standard flag cannot disagree.

## Negative / guard path

`get_welfare_report` remains an explicit read; no negative path prevents a correct agent from reading the state-derived band. All applicable gates pass for orientation.

## Findings

None.
