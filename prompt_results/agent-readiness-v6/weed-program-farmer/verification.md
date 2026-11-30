# Verification — weed-program farmer (re-run 2026-11-29)

**Metadata:** HEAD `b170effb`; prior snapshot `b22a8a34`; `agronomy.ts` +32, `registry-work-order-activation.ts` +69, `soil.ts` +15. No source, test, config, catalog, `lat.md/`, prompt or reference artifact modified.

## Documents read (committed-artifact)
`lat.md/agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `navigation.md`, `crops.md`, `compliance-trade.md`, `precision-agronomy.md`, `land-water.md`, `crop-operations.md`, root `README.md`, `CHANGELOG.md`.

## Source modules inspected (source-verified)
- `tools/registry.ts#TOOL_REGISTRY:579`, `#availableToolsForState:715`, `#providerVisibleTools:741`, `#exportToolSchemas:807`; `tools/input-schema-fallbacks.ts:232,909`; `runner/tool-validation.ts:43`; `tools/registry-types.ts:357`; `runner/dispatcher.ts:901`.
- `tools/registry/observability.ts#getStorageStatus`-adjacent field status, `projectWeedSeedbank` caller at `:427`; `tools/registry/field-work.ts#fieldWorkToolEntries`; `tools/registry/info-economy.ts#infoEconomyToolEntries`; `engine/observe.ts#buildObservation:2702`.
- `engine/agronomy.ts#createAgronomySystem`, `#fieldMoaResistance:300`, `#weedCompletionCharges:411` (memo substring `:420-424`), `#fieldPestQuality:557` (caller `:1123`); `engine/soil.ts#advanceWeedSeedbank:1135`, `#projectWeedSeedbank:1159`, `#decayHerbicideCarryover:1210`.
- `tools/registry-work-orders.ts#createSprayWorkOrder:1411`, `#createOperationWorkOrder:290`; `tools/registry/field-work-resistance.ts#withRecordedSprayMode:36`, `#sprayThresholdBlock:102`; `tools/registry-work-order-activation.ts#activateOperationWorkOrder:129`; `engine/crop-operations.ts#applyFieldOperationCompletion:1208`.
- `engine/application-constraints.ts#checkApplicationLabel:343`, `#weedToolDecision:733`, `#reiOverrideConsequence:1244`, `#WEED_TOOL_ECONOMICS:1428`; `engine/ledger.ts#postLedgerEntry:141`.
- `engine/tillage-policy.ts#tillageSystemForbids:98`, `#tillagePolicySettlement:144`; `engine/field-history.ts#rotationAcceptance:107`, `#plantingRotationQuality:567`; `engine/crop-quality.ts#rotationWeedPressure:1388`, `#refinedRotationQualityFactor:582`; `engine/harvest.ts#harvestGrade:172`; `engine/markets.ts#sellSpotLot:794`; `engine/scoring.ts#scoreFarmRun:968`; `engine/state/invariants.ts#assertStateInvariants:115`.

## Method
Direct reads and whole-tree symbol searches along registration → dispatcher → handler → engine → Night → observation → ledger/scoring → invariants. Prior findings re-opened in current owners; fixed seedbank caller re-confirmed by locating the live call.

## Evidence classes
**source-verified** for traces/statuses; **committed-artifact** for docs/baseline; **historical** for prior leads; **runtime-probed** none.

## Re-status of prior findings
M-41-1, M-41-2 still open; L-41-3 fixed; E-41-1 not verifiable.

## Unresolved checks / blockers
No fixed-seed 365-day dispatcher run; terminal state, invariants and persona profitability not runtime-probed. No test/check/script/provider execution.

## Caveat
Source snapshot at `b170effb`. Persona params: seed `--seed 1` (not executed), `standard`, default opening, 365 days (1,460 ticks). A source-only audit cannot assert dispatcher success or persona profitability.

## Renewal verification

Renewed 2026-11-30. Exact source reads used: `src/farmbench/engine/application-constraints.ts#weedChargeMemo`, `src/farmbench/engine/application-constraints.ts#WEED_CHARGE_MEMO_MARKER`, `src/farmbench/engine/soil.ts#projectWeedSeedbank`, `src/farmbench/engine/pests.ts#weedSpeciesTreatmentChargeCents`; changed files `src/farmbench/engine/application-constraints.ts`, `src/farmbench/engine/soil.ts`, `src/farmbench/engine/agronomy.ts`, `src/farmbench/tools/registry/field-work-resistance.ts`. Each still-open finding's symbol was re-opened in current `src/` and each resolved finding was confirmed closed at the symbol recorded in `findings-and-fixes.md`. No live model provider, public-dispatcher probe, `bun test`, or full check suite was run; no source, test, plan, config, or `lat.md/` file was modified.
