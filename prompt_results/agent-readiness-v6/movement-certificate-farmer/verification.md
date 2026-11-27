# Verification — movement-certificate farmer

## Documents and source read

- Prompt: `prompts/74-movement-certificate-farmer.md` (full).
- Design docs: `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/tool-catalog.md` (Field and animals; Info, compliance, and systems), `lat.md/tool-plumbing.md` (Livestock tools; Livestock sales and processing), `lat.md/tools.md`, `lat.md/navigation.md` inventory, `lat.md/tool-domains.md`, `lat.md/livestock-systems.md` (Movement, processing, and reportables; Disease and health; Welfare and husbandry), `lat.md/nutrient-herd-detail.md` inventory, `lat.md/livestock.md`, `lat.md/compliance-trade.md` inventory, `lat.md/finance.md`, `lat.md/finance-night.md` inventory, `lat.md/scoring.md`, `lat.md/state-seams.md`, `lat.md/invariants.md`, `lat.md/simulation.md`; root `README.md` and `CHANGELOG.md`.
- Source modules read or symbol-verified: `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `#availableToolsForState`; `src/farmbench/tools/registry-types.ts#TOOL_ARG_ALIASES`, `#normalizeToolArgKeys`, `#toolStatusForCode`; `src/farmbench/tools/input-schema-fallbacks.ts` and `input-schema-fallbacks.json`; `src/farmbench/runner/tool-validation.ts#validateToolArgs`; `src/farmbench/runner/dispatcher.ts:1169,1387`; `src/farmbench/tools/livestock/registry-livestock-followups.ts#manageLivestockFollowups` (:60-289,1043-1047); `src/farmbench/tools/livestock/livestock.ts#livestockToolEntries`; `src/farmbench/tools/registry/foundation.ts#foundationToolEntries` (:106-177,185-760); `src/farmbench/tools/registry/animal-care.ts:666,862`; `src/farmbench/tools/registry/markets.ts:948`; `src/farmbench/tools/livestock/registry-livestock-sales.ts:458,1171-1190`; `src/farmbench/tools/registry/scheduler.ts:622`; `src/farmbench/engine/livestock-movements.ts` (`appendHerdMovement`, `HERD_MOVEMENT_CAP`, `movementPage`, `issueMovementCertificate`, `certificateForHerd`, `movementReport`); `src/farmbench/engine/livestock-cohorts.ts#MOVEMENT_RECORD_CAP`, `#saleGateForHerd`; `src/farmbench/engine/livestock-husbandry.ts#arrivalStandstill`; `src/farmbench/engine/livestock-reportable.ts#orderStandstill`, `#standstillStatus`, `#REPORTABLE_STANDSTILL_DAYS`; `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`, `#LIVESTOCK_SALE_GATE_CODES`; `src/farmbench/engine/chain-audit.ts#recordChainAudit`, `#chainAuditReport`; `src/farmbench/engine/verification.ts#evaluateVerificationCheck`, `#verificationFieldsFor`, `#cleanAuditCreditCents`; `src/farmbench/engine/observe.ts#buildObservation`, `observe-views.ts`, `observe-alerts.ts`; `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#scoreFarmRun`, `#environmentalQualityBreakdown`; `src/farmbench/engine/state/invariants.ts#assertStateInvariants`, `invariants-livestock.ts`, `invariants-community.ts#assertCareLedgers`.

## Evidence classes used

- **source-verified** for registry, schema, dispatcher, handler, movement, gate, audit, verification, ledger and invariant claims.
- **committed-artifact** for published reference-year profitability flags.
- **historical** for prior `agent-readiness*/` material used only as leads.
- No claim is labelled **runtime-probed**.

## What was not run

No `bun test`, full check chain, CLI commands, scripts, fixed-seed dispatcher probes, runtime probes or live providers were executed. No seed, ruleset, opening scenario or livestock-detail level was played.

## Caveats and unresolved checks

- A parallel remediation stream (A1–A16) may have changed source after this snapshot; re-check MV-01 through MV-04 before treating them as open.
- The 256-row rollover consequence is a source-derived state transition, not an executed probe; actual multi-year movement volume was not played.
- `nutrient-herd-detail.md`, `finance-night.md` and `compliance-trade.md` were consulted as context only; all substantive claims cite source symbols.
