# Stage 5 — Stewardship (Variety-selection farmer)

Current-source snapshot for stage 5. Verdict: **Partially functional**.

## Public surface and exact trace

- **Public tool/action:** file_specialty_document, record_isolation, relicense_seed (M/A/E); order_input refuge checks; plant_field seed-SKU/seed-lot gates
- **Registration / availability / phase:** Refuge gate fail-closed on persisted acres; caller attestation ignored
- **Handler → engine mutation:** input-market.ts#refugeOrderGate#seedOrderRefugeCheck → specialty-contracts.ts#refugeComplianceMet#stewardshipAudit#seedSkuGateMet; input-market.ts#relicenseSeedLot
- **Scheduler / Night caller:** No Night dependency; gates at order/plant
- **Persisted state and invariants:** refuge acres persisted on lots/deliveries/fields by caller
- **Observation / alert:** stewardshipAudit(true) caller-independent; no stand evidence (VS-04)
- **Ledger / NAV settlement:** stewardship fine/license fee posts once where applicable
- **Exact source symbols:** engine/specialty-contracts.ts#refugeComplianceMet#REFUGE_REQUIRED_PCT#cleanoutHoursRequired#stewardshipAudit#seedSkuGateMet; engine/input-market.ts#refugeOrderGate

## Evidence matrix

| Gate | Current-source observation | Source symbol | Evidence class |
|---|---|---|---|
| Exposed | one provider-visible registration; generated schema admits handler keys/aliases | tools/registry.ts#TOOL_REGISTRY | source-verified |
| Reachable | active-domain/opening-state and phase predicates gate the tool | tools/availability.ts#availableToolsForState | source-verified |
| Executed | validateToolArgs/normalizeToolArgKeys/invokeTool reach a real handler | runner/dispatcher.ts | source-verified |
| Effective / settled | postLedgerEntry posts once; computeNav folds persisted state | engine/ledger.ts#postLedgerEntry; engine/scoring.ts#computeNav | source-verified |
| Invariants | assertStateInvariants runs at commit boundaries | engine/state/invariants.ts#assertStateInvariants | source-verified |

## Seven-gate classification

- **Exposed:** single M/A/E registrations where schemas apply.
- **Reachable:** seed lot/field prerequisites apply.
- **Executed:** handlers call real engine gates/mutations.
- **Effective:** refuge compliance from persisted seam, not planted stand (VS-04).
- **Observable and recoverable:** shortfall code and enabling tool disclosed.
- **Settled and durable:** fine/fee posts once.
- **Repeatable and economical:** recovery via relicense_seed; no season run.

## Findings touching this stage

- **VS-04 [Low]** Stewardship/refuge clears without planted-stand evidence — see findings-and-fixes.md.

A helper, constant, state field, or notice without a live caller is not treated as an implemented loop; runtime success is not claimed without a dispatcher probe.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Partially functional — VS-04 remains open in current source. Current relevant symbols: none map directly to variety ranking; re-verified canonical symbols are `src/farmbench/engine/observe-alerts.ts#fieldDecisionProjection` and `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool`. Historical stage analysis above is retained; no runtime probe was run.
