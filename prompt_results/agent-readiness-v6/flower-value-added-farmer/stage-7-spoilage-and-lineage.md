# Stage 7 — Spoilage and lineage (flower value-added)

**Stage verdict:** Partially functional. Seed 1 (header only, **not executed**), `standard` ruleset, default opening, 365-day horizon. Evidence: **source-verified**.

**Scope:** `record_chain_audit`, `sample_lot`, `get_lot_provenance`; verify finished-good lineage reaches a raw stem lot, spoilage is observable, and a spoiled batch cannot be re-sold or haircut twice.

## Evidence matrix

| Link | Current source (file#symbol:line) | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry/compliance.ts#complianceToolEntries` (`record_chain_audit`); `src/farmbench/tools/registry/quality.ts#qualityToolEntries` (`sample_lot`, `get_lot_provenance`) | source-verified | Audit/sampling tools registered once. |
| Provider schema / aliases | `src/farmbench/tools/registry.ts#exportToolSchemas:802`; `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME:226` | source-verified | `lot_id`/`product_id` admitted. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool:832` | source-verified | Lot id validation. |
| Handler | `src/farmbench/engine/chain-audit.ts#recordChainAudit:115` | source-verified | Audit record with lineage. |
| Engine mutation | `src/farmbench/engine/value-added-processing.ts#advanceProcessingNight:732`; `src/farmbench/engine/food-safety.ts#traceabilityComplete:310`; `src/farmbench/engine/postharvest.ts#advancePostharvestNight:532` | source-verified | One-time spoilage; traceability gate. |
| Scheduler / Night caller | `src/farmbench/engine/labor-system.ts#runNightDomainPasses:678` | source-verified | Night passes run. |
| Persisted state / invariants | `src/farmbench/engine/state/invariants-extra.ts#assertValueAddedState:863`, `#assertHistoryAndGradedLots:1910`, `#assertCertifications:805` | source-verified | Bounded audit/graded records. |
| Observation | `src/farmbench/engine/observe-alerts.ts#valueAddedAlerts:1412`, `#postharvestAlerts:1448`; `get_lot_provenance` | source-verified | Spoilage/provenance visible. |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry:141`; `src/farmbench/engine/scoring.ts#environmentalQualityBreakdown` (traceability credit, `scoring.md:19`) | source-verified | Write-down once; traceability credit neutral when absent. |

## Positive path

Lineage and one-time spoilage are real: `recordChainAudit:115` records an audit, `traceabilityComplete:310` gates sale, `advanceProcessingNight:732` and `advancePostharvestNight:532` apply each haircut once (guarded by already-spoiled flags), and `valueAddedAlerts:1412` publishes expiry state. A spoiled batch cannot be re-sold (`finishedGoodSaleGate:342`) or haircut twice.

## Negative / guard path

No flower finished-good lineage exists: no flower raw lot (Stage 2), no flower batch (Stage 4), and no flower finished good to audit. `get_lot_provenance` can only trace supported products back to supported raw inputs, never to a stem lot. The generic lineage machinery is sound but cannot reach the persona's product.

## Findings

- **FV-05 (High):** add flower raw→finished provenance at `src/farmbench/engine/chain-audit.ts#recordChainAudit:115` and `src/farmbench/engine/food-safety.ts#traceabilityComplete:310` so a bouquet lot traces to a stem lot; see [findings-and-fixes.md](findings-and-fixes.md).
