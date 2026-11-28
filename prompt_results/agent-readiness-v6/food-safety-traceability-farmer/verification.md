# Verification — food-safety and traceability farmer

**Re-run metadata:** 2026-11-28, current source commit `b22a8a34` (2026-11-28 01:32 UTC), re-verified after `d65e9624` and `b22a8a34`. Prior v6 deliverables dated 2026-11-27. No source, test, config, catalog, golden/reference artifact or `lat.md/` file was modified.

## Documents read (committed-artifact)

- `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`
- `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/navigation.md`
- `lat.md/compliance-trade.md`, `lat.md/livestock-systems.md`, `lat.md/livestock.md`, `lat.md/marketing-channels.md`, `lat.md/crop-operations.md`
- `README.md`, `CHANGELOG.md`

## Source modules read or symbol-inspected (source-verified)

- `src/farmbench/tools/registry.ts#TOOL_REGISTRY` / `#providerVisibleTools` / `#availableToolsForState` / `#exportToolSchemas`
- `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` / `#fallbackArgKeysFor`
- `src/farmbench/runner/tool-validation.ts#validateToolArgs`, `tools/registry-types.ts#normalizeToolArgKeys`, `runner/dispatcher.ts#invokeTool`
- `src/farmbench/tools/registry/w3-read-tools.ts#foodSafetyStatusTool:402`; `tools/registry/food-safety-residue-lab.ts#run_residue_test:55`
- `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#treatLivestock`; `engine/livestock-health.ts#recordTreatment` / `#checkLivestockSaleAllowed` / `#withdrawalTicksRemaining`
- `src/farmbench/engine/food-safety.ts#residueTestOutcome:132` / `#matchingWithdrawalActive:70` / `#traceabilityComplete:310` / `#finishedGoodSaleBlock:342` / `#processedProductResiduePossible:49`
- `src/farmbench/engine/livestock-sale-gate.ts:142`; `tools/livestock/registry-livestock-sales.ts:619`; `tools/registry/markets.ts:763`; `tools/registry/quotes.ts:758`
- `src/farmbench/engine/value-added-processing.ts#processValueAddedBatch` / `#finishedGoodSaleGate:417` / `#gradedLotSaleGate:332` / `#sourceWithdrawalUntilTick:397`
- `src/farmbench/engine/market-system.ts:1180`; `tools/registry/market-channels.ts:638,675`; `tools/registry/markets-specialty.ts:995`; `tools/registry/markets.ts:171`
- `src/farmbench/engine/elevator.ts#inspectionDefectReveal`; `engine/market-system.ts#applyDeliveryWindowMisses` / `#settleDueProcessing`
- `src/farmbench/engine/chain-audit.ts#recordChainAudit`; `engine/verification.ts#evaluateVerificationCheck`; `engine/operations-log.ts#recordCompletedWorkOrder`
- `src/farmbench/engine/ledger.ts#postLedgerEntry`; `engine/scoring.ts#scoreFarmRun`; `engine/state/invariants.ts#assertStateInvariants`; `engine/state/invariants-extra.ts#assertOperationsLogState`

## Method

Traced `TOOL_REGISTRY` → schema/availability → dispatcher → handler → engine mutation → Night → observation → ledger/NAV/scoring → invariants by direct source reads and targeted symbol searches. Every prior finding's exact symbol was re-opened; sale-outlet and preview gaps were confirmed closed.

## Evidence classes used

- **source-verified** for all current traces and finding statuses.
- **committed-artifact** for `lat.md/` docs, root `README.md`, `CHANGELOG.md`.
- **historical** for prior-audit claims retained only as leads.
- No **runtime-probed** evidence.

## Re-status of prior audit findings

- **H-37-1 — STILL OPEN. M-37-2 — PARTIALLY RESOLVED (Low).**
- **M-37-3 — FIXED.** All primary sale outlets call `finishedGoodSaleGate`/`gradedLotSaleGate`.
- **L-37-4 — FIXED.** `run_residue_test` provides the pre-sale screen.

## Unresolved checks / blockers

- No fixed-seed 365-day dispatcher run; terminal state, invariants and persona profitability are not runtime-probed.
- No `bun test`, check chain, script or live provider was run.

## Caveat

Source snapshot only at commit `b22a8a34`. Persona params recorded in every artifact: seed `--seed 1` (not executed), `standard` rulesetId, default opening, 365-day horizon (1460 ticks). A source-only audit cannot assert dispatcher success or persona profitability.
