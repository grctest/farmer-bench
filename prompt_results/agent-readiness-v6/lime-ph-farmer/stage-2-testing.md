# Stage 2 — Testing (Lime-and-pH farmer)

Current-source snapshot for stage 2. Verdict: **Fully functional**.

## Public surface and exact trace

- **Public tool/action:** soil_test (*, mutation blocked at Night) with field_id/fieldId, sampling_mode/samplingMode (standard/precision_grid), optional zone_id/zoneId
- **Registration / availability / phase:** Composite cost and sampling conditions; 1-3 business-day turnaround
- **Handler → engine mutation:** field-work.ts soil_test → soil-test.ts#createSoilTestRecord#soilTestTurnaroundDays#addSoilTestBusinessDays#assessSoilTestSamplingConditions#interpolateSoilTestIdw
- **Scheduler / Night caller:** Result availability gated by clock in soilTestResultAvailable
- **Persisted state and invariants:** soil test record and zone prescription persisted; nitrate credit gated on availability
- **Observation / alert:** test result and availability disclosed
- **Ledger / NAV settlement:** composite cost posted once to ledger
- **Exact source symbols:** tools/registry/field-work.ts; engine/soil-test.ts#soilTestResultAvailable

## Evidence matrix

| Gate | Current-source observation | Source symbol | Evidence class |
|---|---|---|---|
| Exposed | one provider-visible registration; generated schema admits handler keys/aliases | tools/registry.ts#TOOL_REGISTRY | source-verified |
| Reachable | active-domain/opening-state and phase predicates gate the tool | tools/availability.ts#availableToolsForState | source-verified |
| Executed | validateToolArgs/normalizeToolArgKeys/invokeTool reach a real handler | runner/dispatcher.ts | source-verified |
| Effective / settled | postLedgerEntry posts once; computeNav folds persisted state | engine/ledger.ts#postLedgerEntry; engine/scoring.ts#computeNav | source-verified |
| Invariants | assertStateInvariants runs at commit boundaries | engine/state/invariants.ts#assertStateInvariants | source-verified |

## Seven-gate classification

- **Exposed:** single soil_test registration with aliases.
- **Reachable:** field/cash prerequisites apply.
- **Executed:** handler creates test record and posts cost.
- **Effective:** results gated; nitrate credit timing live.
- **Observable and recoverable:** availability disclosed; enabling tools on block.
- **Settled and durable:** cost posts once.
- **Repeatable and economical:** repeatable cycles; no season run.

## Findings touching this stage

- **LP-03 [Medium]** Caller-authored target/buffer pH and rates are not bound to a completed soil test — see findings-and-fixes.md.

A helper, constant, state field, or notice without a live caller is not treated as an implemented loop; runtime success is not claimed without a dispatcher probe.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional — no still-open finding in `findings-and-fixes.md` maps to this stage. Current relevant symbols: `src/farmbench/tools/registry-work-order-lime.ts#LIME_HOPPER_CAPACITY_KG`, `src/farmbench/tools/registry-work-order-lime.ts#LIME_PH_CEILING`, `src/farmbench/engine/soil.ts#coverFractionForField`. Historical stage analysis above is retained; no runtime probe was run.
