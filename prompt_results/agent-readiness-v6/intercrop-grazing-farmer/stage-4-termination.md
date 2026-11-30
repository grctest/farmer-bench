# Stage 4 — Termination (Intercrop-grazing farmer)

Current-source snapshot for stage 4. Verdict: **Not functional**.

## Public surface and exact trace

- **Public tool/action:** terminate_intercrop (M/A/E) with fieldId/field_id; distinct from terminate_crop work-order cover termination
- **Registration / availability / phase:** Critical C-60-1: requires bound terminate_cover work order with machine
- **Handler → engine mutation:** registry/intercropping.ts#terminate_intercrop → intercropping.ts#terminateIntercrop#coverTerminationReady; registry-work-orders.ts#createTerminateWorkOrder#COVER_TERMINATION_CROP_IDS
- **Scheduler / Night caller:** No Night dependency once unblocked
- **Persisted state and invariants:** termination timestamp and N/residue/forage effects persisted
- **Observation / alert:** status discloses termination eligibility; work-order enabling tool returned
- **Ledger / NAV settlement:** N credit and residue are the payoff, currently unreachable via direct path (C-60-1)
- **Exact source symbols:** tools/registry/intercropping.ts#intercroppingToolEntries (:89); engine/intercropping.ts#terminateIntercrop (:390)

## Evidence matrix

| Gate | Current-source observation | Source symbol | Evidence class |
|---|---|---|---|
| Exposed | one provider-visible registration; generated schema admits handler keys/aliases | tools/registry.ts#TOOL_REGISTRY | source-verified |
| Reachable | active-domain/opening-state and phase predicates gate the tool | tools/availability.ts#availableToolsForState | source-verified |
| Executed | validateToolArgs/normalizeToolArgKeys/invokeTool reach a real handler | runner/dispatcher.ts | source-verified |
| Effective / settled | postLedgerEntry posts once; computeNav folds persisted state | engine/ledger.ts#postLedgerEntry; engine/scoring.ts#computeNav | source-verified |
| Invariants | assertStateInvariants runs at commit boundaries | engine/state/invariants.ts#assertStateInvariants | source-verified |

## Seven-gate classification

- **Exposed:** single termination registration with aliases.
- **Reachable:** bound work-order prerequisite blocks companion-only fields (C-60-1).
- **Executed:** engine terminateIntercrop is real but unreachable from the direct tool.
- **Effective:** N credit/residue would change soil; companion rye credit mismatches advice (L-60-4).
- **Observable and recoverable:** ENABLING_TOOL_REQUIRED returned; observation cover_ready alert names terminate_intercrop.
- **Settled and durable:** credit would post once if reached.
- **Repeatable and economical:** second termination fails safely; core loop blocked until C-60-1 fixed.

## Findings touching this stage

- **C-60-1 [Critical]** direct companion termination is unreachable behind a work-order prerequisite — see findings-and-fixes.md.
- **L-60-4 [Low]** companion rye termination bypasses immobilization advice — see findings-and-fixes.md.

A helper, constant, state field, or notice without a live caller is not treated as an implemented loop; runtime success is not claimed without a dispatcher probe.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Not functional — C-60-1, L-60-4 remain open in current source. Current relevant symbols: `src/farmbench/engine/soil.ts#coverFractionForField`, `src/farmbench/engine/soil.ts#nitrateLeachingKgHa`, `src/farmbench/engine/agronomy.ts#etWaterQualityCounterfactual`, `src/farmbench/engine/soil.ts#runoffForField`. Historical stage analysis above is retained; no runtime probe was run.
