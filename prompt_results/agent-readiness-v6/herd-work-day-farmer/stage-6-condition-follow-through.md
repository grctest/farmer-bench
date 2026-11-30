# Stage 6 — Condition follow-through (Herd-work-day farmer)

Current-source snapshot for stage 6. Verdict: **Partially functional**.

## Public surface and exact trace

- **Public tool/action:** track_condition mode=start/stop, get_welfare_report, manage_livestock inspect/reserves/feed, get_herd_status
- **Registration / availability / phase:** M/A/E for mutations; bounded history
- **Handler → engine mutation:** track_condition handlers → livestock-depth.ts#bodyConditionScore#bcsTrend → livestock-tick.ts#advanceHerdForTick
- **Scheduler / Night caller:** feedHazardLotNotice runs Night (HW-04 resolved)
- **Persisted state and invariants:** bodyConditionScore/bcsTrend/conditionDrift persisted; hazard notices bounded
- **Observation / alert:** welfare/herd status expose condition and feed hazard
- **Ledger / NAV settlement:** condition affects growth/reserves/mortality and sale value through shared seams
- **Exact source symbols:** engine/livestock-depth.ts#bodyConditionScore#bcsTrend#feedHazardTrigger; engine/livestock-reserves.ts#conditionDrift; engine/livestock-tick.ts#advanceHerdForTick

## Evidence matrix

| Gate | Current-source observation | Source symbol | Evidence class |
|---|---|---|---|
| Exposed | one provider-visible registration; generated schema admits handler keys/aliases | tools/registry.ts#TOOL_REGISTRY | source-verified |
| Reachable | active-domain/opening-state and phase predicates gate the tool | tools/availability.ts#availableToolsForState | source-verified |
| Executed | validateToolArgs/normalizeToolArgKeys/invokeTool reach a real handler | runner/dispatcher.ts | source-verified |
| Effective / settled | postLedgerEntry posts once; computeNav folds persisted state | engine/ledger.ts#postLedgerEntry; engine/scoring.ts#computeNav | source-verified |
| Invariants | assertStateInvariants runs at commit boundaries | engine/state/invariants.ts#assertStateInvariants | source-verified |

## Seven-gate classification

- **Exposed:** single registration per tool.
- **Reachable:** opening herd/enable prerequisites apply.
- **Executed:** handlers mutate condition state; Night hazard caller live.
- **Effective:** real weight/condition reach welfare and growth.
- **Observable and recoverable:** bounded history and hazard alerts disclosed.
- **Settled and durable:** settlement uses persisted condition.
- **Repeatable and economical:** repeatable; no season run.

## Findings touching this stage

- **HW-04 [RESOLVED]** feed-hazard trigger has a live Night caller — no longer reproduces.

A helper, constant, state field, or notice without a live caller is not treated as an implemented loop; runtime success is not claimed without a dispatcher probe.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Partially functional — see the current-status gap in `findings-and-fixes.md`. Current relevant symbols: `src/farmbench/engine/livestock-husbandry.ts#DISPOSAL_COMPOUND_DEADLINE_DAYS`, `src/farmbench/engine/livestock-breeding.ts#gestationLossProbability`, `src/farmbench/engine/livestock-sale-gate.ts#procedureAdjustedSaleCents`. Historical stage analysis above is retained; no runtime probe was run.
