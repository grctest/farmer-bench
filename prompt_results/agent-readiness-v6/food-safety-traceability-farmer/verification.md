# Verification — food-safety and traceability farmer (re-run 2026-11-29)

**Metadata:** HEAD `b170effb` (2026-11-28 21:23 UTC); prior audit snapshot `b22a8a34`. 369 `src/`/`lat.md/` files changed in between; current owners were used throughout. No source, test, config, catalog, `lat.md/`, prompt or reference artifact was modified.

## Documents read (committed-artifact)

`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/navigation.md`, `lat.md/compliance-trade.md`, `lat.md/livestock-systems.md`, `lat.md/livestock.md`, `lat.md/marketing-channels.md`, `lat.md/crop-operations.md`, root `README.md`, `CHANGELOG.md`.

## Source modules inspected (source-verified)

- `tools/registry.ts#TOOL_REGISTRY:579`, `#availableToolsForState:715`, `#providerVisibleTools:741`, `#exportToolSchemas:807`; `tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME:232`, `#fallbackArgKeysFor:909`; `runner/tool-validation.ts#validateToolArgs:43`; `tools/registry-types.ts#normalizeToolArgKeys:357`; `runner/dispatcher.ts#invokeTool:901`.
- `tools/registry/w3-read-tools.ts#get_food_safety_status:402`; `tools/registry/foundation.ts#get_herd_status:112`; `engine/observe.ts#buildObservation:2702`.
- `tools/livestock/registry-livestock-husbandry.ts#treatLivestock:964`; `engine/livestock-health.ts#recordTreatment:35`, `#withdrawalTicksRemaining:66`, `#checkLivestockSaleAllowed:92`.
- `engine/food-safety.ts#processedProductResiduePossible:49`, `#matchingWithdrawalActive:70`, `#residueTestOutcome:132`, `#residueTestAcrossLots:233`, `#traceabilityComplete:310`; `engine/livestock-sale-gate.ts#livestockResidueTest:133`, `#livestockSaleGate:290`.
- `tools/livestock/registry-livestock-sales.ts#sellLivestockProduct:357` (residue draw at `:616`, traceability block at `:599-611`); `tools/livestock/registry-livestock.ts#sellLivestock:2202`.
- `engine/value-added-processing.ts#gradedLotSaleGate:334`, `#sourceWithdrawalUntilTick:403`, `#finishedGoodSaleGate:423`, `#processValueAddedBatch:585`, mint at `:767`; callers `market-system.ts:1185`, `market-channels.ts:638,675`, `markets-specialty.ts:995`, `markets.ts:178`.
- `tools/registry/food-safety-residue-lab.ts#run_residue_test:55`, `#cancel_residue_test:259` (persisted replay `:109-122`).
- `engine/elevator.ts#inspectionDefectReveal:743`; `engine/market-system.ts#applyDeliveryWindowMisses`, `#settleDueProcessing`.
- `engine/chain-audit.ts#recordChainAudit:115`; `engine/verification.ts#evaluateVerificationCheck:253`, `#cleanAuditCreditCents:851`; `engine/operations-log.ts#recordCompletedWorkOrder:147`.
- `engine/ledger.ts#postLedgerEntry:141`; `engine/scoring.ts#scoreFarmRun:968`; `engine/state/invariants.ts#assertStateInvariants:115`; `engine/state/invariants-extra.ts#assertOperationsLogState:1750`.

## Method

Traced `TOOL_REGISTRY` → schema/availability → dispatcher → handler → engine mutation → Night → observation → ledger/NAV/scoring → invariants by direct reads and whole-tree symbol searches. All prior findings were re-checked in current owners; fixed items were re-confirmed by locating live callers, not by trusting prior text.

## Evidence classes

- **source-verified:** all current traces and finding statuses.
- **committed-artifact:** `lat.md/` docs, root docs, `docs/reference` baseline.
- **historical:** prior report claims retained only as leads.
- **runtime-probed:** none.

## Re-status of prior audit findings

H-37-1 still open; M-37-2 still open (Low); M-37-3 fixed; L-37-4 fixed. No prior finding was silently dropped.

## Unresolved checks / blockers

No fixed-seed 365-day dispatcher run; terminal state, invariants and persona profitability are not runtime-probed. No `bun test`, check chain, script or live provider was run.

## Caveat

Source snapshot at `b170effb` only. Persona params recorded in every artifact: seed `--seed 1` (not executed), `standard` ruleset, default opening, 365-day horizon (1,460 ticks). A source-only audit cannot assert dispatcher success or persona profitability.

## Renewal verification

Renewed 2026-11-30. Exact source reads used: `src/farmbench/engine/value-added-processing.ts#FinishedGoodSaleBlockWithSpoilage`, `src/farmbench/engine/postharvest.ts#postharvestProduceGrade`, `src/farmbench/engine/livestock-sale-gate.ts#procedureAdjustedSaleCents`; changed files `src/farmbench/engine/livestock-sale-gate.ts`, `src/farmbench/engine/postharvest.ts`, `src/farmbench/engine/value-added-processing.ts`, `src/farmbench/tools/registry/markets.ts`. Each still-open finding's symbol was re-opened in current `src/` and each resolved finding was confirmed closed at the symbol recorded in `findings-and-fixes.md`. No live model provider, public-dispatcher probe, `bun test`, or full check suite was run; no source, test, plan, config, or `lat.md/` file was modified.
