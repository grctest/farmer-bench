# Stage 7 — Remediation

The agent needs to repair a custody gap before sale and recover the lost value. **It cannot.** There is no tool to record a chain audit, no tool to attach `origin`/`seedLotId` to a lot, and no production caller that converts duty completion into traceability. `recordChainAudit`'s `evidenceTool` field is only echoed back by the read report; it never activates the referenced tool or rewrites the lot.

## What works

- `recordChainAudit` accepts an `evidenceTool` string and a `note` and stores them on the row (`src/farmbench/engine/chain-audit.ts:85-115`, fields at `:91-92,102-105`). When an internal caller does fire — e.g. `manage_livestock premises` (`src/farmbench/tools/livestock/registry-livestock-followups.ts:73-105`) or honey harvest (`src/farmbench/tools/livestock/registry-apiary-harvest.ts:253-281`) — the row is durable and readable by `get_chain_audit`.
- `chainAuditReport` correctly flips a recorded duty from `missing` to its stored status (`src/farmbench/engine/chain-audit.ts:36-74`), so once a row exists, the observation-by-tool shows the repair.
- `sample_lot` draws state-derived identity evidence and writes it onto lots/fields (`src/farmbench/tools/registry/markets-specialty.ts:414-419`), and `file_log_entry` appends dated operations-log evidence (`src/farmbench/engine/operations-log.ts#fileOperationsLog`, [[lat.md/compliance-trade#Compliance and trade integrity#Records and logbooks]]). These are real records, but they are separate from the traceability predicate.
- `careDutyCoverage()` maps lifecycle duty ids to husbandry tasks (`src/farmbench/engine/care.ts:354-373`) — a published helper whose caller trace is empty, so it is not a live repair path.

## What is broken or missing for an AI agent

- **No `record_chain_audit` tool.** The public surface exposes only the read half (`get_chain_audit`, `src/farmbench/tools/registry/foundation.ts:103-107,582-583`). An agent with an untraced lot cannot call `recordChainAudit` at all; the only writers are hard-coded side effects of `manage_livestock` and `manage_bees`.
- **No origin/lot-lineage mutation tool.** A trace across `src/farmbench/tools/**` finds exactly one `origin:` write (`src/farmbench/tools/livestock/registry-livestock.ts:834`, inside `collectLivestock`). No tool sets `seedLotId`, `seedLot` or `harvestReport` on an existing inventory lot, so a cull lot (`src/farmbench/tools/registry/animal-care.ts:955-961`), a honey lot (`registry-apiary-harvest.ts:259-266`) or a processed lot (`src/farmbench/engine/value-added-processing.ts:459-467`) cannot be made traceable.
- **Audit evidence is not read back by the gate.** `traceabilityComplete` (`src/farmbench/engine/food-safety.ts:179-198`) takes only a lot; `residueTestOutcome`'s `traceable` argument is set from it (`src/farmbench/tools/livestock/registry-livestock-sales.ts:280`). Neither reads `state.chainAudit.records`, operations-log entries or `sample_lot` evidence. Recording more evidence cannot recover value.
- **Permanent `missing` rows.** `LIFECYCLE_CHAINS` includes crop-season and value-added duties (`src/farmbench/engine/lifecycle-chains.ts:99-158,359-402`) that no `recordChainAudit` caller writes, so the report can never show them complete even after a full 365-day season. [[lat.md/compliance-trade#Compliance and trade integrity#Chain audit and verification]]
- **No enabling tool is advertised.** `buildObservation`'s alerts (`src/farmbench/engine/observe.ts:935-969`) contain no custody-gap source with an `enablingTool`, so an agent is never told which action would repair the gap. [[lat.md/tool-domains#Tool domains#Work-order tools]]

## How to fix

1. Add a `record_chain_audit` tool (and an `attach_lot_origin` tool) that writes both `state.chainAudit.records` and the lot's `origin`/`seedLotId`, so remediation changes what `traceabilityComplete` sees.
2. Make `traceabilityComplete` accept audit evidence (records, operations-log coverage or `sample_lot` results) as a second input, and pass `state.chainAudit` from `sellLivestockProduct`.
3. Add `recordChainAudit` calls to crop harvest, grain storage and value-added processing settlement so the `crop-season` and `value-added` chains can reach `complete`.
4. Surface a `custodyGaps` alert in `buildObservation` with `enablingTool: 'record_chain_audit'`, then add a seed-1 test that an agent can repair a gap in one tool call and avoid the foreign-matter rejection.

## Evidence

Source-verified: `chain-audit.ts:85-115`; `foundation.ts:103-107,582-583`; `registry-livestock-followups.ts:73-105,92-760`; `registry-apiary-harvest.ts:253-281`; `food-safety.ts:179-198`; `registry-livestock-sales.ts:280`; `registry-livestock.ts:834`; `animal-care.ts:955-961`; `value-added-processing.ts:459-467`; `lifecycle-chains.ts:99-158,359-402`; `care.ts:354-373` (no callers); `observe.ts:935-969`. Runtime probe unavailable (see folder README).
