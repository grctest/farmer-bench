# Stage 3 — Ordering (Variety-selection farmer)

Current-source snapshot for stage 3. Verdict: **Partially functional**.

## Public surface and exact trace

- **Public tool/action:** order_input (M/A/E) with seed product/item, quantity/qty, variety/varietyId, refuge arguments
- **Registration / availability / phase:** Next-morning delivery, deposit, refuge gate, stock caps, supplier shocks
- **Handler → engine mutation:** inputs.ts order_input → input-market.ts#placeInputOrder#seedOrderDepositCents#refugeOrderGate#supplierOrderFill
- **Scheduler / Night caller:** Delivery tick posts scheduled input; supplier shock/strike seeded
- **Persisted state and invariants:** scheduled delivery with deposit and persisted specialtyIdentity
- **Observation / alert:** refuge gate echoes ignoredArgs on caller attestation
- **Ledger / NAV settlement:** deposit/refund and fill priced from catalog/state; no caller economics
- **Exact source symbols:** tools/registry/inputs.ts#inputsToolEntries; engine/input-market.ts#placeInputOrder#seedOrderRefugeCheck#supplierOrderFill

## Evidence matrix

| Gate | Current-source observation | Source symbol | Evidence class |
|---|---|---|---|
| Exposed | one provider-visible registration; generated schema admits handler keys/aliases | tools/registry.ts#TOOL_REGISTRY | source-verified |
| Reachable | active-domain/opening-state and phase predicates gate the tool | tools/availability.ts#availableToolsForState | source-verified |
| Executed | validateToolArgs/normalizeToolArgKeys/invokeTool reach a real handler | runner/dispatcher.ts | source-verified |
| Effective / settled | postLedgerEntry posts once; computeNav folds persisted state | engine/ledger.ts#postLedgerEntry; engine/scoring.ts#computeNav | source-verified |
| Invariants | assertStateInvariants runs at commit boundaries | engine/state/invariants.ts#assertStateInvariants | source-verified |

## Seven-gate classification

- **Exposed:** single order_input registration with aliases.
- **Reachable:** cash/inventory prerequisites apply.
- **Executed:** handler calls real engine order mutation.
- **Effective:** deposit/refuge/short-fill change persisted state.
- **Observable and recoverable:** rejection codes specific; enabling tool order_input.
- **Settled and durable:** deposit posts once; refund on cancel.
- **Repeatable and economical:** repeatable cycles; guard paths reject bad units (source-derived).

## Findings touching this stage

- **VS-03 [Low]** Seed units vs inventory units normalized only at completion — see findings-and-fixes.md.

A helper, constant, state field, or notice without a live caller is not treated as an implemented loop; runtime success is not claimed without a dispatcher probe.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Partially functional — VS-03 remains open in current source. Current relevant symbols: none map directly to variety ranking; re-verified canonical symbols are `src/farmbench/engine/observe-alerts.ts#fieldDecisionProjection` and `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool`. Historical stage analysis above is retained; no runtime probe was run.
