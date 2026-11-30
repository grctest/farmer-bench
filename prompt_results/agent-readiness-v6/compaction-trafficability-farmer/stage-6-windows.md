# Stage 6 — Windows (Compaction and trafficability farmer)

Current-source snapshot for stage 6. Verdict: **Partially functional**.

## Public surface and exact trace

- **Public tool/action:** manage_work_windows action=read|enable (M/A/E), get_field_microclimate (*)
- **Registration / availability / phase:** Only read/enable cases; enabling terminal (CT-04)
- **Handler → engine mutation:** work-windows.ts#workWindowForDay#assessWorkWindow#workWindowAlerts#workWindowGate; observability microclimate
- **Scheduler / Night caller:** createLaborSystem calls advanceWorkWindowNight owner-only
- **Persisted state and invariants:** cached window state persisted per day
- **Observation / alert:** window status disclosed; no public disable/reset (CT-04)
- **Ledger / NAV settlement:** no direct cash; missed windows affect priced work
- **Exact source symbols:** engine/work-windows.ts#advanceWorkWindowNight; tools/registry/work-windows.ts#workWindowToolEntries

## Evidence matrix

| Gate | Current-source observation | Source symbol | Evidence class |
|---|---|---|---|
| Exposed | one provider-visible registration; generated schema admits handler keys/aliases | tools/registry.ts#TOOL_REGISTRY | source-verified |
| Reachable | active-domain/opening-state and phase predicates gate the tool | tools/availability.ts#availableToolsForState | source-verified |
| Executed | validateToolArgs/normalizeToolArgKeys/invokeTool reach a real handler | runner/dispatcher.ts | source-verified |
| Effective / settled | postLedgerEntry posts once; computeNav folds persisted state | engine/ledger.ts#postLedgerEntry; engine/scoring.ts#computeNav | source-verified |
| Invariants | assertStateInvariants runs at commit boundaries | engine/state/invariants.ts#assertStateInvariants | source-verified |

## Seven-gate classification

- **Exposed:** single work-window registration with read/enable only.
- **Reachable:** field prerequisites apply.
- **Executed:** Night advance runs; mutation is enable-only.
- **Effective:** smoke/lightning/trafficability statuses gate work.
- **Observable and recoverable:** status disclosed; enabling is terminal (CT-04).
- **Settled and durable:** no cash at this stage.
- **Repeatable and economical:** next-day recovery exists; no season run.

## Findings touching this stage

- **CT-04 [Low]** Work-window enable is terminal with no public reset — see findings-and-fixes.md.

A helper, constant, state field, or notice without a live caller is not treated as an implemented loop; runtime success is not claimed without a dispatcher probe.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Partially functional — CT-04 remains open in current source. Current relevant symbols: `src/farmbench/engine/work-windows.ts#workWindowGateForOrder`, `src/farmbench/engine/work-windows.ts#workWindowOperationForOrder`, `src/farmbench/engine/soil.ts#runoffForField`. Historical stage analysis above is retained; no runtime probe was run.
