# Verification — consequence state contract (source-only)

No runtime probe was authorized or executed. No tests, lint, typecheck, `lat check`, full check chains, or live providers were run. No dispatcher calls were made and no seeds were executed; all claims are source-derived.

## Source checks performed

- Read the prompt file, `prompts/consequences/README.md` (10 gates, matrix columns, anti-disappearance/anti-laundering rules), and non-test `lat.md/` truth (`state-model`, `livestock-systems`, `scheduler`, `scoring`), plus root `README.md` and `CHANGELOG.md`.
- Verified every cited `src/...#symbol` with grep/read before citing; only real ids and symbols are used.
- Traced `TOOL_REGISTRY` to observation, recovery, buyer gates, ledger/scoring, and invariants.

## Symbols verified (live caller confirmed)

`TOOL_REGISTRY`, `availableToolsForState`, `providerVisibleTools`, `invokeTool`, `runTick`, `CANONICAL_SYSTEM_ORDER`, `endPhase`, `createStandardSystems`, `runScheduler`, `careStatus`, `herdIsNeglected`, `recordCareTask`, `advanceHerdForTick`, `settleMortality`, `advanceWeedSeedbank`, `decayHerbicideCarryover`, `compactionUplift`, `finalPlantingCoverage`, `FINAL_PLANTING_VOID_FACTOR`, `autoResumeDecision`, `AUTO_CANCEL_PAUSED_DAYS`, `resumeConditionsMet`, `dryGrainLot`, `effectiveGradeForLot`, `wetBinSpoilageBu`, `mycotoxinRiskIndex`, `preSaleStorageRiskView`, `processHarvestLot`, `lotConsumptionBlock`, `livestockSaleGate`, `LIVESTOCK_SALE_GATE_CODES`, `recordTreatment`, `withdrawalTicksRemaining`, `namedDeadlines`, `noticeEnablingTool`, `herdDecisionProjection`, `buildObservation`, `buildDayPrompt`, `postLedgerEntry`, `postUncoveredObligation`, `computeNav`, `forcedLiquidationNav`, `scoreFarmRun`, `navFor`, `assertStateInvariants`, `writeSnapshotImpl`, `parseSnapshotRow`.

## Year-boundary and replay assertions (source-derived, not executed)

- Cancelled work stays cancelled across rollover: `autoResumeDecision` cancels past the cap rather than completing.
- Prior-year notices carry a year index and are never read as current.
- Snapshots hash state, ledger, and event payloads on commit and recompute the digest on read.
- Canonical hashing omits absent extension keys, keeping standard hashes stable across cycles.

## Run identity

Seeds 1/2/3, ruleset `standard`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365 days (730-day assertions source-derived). No runtime evidence; nothing is claimed as `runtime-probed`.

## Explicitly unverified

- Actual dispatcher success paths and per-outlet buyer parity beyond the traced shared gates.
- Second-cycle and 730-day terminal state; asserted from canonical order and hashing, not executed runs.
- Any helper named in the prompt whose live caller was not traced here is a gap, not a passing mechanic.
