# Verification — consequence state contract

Re-derived on 2026-12-28 from current source. Evidence class is
**source-verified** unless explicitly marked otherwise.

## Non-re-probe statement

- Runtime was **not re-probed**. No fixed-seed public-dispatcher probe was
  authorized for this pass.
- No tests, lint, typecheck, `lat check`, full checks or live providers were run.
- No `committed-artifact` (reference delta / golden) was treated as current
  runtime proof. Prior `prompt_results/` text is historical only.
- All baseline run-identity values below are the documented defaults recorded
  in `README.md`; they were not re-executed.

## Static source checks

| Check | Result | Evidence |
|---|---|---|
| Cited state seams exist | `HerdState`, `FieldState`, `InventoryLotState`, `HealthEpisodeState`, `NoticeState` resolve | `src/farmbench/engine/state/{herd-state,field-state,storage-state,foundation-seams,record-state}.ts` — source-verified |
| Severity bounds guarded | `weedSeedbank`, `herbicideCarryover`, `weedResistance`, `fieldMoaResistance` checked in `assertFieldChemicalState`; `lotHoldUntilTick`, wet-holding clock, quality grade checked | `invariants.ts#assertFieldChemicalState`, `invariants.ts#assertStorageAssignments`, `invariants-foundation.ts` — source-verified |
| Field mechanical severity bounds | `compaction`, `deepCompaction`, `sprayDamage`, `phosphorusStratification` have **no** invariant check | grep over `src/farmbench/engine/state/` — **gap F-03** |
| Parity gate caller | `weather.ts#assertFrostHarvestGateParity` has 1 occurrence (declaration) in `src/` | `rg` — **gap F-01** |
| Strict tool-reference caller | `enabling-tool-integrity.ts#validateRegisteredToolReferenceStrict` has 1 occurrence (declaration) in `src/` | `rg` — **gap F-02** |
| Care claim idempotency | `careTaskClaimedThisTick` called from `care.ts#recordCareTask`; `careTaskClaimedThisDay` gates same-day repeat gain | `care.ts:478-536` — source-verified |
| Custom-work once-only | `customWorkCompletionKey` / `isCustomWorkSettled` gate `recordCustomWorkSale` | `finance.ts:246-280` — source-verified |
| Shared outlet gate | `lotConsumptionBlock` consumed by spot, elevator, direct channels, donation, feed diversion, insurance, collateral, processing, waste | `food-safety.ts#sharedOutletLotBlock` + callers in `markets.ts`, `market-channels.ts`, `markets-tool-sell-spot.ts`, `community.ts`, `animal-enterprises.ts`, `insurance.ts`, `water-rights.ts`, `dairy-operations.ts` — source-verified |
| Livestock sale gate | `livestockSaleGate` consumed by all sale/auction/processor/outlet handlers | 8 callers in `tools/livestock/**` and `tools/registry/**` — source-verified |
| Observation enabling tool | `noticeEnablingTool` / `finalizeAlert` resolve and validate the tool reference | `observe-alerts.ts:5927-6040` — source-verified |
| Prompt alert slice | `selectPromptAlerts` sorts by severity and dedups by id; `buildDayPrompt` records dropped critical/deadline ids | `providers/prompt.ts:296-304, 511-` — source-verified |
| Snapshot integrity | `writeSnapshotImpl` hashes canonical string; `parseSnapshotRow` recomputes hash and calls `assertStateInvariants` | `snapshot-storage.ts:62-110, 356-384` — source-verified |
| Ledger once-only | `postLedgerEntry` rejects duplicate `onceKey`; rejects closed-period replay | `ledger.ts:150-192` — source-verified |
| NAV single authority | `navFor` tags basis; `scoreFarmRun` forces liquidation basis on bankruptcy | `state/nav.ts`, `scoring.ts:1408-1432` — source-verified |

## Replay and year-boundary assertions (source-derived)

| Assertion | Source basis | Result |
|---|---|---|
| Cause identity survives lot split | `splitGrainLotForUnload` spreads the full lot (keeps `sourceHerdId`, `origin`, grade, hold) | source-verified |
| Cause identity survives processing | `value-added-processing` writes `processedFromLotId`; `lotSourceHerdIds` follows up to 8 hops | source-verified |
| Cause identity survives herd replacement | `HealthEpisodeState.herdId` persists; a new herd gets a new id and does not inherit the episode => ownership transfer does **not** carry the episode | source-verified, **partial gap (F-05)** |
| Quarantine/withdrawal survive rollover | `quarantineUntilDay`, `lotHoldUntilTick`, `HealthEpisodeState.startedYearIndex` are absolute ordinals | source-verified |
| Field chemical pressure survives rollover | `weedSeedbank`, `herbicideCarryover` persisted on `FieldState`; `serviceCreditPostedYearIndex` guards duplicate credit | source-verified |
| Wet-holding history after drying | `clearWetClockIfDry` sets `wetHoldingHours`/`wetHoldingLimitHours` to `undefined`; only `heatDamageApplied` remains when overheated | source-verified, **partial gap (F-04)** |
| Ledger/NAV post once under retry | `postLedgerEntry` once-key; `writeSnapshotImpl` dedups `(run_id, tick, state_hash)` | source-verified |
| Failed observation survives replay | `NoticeState.yearIndex` prevents prior-year notices reading as current | source-verified |

## Explicit non-re-probed checks

- Ledger/NAV before-after values for neglected/delayed chains were not
  executed; they remain source-derived.
- No fixed-seed probe of `invokeTool` / `invokeToolCore` / `closePhaseAtRoundLimit`
  was run.
- No 730-day or `realism_v1` simulation was launched.
- No provider or model call was made.
