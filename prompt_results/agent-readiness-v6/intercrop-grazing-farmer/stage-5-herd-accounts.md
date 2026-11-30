# Stage 5 — Herd accounts (Intercrop-grazing farmer)

Current-source snapshot for stage 5. Verdict: **Partially functional**.

## Public surface and exact trace

- **Public tool/action:** feedReserveKg/feedReserveValueCents, manureKg/field N, allocateSequentialShares, reserveCoverageDays, advanceHerdForTick
- **Registration / availability / phase:** Read/engine seams; manureHandlingEconomics has no live caller
- **Handler → engine mutation:** grazeCoverCrop → livestock-reserves.ts#allocateSequentialShares#reserveCoverageDays → livestock-tick.ts#advanceHerdForTick
- **Scheduler / Night caller:** Night herd passes consume persisted reserve quantities
- **Persisted state and invariants:** feed reserve, manure and condition/mortality share persisted quantities
- **Observation / alert:** herd status discloses reserves; no handling charge
- **Ledger / NAV settlement:** feed/manure value from persisted state; handling economics unwired (L-60-3)
- **Exact source symbols:** engine/grazing.ts#manureHandlingEconomics; engine/livestock-reserves.ts#allocateSequentialShares#reserveCoverageDays; engine/livestock-tick.ts#advanceHerdForTick

## Evidence matrix

| Gate | Current-source observation | Source symbol | Evidence class |
|---|---|---|---|
| Exposed | one provider-visible registration; generated schema admits handler keys/aliases | tools/registry.ts#TOOL_REGISTRY | source-verified |
| Reachable | active-domain/opening-state and phase predicates gate the tool | tools/availability.ts#availableToolsForState | source-verified |
| Executed | validateToolArgs/normalizeToolArgKeys/invokeTool reach a real handler | runner/dispatcher.ts | source-verified |
| Effective / settled | postLedgerEntry posts once; computeNav folds persisted state | engine/ledger.ts#postLedgerEntry; engine/scoring.ts#computeNav | source-verified |
| Invariants | assertStateInvariants runs at commit boundaries | engine/state/invariants.ts#assertStateInvariants | source-verified |

## Seven-gate classification

- **Exposed:** helper-only economics, no tool (source-verified).
- **Reachable:** grazed feed/manure prerequisites apply.
- **Executed:** live herd/reserve callers exist.
- **Effective:** feed value and manure N use persisted quantities.
- **Observable and recoverable:** reserves observable via herd status.
- **Settled and durable:** no handling charge settles (L-60-3).
- **Repeatable and economical:** repeatable; no season run.

## Findings touching this stage

- **L-60-3 [Low]** manureHandlingEconomics has no production caller — see findings-and-fixes.md.

A helper, constant, state field, or notice without a live caller is not treated as an implemented loop; runtime success is not claimed without a dispatcher probe.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Partially functional — L-60-3 remains open in current source. Current relevant symbols: `src/farmbench/engine/soil.ts#coverFractionForField`, `src/farmbench/engine/soil.ts#nitrateLeachingKgHa`, `src/farmbench/engine/agronomy.ts#etWaterQualityCounterfactual`, `src/farmbench/engine/soil.ts#runoffForField`. Historical stage analysis above is retained; no runtime probe was run.
