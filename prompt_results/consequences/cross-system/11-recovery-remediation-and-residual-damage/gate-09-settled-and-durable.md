# Gate 9 — Settled and durable

**Verdict: Functional (source-verified).** Recovery cash, expense, indemnity and NAV post once and survive snapshots, replay and year rollover. The ledger is balanced on every entry, once-keys persist in the posting journal, and snapshots store canonical state with a hash.

## Trace tuple

| Element | Evidence (source-verified) |
|---|---|
| Public tool/action and schema | All mutating recovery tools in gates 1–8; `close_period`, `get_balance_sheet`, `get_cash_flow_statement`, `file_tax_return`; `invokeTool` with optional `callId` |
| Registration/availability predicate | As gate 1; tax/period tools have their own windows and guards |
| Handler | Handler calls `postLedgerEntry`/`postOnceKeyedLedgerEntry` through `applyEffects` or directly; `invokeTool` returns `stateHash`/`navCents` |
| Engine mutation | Ledger `postings` append; `finance.cashCents` derives from `accountBalanceCents(ledger,'cash')`; no handler writes cash independently of the ledger |
| Scheduler/Night caller | `finance/*` Night passes post once-keyed; `waste-system` Night inspection once per day/duty; `insurance-engine.ts#settleDuePreventedPlanting` |
| Persisted state | `ledger.postings` (`onceKey` field), `ledger.accounts`, `finance.cashCents`, `programsState.funds` markers, `extendedSystems.marketSalePaths.residueFinePosted` |
| Observation/alert | `get_balance_sheet`, `get_cash_flow_statement`, `get_observation` postings; `assertStateInvariants` after every dispatcher mutation |
| Recovery action | A replayed recovery returns `ALREADY_*`/`replayed:true`/`posted:false` and does not mutate state or post twice |
| Buyer/disposal gate | Reputation and standing adjustments are once-keyed; `applyReputationTermsToSettlement` cannot be applied twice (`reputationAlreadyApplied` guard) |
| Ledger/NAV settlement | `postLedgerEntry` validates balance (`debits === credits`), rejects postings at/before a closed tick, and short-circuits on an existing `onceKey`; `assertLedgerBalanced` checks global balance and unique once keys; `computeNav` reads the resulting state |
| Exact source symbol(s) | `ledger.ts#postLedgerEntry`, `#postOnceKeyedLedgerEntry`, `#assertLedgerBalanced`, `#hasLedgerOnceKey`, `#repairLedgerOnceKey`; `finance.ts#customWorkCompletionKey`, `#isCustomWorkSettled`; `insurance-engine.ts#preventedPlantingPaidKey`; `facade.ts#stateHash`; `snapshot-storage.ts#writeSnapshotImpl`; `state/invariants.ts#assertStateInvariants`; `runner/dispatcher.ts#invokeTool` |
| Evidence class | `source-verified` |

## Once-key inventory

| Claim | Key | Guard |
|---|---|---|
| Repair | `repair:<machineId>:<jobId>` | checked before any state write; `REPAIR_ALREADY_PENDING` / `ALREADY_SETTLED` |
| Drying fee | `dryerBatchFeeOnceKey(batchId)` | ledger once key; replay returns `OK replayed` |
| Drying fuel | `dryerBatchOnceKey(batchId)` | ledger once key |
| Cleanout | no keyed post; already-clean returns cost 0 | per-machine state idempotence |
| Rinsate | `rinsateRecordIdFor(clock, machineId)` in `rinsate` | `ALREADY_CONTAINED` |
| Residue test fee | one fee per test; retest once | `residueTestRetests < 1` |
| Residue fine | `productId:lotId:yearIndex` key in `residueFinePosted` | one fine per year |
| Waste duty | `wasteChargeOnceKey(...)` per day/duty | `chargeWasteDuty` once key |
| Custom work | `custom_work_settled:<evidenceId>` | `isCustomWorkSettled` + ledger once key |
| Prevented planting | `pp_paid:<dedupeKey>` | `settleDuePreventedPlanting` skips duplicates |
| Repeat planting/cover credit | `coverMix` service credit year index | `serviceCreditPostedYearIndex` watermark |
| Residue NAV bucket | computed each call, clamped ±10,000 | not persisted, so no double posting |

## Snapshot / replay durability

- `writeSnapshotImpl` serializes the whole state with `canonicalStringify`, hashes it with `sha256HexUtf8`, and reuses an existing row for the same `(runId, tick, stateHash)`.
- `dispatcher.invokeTool` computes a content-addressed idempotency key plus optional `callId` fingerprint and returns the stored envelope for a replay; a conflicting `callId` is rejected with `CALL_ID_CONFLICT`.
- `assertStateInvariants` runs after each mutation and on snapshot restore (run-store), keeping the persisted state consistent with ledger cash.
- `stateHash` is deterministic; a refusal (unchanged state) keeps the same hash, which the envelope reports as `stateHashBefore`.

## Caveats

- No runtime replay was executed; these guarantees are proven from source ordering and guard checks.
- `ledger.ts#closePeriod` closes at a tick watermark rather than a permanent lock; postings at or before the closed tick are rejected, so recovery cannot post into a closed period.
