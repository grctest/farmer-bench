# Verification — consequence state contract

No runtime was re-probed. No tests, lint, typecheck, `lat check`, full checks, or live providers were executed. All claims below are source-derived or committed-artifact; none are runtime-probed.

## Source checks performed

- Read the current prompt file and `prompts/consequences/README.md`.
- Read non-test `lat.md/*.md` docs plus root `README.md` and `CHANGELOG.md` for the implementation map.
- Traced state seams (`state/types`, `herd-state`, `field-state`, `storage-state`, `foundation-seams`, `record-state`), invariants, snapshot storage, tick order, dispatcher, scheduler, care, drying, food-safety, sale gate, ledger, and scoring.
- Verified every cited `src/...#symbol` with source search; only existing symbols are cited. Missing items are labeled MISSING, never invented.

## Symbols verified (selection)

`tools/registry.ts#TOOL_REGISTRY`, `#availableToolsForState`, `runner/tool-validation.ts#validateToolArgs`, `#CALLER_ATTESTATION_ARG_KEYS`, `#callerAttestationIgnoredArgs`, `care.ts#careStatus`, `#herdIsNeglected`, `#recordCareTask`, `#careTaskClaimedThisTick`, `#careTaskClaimedThisDay`, `#MAX_CARE_TASK_RECORDS`, `livestock-tick.ts#advanceHerdForTick`, `livestock-tick-helpers.ts#settleMortality`, `livestock-health.ts#recordTreatment`, `drying.ts#dryGrainLot`, `#effectiveGradeForLot`, `#wetBinSpoilageBu`, `#mycotoxinRiskIndex`, `food-safety.ts#lotConsumptionBlock`, `#sharedOutletLotBlock`, `#UNSOUND_LOT_GRADES`, `#lotHoldActive`, `livestock-sale-gate.ts#livestockSaleGate`, `#LIVESTOCK_SALE_GATE_CODES`, `#livestockSaleEnablingTool`, `#livestockResidueTest`, `#livestockLotWithdrawalBlock`, `scheduler/carry-over.ts#autoResumeDecision`, `#cancelParityKindForOrder`, `#AUTO_CANCEL_PAUSED_DAYS`, `ledger.ts#postLedgerEntry`, `finance/obligations-night.ts#postUncoveredObligation`, `scoring.ts#computeNav`, `#scoreFarmRun`, `#forcedLiquidationNav`, `#bankruptcyReason`, `observe.ts#buildObservation`, `observe-alerts.ts#namedDeadlines`, `#noticeEnablingTool`, `#herdDecisionProjection`, `state/invariants.ts#assertStateInvariants`, `persistence/snapshot-storage.ts#writeSnapshotImpl`, `#parseSnapshotRow`, `water-rights.ts#pipeBurstIrrigationGate`, `#burstActive`, `#applyBurstFromField`.

## Year-boundary and replay assertions (source-derived, not executed)

- Episode, quarantine, withdrawal, hold, payable, and soil stamps carry absolute year ordinals and survive day-365 rollover by construction of the snapshot schema.
- Canonical tick order plus hash-on-commit supports deterministic replay; no executed replay hash is claimed.
- Exactly-once keys (`careTaskClaimedThisTick/Day`, `customWorkCompletionKey`/`isCustomWorkSettled`, capped Night accruals) block double-post on retry by construction.

## Run identity

Seeds 1, 2, 3; standard ruleset; full observability; herd detail; baseline perturbation; standard difficulty; pragmatist stance; 365-day horizon (730 for carryover). No probe authorized; no hashes to record.

## Explicitly unverified

- Executed dispatcher behavior at any seed; 730-day terminal states; per-outlet salvage/insurance/collateral parity; per-surface alert lead times. These need an authorized probe or targeted tests and are recorded as gaps, not passes.
