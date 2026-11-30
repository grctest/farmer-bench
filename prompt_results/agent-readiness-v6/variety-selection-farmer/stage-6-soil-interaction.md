# Stage 6 — Soil interaction (Variety-selection farmer)

Current-source snapshot for stage 6. Verdict: **Fully functional**.

## Public surface and exact trace

- **Public tool/action:** get_field_status, get_soil_report/get_soil_status (*)
- **Registration / availability / phase:** Read-only; class ceiling separate from pH sufficiency
- **Handler → engine mutation:** soil-grading.ts#soilClassYieldMultiplier#SOIL_CLASS_YIELD_MULT#compactionUplift#compactionYieldFactor#limeStalenessYieldFactor#stoneDamageProbability → yield.ts#yieldPotential#soilMemoryYieldFactor
- **Scheduler / Night caller:** Night field passes update soil/compaction state
- **Persisted state and invariants:** soil class and compaction persisted on field
- **Observation / alert:** field/soil status disclose stress factors
- **Ledger / NAV settlement:** no direct settlement at this stage; effects priced at harvest
- **Exact source symbols:** engine/soil-grading.ts; engine/yield.ts#yieldPotential#soilMemoryYieldFactor

## Evidence matrix

| Gate | Current-source observation | Source symbol | Evidence class |
|---|---|---|---|
| Exposed | one provider-visible registration; generated schema admits handler keys/aliases | tools/registry.ts#TOOL_REGISTRY | source-verified |
| Reachable | active-domain/opening-state and phase predicates gate the tool | tools/availability.ts#availableToolsForState | source-verified |
| Executed | validateToolArgs/normalizeToolArgKeys/invokeTool reach a real handler | runner/dispatcher.ts | source-verified |
| Effective / settled | postLedgerEntry posts once; computeNav folds persisted state | engine/ledger.ts#postLedgerEntry; engine/scoring.ts#computeNav | source-verified |
| Invariants | assertStateInvariants runs at commit boundaries | engine/state/invariants.ts#assertStateInvariants | source-verified |

## Seven-gate classification

- **Exposed:** single soil read registrations.
- **Reachable:** opening fields expose reads.
- **Executed:** handlers read persisted soil truth.
- **Effective:** class/stone/compaction factors affect establishment and yield.
- **Observable and recoverable:** soil status discloses factors; enabling tools for amendments.
- **Settled and durable:** no cash at read stage.
- **Repeatable and economical:** repeatable; no season run.

## Findings touching this stage

- No open or resolved finding is scoped to this stage.

A helper, constant, state field, or notice without a live caller is not treated as an implemented loop; runtime success is not claimed without a dispatcher probe.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional — no still-open finding in `findings-and-fixes.md` maps to this stage. Current relevant symbols: none map directly to variety ranking; re-verified canonical symbols are `src/farmbench/engine/observe-alerts.ts#fieldDecisionProjection` and `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool`. Historical stage analysis above is retained; no runtime probe was run.
