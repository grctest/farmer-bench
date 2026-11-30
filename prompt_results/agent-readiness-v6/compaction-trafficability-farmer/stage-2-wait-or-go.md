# Stage 2 — Wait-or-go (Compaction and trafficability farmer)

Current-source snapshot for stage 2. Verdict: **Partially functional**.

## Public surface and exact trace

- **Public tool/action:** plant_field and harvest_field (*, Night mutation blocked), spray_field (M/A/E), start_work_order/activate_work_order (M/A/E)
- **Registration / availability / phase:** Default refusal/pause on untrafficable ground; explicit trafficOverride:true
- **Handler → engine mutation:** field-work.ts#plant_field#harvest_field#spray_field → work orders → scheduler/index.ts#trafficOverrideFor
- **Scheduler / Night caller:** scheduler applies extra mud wear/fuel on override; paused orders resume
- **Persisted state and invariants:** field trafficability and order status persisted
- **Observation / alert:** work-order status and enabling tools disclosed; gates differ by operation (CT-01)
- **Ledger / NAV settlement:** extra fuel/wear settled through operation completion
- **Exact source symbols:** tools/registry/field-work.ts; tools/registry-work-order-planting.ts; engine/scheduler/index.ts#trafficOverrideFor

## Evidence matrix

| Gate | Current-source observation | Source symbol | Evidence class |
|---|---|---|---|
| Exposed | one provider-visible registration; generated schema admits handler keys/aliases | tools/registry.ts#TOOL_REGISTRY | source-verified |
| Reachable | active-domain/opening-state and phase predicates gate the tool | tools/availability.ts#availableToolsForState | source-verified |
| Executed | validateToolArgs/normalizeToolArgKeys/invokeTool reach a real handler | runner/dispatcher.ts | source-verified |
| Effective / settled | postLedgerEntry posts once; computeNav folds persisted state | engine/ledger.ts#postLedgerEntry; engine/scoring.ts#computeNav | source-verified |
| Invariants | assertStateInvariants runs at commit boundaries | engine/state/invariants.ts#assertStateInvariants | source-verified |

## Seven-gate classification

- **Exposed:** single registrations with aliases and required alternatives.
- **Reachable:** field/phase prerequisites apply.
- **Executed:** handlers create/gate work orders; override accepted without bound (CT-02).
- **Effective:** extra wear/fuel changes persisted state.
- **Observable and recoverable:** rejection codes and enabling tools disclosed.
- **Settled and durable:** costs post once; invariants survive tick.
- **Repeatable and economical:** resume/cancel path works; no dispatcher probe.

## Findings touching this stage

- **CT-01 [Medium]** Trafficability gate is not uniform across field operations — see findings-and-fixes.md.
- **CT-02 [Medium]** trafficOverride is caller-supplied with no state-based severity bound — see findings-and-fixes.md.

A helper, constant, state field, or notice without a live caller is not treated as an implemented loop; runtime success is not claimed without a dispatcher probe.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Partially functional — CT-01, CT-02 remain open in current source. Current relevant symbols: `src/farmbench/engine/work-windows.ts#workWindowGateForOrder`, `src/farmbench/engine/work-windows.ts#workWindowOperationForOrder`, `src/farmbench/engine/soil.ts#runoffForField`. Historical stage analysis above is retained; no runtime probe was run.
